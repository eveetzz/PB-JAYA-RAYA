import { appError } from "../../utils/errorHandler.js";
import {
  KATEGORI_RANKING,
  KELOMPOK_USIA_RANKING,
  SEKTOR_JENIS_KELAMIN,
  SEKTOR_RANKING,
  formatTanggal,
  getRankTrend,
  isSektorGanda,
} from "./ranking.constants.js";
import {
  createRanking,
  findAthleteByUid,
  findAthleteRankingFacets,
  findAthleteOptions,
  findRankingByUid,
  findRankingRows,
  softDeleteRanking,
  updateRanking,
} from "./ranking.repository.js";

const buildMeta = (totalItems, page, limit) => ({
  totalItems,
  page,
  limit,
  totalPages: Math.max(1, Math.ceil(totalItems / limit)),
});

const toRow = (row) => ({
  uidRanking: row.uidRanking,
  kategori: row.kategori,
  kelompokUsia: row.kelompokUsia,
  sektor: row.sektor,
  uidAtlet: row.uidAtlet,
  uidPasangan: row.uidPasangan,
  tanggalUpdate: formatTanggal(row.tanggalUpdate),
  rank: row.rank,
  skorTotal: row.skorTotal,
  namaAtlet: row.atlet?.namaLengkap || "",
  idPbsi: row.atlet?.idPbsi || "",
  jenisKelamin: row.atlet?.jenisKelamin || null,
  namaPasangan: row.pasangan?.namaLengkap || null,
  idPbsiPasangan: row.pasangan?.idPbsi || null,
});

// Satu entitas ranking = satu baris. Untuk ganda, pasangan diurutkan supaya
// pasangan A/B dan B/A tidak menghasilkan dua catatan terpisah.
const urutkanPasangan = (uidAtlet, uidPasangan) => {
  const sorted = [uidAtlet, uidPasangan].sort();
  return { uidAtlet: sorted[0], uidPasangan: sorted[1] };
};

const cekKesesuaianSektor = (sektor, atlet, pasangan) => {
  if (isSektorGanda(sektor)) {
    if (!pasangan) {
      throw appError("Pasangan wajib diisi untuk sektor ganda", 400);
    }
    if (sektor === "GANDA_CAMPURAN") {
      if (pasangan.jenisKelamin === atlet.jenisKelamin) {
        throw appError("Pasangan ganda campuran harus lawan jenis", 400);
      }
      return;
    }
  }

  const diharapkan = SEKTOR_JENIS_KELAMIN[sektor];
  if (!diharapkan) return;

  if (atlet.jenisKelamin !== diharapkan) {
    throw appError(
      `Sektor ini hanya untuk atlet ${diharapkan === "L" ? "putra" : "putri"}`,
      400,
    );
  }
  if (pasangan && pasangan.jenisKelamin !== diharapkan) {
    throw appError(
      `Pasangan sektor ini harus ${diharapkan === "L" ? "putra" : "putri"}`,
      400,
    );
  }
};

const resolvePasangan = async ({ sektor, uidAtlet, uidPasangan }) => {
  const atlet = await findAthleteByUid(uidAtlet);
  if (!atlet) {
    throw appError("Atlet tidak ditemukan", 404);
  }

  if (!isSektorGanda(sektor)) {
    cekKesesuaianSektor(sektor, atlet, null);
    return { uidAtlet, uidPasangan: null };
  }

  if (!uidPasangan) {
    throw appError("Pasangan wajib diisi untuk sektor ganda", 400);
  }
  if (uidPasangan === uidAtlet) {
    throw appError("Pasangan tidak boleh sama dengan atlet utama", 400);
  }

  const pasangan = await findAthleteByUid(uidPasangan);
  if (!pasangan) {
    throw appError("Atlet pasangan tidak ditemukan", 404);
  }

  cekKesesuaianSektor(sektor, atlet, pasangan);
  return urutkanPasangan(uidAtlet, uidPasangan);
};

// Klasemen memakai entri terakhir per kombinasi kategori, usia, sektor,
// atlet, dan pasangan. Entri lama tetap tersimpan sebagai histori.
const ambilTerbaruPerEntitas = (rows) => {
  const map = new Map();
  for (const row of rows) {
    const key = [
      row.kategori,
      row.kelompokUsia,
      row.sektor,
      row.uidAtlet,
      row.uidPasangan || "",
    ].join("|");
    if (!map.has(key)) map.set(key, row);
  }
  return [...map.values()];
};

const urutkanKlasemen = (rows) =>
  rows.sort(
    (a, b) =>
      a.rank - b.rank ||
      b.skorTotal - a.skorTotal ||
      String(b.tanggalUpdate).localeCompare(String(a.tanggalUpdate)),
  );

export const fetchRankings = async (query, user) => {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const uidAtlet = user?.role === "Atlet" ? user.uidAtlet : null;

  if (user?.role === "Atlet" && !uidAtlet) {
    return {
      data: [],
      meta: buildMeta(0, page, limit),
      summary: { total: 0, tunggal: 0, ganda: 0 },
    };
  }

  const rows = await findRankingRows({ ...query, uidAtlet });
  const klasemen = urutkanKlasemen(ambilTerbaruPerEntitas(rows));
  const totalItems = klasemen.length;
  const data = klasemen
    .slice((page - 1) * limit, page * limit)
    .map(toRow);

  return {
    data,
    meta: buildMeta(totalItems, page, limit),
    summary: {
      total: totalItems,
      tunggal: klasemen.filter((row) => !isSektorGanda(row.sektor)).length,
      ganda: klasemen.filter((row) => isSektorGanda(row.sektor)).length,
    },
  };
};

const susunAvailableFilters = (facets) => {
  const kategori = new Set(facets.map((row) => row.kategori));
  const sektor = new Set(facets.map((row) => row.sektor));
  const kelompokUsia = new Set(facets.map((row) => row.kelompokUsia));

  return {
    kategori: KATEGORI_RANKING.filter((value) => kategori.has(value)),
    sektor: SEKTOR_RANKING.filter((value) => sektor.has(value)),
    kelompokUsia: KELOMPOK_USIA_RANKING.filter((value) =>
      kelompokUsia.has(value),
    ),
  };
};

// Satu kartu mewakili satu kombinasi kategori, sektor, dan usia.
const susunAvailableGroups = (facets) => {
  const groups = new Map();
  for (const row of facets) {
    const key = [row.kategori, row.sektor, row.kelompokUsia].join("|");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }

  const daftar = [...groups.entries()].map(([key, list]) => {
    const asc = [...list].sort((a, b) => {
      const tanggal = String(a.tanggalUpdate).localeCompare(
        String(b.tanggalUpdate),
      );
      return tanggal || String(a.uidRanking).localeCompare(String(b.uidRanking));
    });
    const terbaru = asc[asc.length - 1];
    const sebelumnya = asc.length > 1 ? asc[asc.length - 2] : null;

    return {
      key,
      kategori: terbaru.kategori,
      sektor: terbaru.sektor,
      kelompokUsia: terbaru.kelompokUsia,
      currentRank: terbaru.rank,
      skorTotal: terbaru.skorTotal,
      tanggalUpdate: formatTanggal(terbaru.tanggalUpdate),
      jumlahEntri: list.length,
      tren: getRankTrend(terbaru.rank, sebelumnya?.rank),
    };
  });

  return daftar.sort((a, b) => {
    const kategori = KATEGORI_RANKING.indexOf(a.kategori) - KATEGORI_RANKING.indexOf(b.kategori);
    if (kategori) return kategori;
    const sektor = SEKTOR_RANKING.indexOf(a.sektor) - SEKTOR_RANKING.indexOf(b.sektor);
    if (sektor) return sektor;
    const usia = KELOMPOK_USIA_RANKING.indexOf(a.kelompokUsia) - KELOMPOK_USIA_RANKING.indexOf(b.kelompokUsia);
    if (usia) return usia;
    return String(b.tanggalUpdate).localeCompare(String(a.tanggalUpdate));
  });
};

export const fetchAthleteRanking = async (uidAtlet, query, user) => {
  if (user?.role === "Atlet" && user.uidAtlet !== uidAtlet) {
    throw appError("Hak akses tidak tersedia untuk role ini", 403);
  }

  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 20;
  const [rows, facets] = await Promise.all([
    findRankingRows({ ...query, uidAtlet }),
    findAthleteRankingFacets(uidAtlet),
  ]);

  const trend = [...rows]
    .reverse()
    .map((row) => ({
      tanggal: formatTanggal(row.tanggalUpdate),
      rank: row.rank,
      skorTotal: row.skorTotal,
      kategori: row.kategori,
      sektor: row.sektor,
    }));

  const totalItems = rows.length;
  const data = rows.slice((page - 1) * limit, page * limit).map(toRow);
  const ranks = rows.map((row) => row.rank);
  const skor = rows.map((row) => row.skorTotal);

  return {
    data,
    meta: buildMeta(totalItems, page, limit),
    summary: {
      total: totalItems,
      rankTerbaik: ranks.length ? Math.min(...ranks) : null,
      skorTertinggi: skor.length ? Math.max(...skor) : null,
    },
    availableFilters: susunAvailableFilters(facets),
    availableGroups: susunAvailableGroups(facets),
    trend,
  };
};

export const fetchRankingByUid = async (uidRanking, user) => {
  const row = await findRankingByUid(uidRanking);
  if (!row) {
    throw appError("Data ranking tidak ditemukan", 404);
  }
  if (
    user?.role === "Atlet" &&
    row.uidAtlet !== user.uidAtlet &&
    row.uidPasangan !== user.uidAtlet
  ) {
    throw appError("Hak akses tidak tersedia untuk role ini", 403);
  }
  return toRow(row);
};

export const fetchAthleteOptions = async (query) => {
  const rows = await findAthleteOptions(query);
  return {
    data: rows.map((row) => ({
      uidAtlet: row.uidAtlet,
      namaLengkap: row.namaLengkap,
      idPbsi: row.idPbsi,
      jenisKelamin: row.jenisKelamin,
    })),
  };
};

export const addRanking = async (payload, user) => {
  const pasangan = await resolvePasangan(payload);

  const created = await createRanking({
    kategori: payload.kategori,
    kelompokUsia: payload.kelompokUsia,
    sektor: payload.sektor,
    uidAtlet: pasangan.uidAtlet,
    uidPasangan: pasangan.uidPasangan,
    tanggalUpdate: payload.tanggalUpdate,
    rank: payload.rank,
    skorTotal: payload.skorTotal,
    createdBy: user.uidUser,
    updatedBy: user.uidUser,
  });

  return toRow(created);
};

export const editRanking = async (uidRanking, payload, user) => {
  const current = await findRankingByUid(uidRanking);
  if (!current) {
    throw appError("Data ranking tidak ditemukan", 404);
  }

  const merged = {
    kategori: payload.kategori ?? current.kategori,
    kelompokUsia: payload.kelompokUsia ?? current.kelompokUsia,
    sektor: payload.sektor ?? current.sektor,
    uidAtlet: payload.uidAtlet ?? current.uidAtlet,
    uidPasangan: Object.prototype.hasOwnProperty.call(payload, "uidPasangan")
      ? payload.uidPasangan
      : current.uidPasangan,
    tanggalUpdate: payload.tanggalUpdate ?? current.tanggalUpdate,
    rank: payload.rank ?? current.rank,
    skorTotal: payload.skorTotal ?? current.skorTotal,
  };

  const pasangan = await resolvePasangan(merged);

  const updated = await updateRanking(uidRanking, {
    kategori: merged.kategori,
    kelompokUsia: merged.kelompokUsia,
    sektor: merged.sektor,
    uidAtlet: pasangan.uidAtlet,
    uidPasangan: pasangan.uidPasangan,
    tanggalUpdate: merged.tanggalUpdate,
    rank: merged.rank,
    skorTotal: merged.skorTotal,
    updatedBy: user.uidUser,
  });

  return toRow(updated);
};

export const removeRanking = async (uidRanking, user) => {
  const current = await findRankingByUid(uidRanking);
  if (!current) {
    throw appError("Data ranking tidak ditemukan", 404);
  }
  await softDeleteRanking(uidRanking, user.uidUser);
  return { uidRanking };
};
