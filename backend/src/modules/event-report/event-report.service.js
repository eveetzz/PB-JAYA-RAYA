import { appError } from "../../utils/errorHandler.js";
import { getJakartaToday, toDateOnlyString } from "../../utils/matchDate.js";
import { getLastRound } from "../match-report/match-report.constants.js";
import {
  JABATAN_PETUGAS,
  MATRIX_COLUMNS,
  REKAP_DEFINITIONS,
  ROUND_TO_MARK,
  SECTOR_ORDER,
  getRoundBagan,
  getSektorLabel,
} from "./event-report.constants.js";
import {
  findEventHistories,
  findEventReportDocument,
  getEventReportList,
  findOfficialByUid,
  findPelatihByUid,
  findPetugasOptions,
  replacePetugasAndKesimpulan,
} from "./event-report.repository.js";

const MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const toDateParts = (value) => {
  const dateOnly = toDateOnlyString(value);
  if (!dateOnly) return null;
  const [year, month, day] = dateOnly.split("-").map(Number);
  return { year, month, day };
};

export const formatTanggalIndonesia = (start, end) => {
  const first = toDateParts(start);
  const last = toDateParts(end);
  if (!first) return "-";
  if (!last || (first.year === last.year && first.month === last.month && first.day === last.day)) {
    return `${first.day} ${MONTHS[first.month - 1]} ${first.year}`;
  }
  if (first.year === last.year && first.month === last.month) {
    return `${first.day} - ${last.day} ${MONTHS[last.month - 1]} ${last.year}`;
  }
  if (first.year === last.year) {
    return `${first.day} ${MONTHS[first.month - 1]} - ${last.day} ${MONTHS[last.month - 1]} ${last.year}`;
  }
  return `${first.day} ${MONTHS[first.month - 1]} ${first.year} - ${last.day} ${MONTHS[last.month - 1]} ${last.year}`;
};

/**
 * Menentukan hasil akhir satu entry laporan.
 * - QUAL: belum punya babak, dianggap gugur kualifikasi.
 * - UNFINISHED: menang di babak terakhir tetapi belum FINAL.
 * - Walkover diperlakukan sebagai kalah.
 */
export const resolveEntryOutcome = (rounds = []) => {
  if (!rounds.length) {
    return { status: "QUAL", bucket: "R256_KE_ATAS", mark: "qual" };
  }

  const last = getLastRound(rounds);
  if (!last) {
    return { status: "QUAL", bucket: "R256_KE_ATAS", mark: "qual" };
  }

  if (last.babak === "FINAL") {
    if (last.hasil === "Menang") {
      return { status: "JUARA", bucket: "JUARA", mark: "juara" };
    }
    return { status: "FINAL", bucket: "FINAL", mark: "final" };
  }

  if (last.hasil === "Menang") {
    return { status: "UNFINISHED", bucket: null, mark: null };
  }

  if (last.babak === "R512" || last.babak === "R256") {
    return {
      status: "ELIMINATED",
      bucket: "R256_KE_ATAS",
      mark: "qual",
    };
  }

  return {
    status: "ELIMINATED",
    bucket: last.babak,
    mark: ROUND_TO_MARK[last.babak] || null,
  };
};

const athleteLabel = (report) => {
  const primary = report.atlet?.namaLengkap || "Atlet tidak ditemukan";
  if (!report.uidPartnerAtlet) return primary;
  const partner = report.partnerAtlet?.namaLengkap || "Atlet tidak ditemukan";
  return `${primary}/${partner}`;
};

export const buildAtletList = (histories = []) => {
  const map = new Map();

  const add = (athlete, uidAtlet) => {
    if (!uidAtlet) return;
    if (map.has(uidAtlet)) return;
    map.set(uidAtlet, {
      uidAtlet,
      nama: athlete?.namaLengkap || "Atlet tidak ditemukan",
    });
  };

  histories.forEach((report) => {
    add(report.atlet, report.uidAtlet);
    add(report.partnerAtlet, report.uidPartnerAtlet);
  });

  return [...map.values()]
    .sort((a, b) => {
      const byName = a.nama.localeCompare(b.nama, "id", {
        sensitivity: "base",
      });
      return byName || a.uidAtlet.localeCompare(b.uidAtlet);
    })
    .map((athlete, index) => ({ no: index + 1, ...athlete }));
};

export const buildRekapan = (histories = []) => {
  const counts = new Map(
    REKAP_DEFINITIONS.map((definition) => [definition.kode, 0]),
  );

  histories.forEach((report) => {
    const outcome = resolveEntryOutcome(report.babakList || []);
    if (!outcome.bucket) return;
    counts.set(outcome.bucket, (counts.get(outcome.bucket) || 0) + 1);
  });

  return REKAP_DEFINITIONS.map((definition) => ({
    ...definition,
    jumlah: counts.get(definition.kode) || 0,
  }));
};

const emptyMarks = () =>
  Object.fromEntries(MATRIX_COLUMNS.map((column) => [column.key, false]));

/**
 * Menandai babak terjauh yang sudah dicatat.
 * - Tanpa babak: Qual.
 * - R512/R256 tidak punya kolom, masuk Qual.
 * - FINAL menang: Juara. FINAL kalah/WO: Final.
 */
export const resolveMatrixMark = (rounds = []) => {
  const last = getLastRound(rounds);
  if (!last) return "qual";
  if (last.babak === "FINAL" && last.hasil === "Menang") return "juara";
  return ROUND_TO_MARK[last.babak] || "qual";
};

export const buildMatrix = (histories = []) => {
  const groups = new Map();

  histories.forEach((report) => {
    if (!groups.has(report.sektor)) groups.set(report.sektor, []);
    groups.get(report.sektor).push(report);
  });

  return SECTOR_ORDER.filter((sektor) => groups.has(sektor)).map((sektor) => {
    const entries = groups.get(sektor);
    const rounds = entries.flatMap((entry) => entry.babakList || []);
    const rows = entries
      .map((entry) => {
        const tanda = emptyMarks();
        tanda[resolveMatrixMark(entry.babakList || [])] = true;

        return {
          uidHistori: entry.uidHistori,
          namaAtlet: athleteLabel(entry),
          tanda,
        };
      })
      .sort((a, b) =>
        a.namaAtlet.localeCompare(b.namaAtlet, "id", { sensitivity: "base" }),
      );

    return {
      sektor,
      label: getSektorLabel(sektor),
      bagan: getRoundBagan(rounds, entries.length),
      rows,
    };
  });
};

const mapPetugas = (petugas = []) =>
  petugas.map((item, index) => ({
    uidPetugasLaporan: item.uidPetugasLaporan,
    uidPelatih: item.uidPelatih,
    uidOfficial: item.uidOfficial,
    nama: item.nama,
    jabatan: item.jabatan,
    urutan: item.urutan,
    no: index + 1,
  }));

const resolveEventStatus = (event, today) => {
  const start = toDateOnlyString(event.tanggalMulai);
  const end = toDateOnlyString(event.tanggalBerakhir);
  if (end < today) return "Selesai";
  if (start > today) return "Akan Datang";
  return "Berlangsung";
};

export const fetchEventReportList = async (query = {}) => {
  const result = await getEventReportList(query);
  const today = getJakartaToday();

  return {
    ...result,
    data: result.data.map((event) => {
      const jumlahPetugas = event._count?.petugasLaporan || 0;
      const jumlahLaporan = event._count?.historiList || 0;
      const punyaKesimpulan = Boolean(
        event.laporanKegiatan?.kesimpulan?.trim(),
      );

      return {
        uidTurnamen: event.uidTurnamen,
        namaTurnamen: event.namaTurnamen,
        tanggalMulai: toDateOnlyString(event.tanggalMulai),
        tanggalBerakhir: toDateOnlyString(event.tanggalBerakhir),
        tanggalTeks: formatTanggalIndonesia(
          event.tanggalMulai,
          event.tanggalBerakhir,
        ),
        levelTurnamen: event.levelTurnamen,
        lokasiTurnamen: event.lokasiTurnamen,
        status: resolveEventStatus(event, today),
        jumlahPetugas,
        jumlahLaporan,
        punyaKesimpulan,
        lengkap: jumlahPetugas > 0 && punyaKesimpulan,
      };
    }),
  };
};

export const fetchEventReport = async (uidTurnamen) => {
  const event = await findEventReportDocument(uidTurnamen);
  if (!event) {
    throw appError("Turnamen tidak ditemukan", 404);
  }

  const histories = await findEventHistories(uidTurnamen);
  const today = getJakartaToday();
  const tanggalMulai = toDateOnlyString(event.tanggalMulai);
  const tanggalBerakhir = toDateOnlyString(event.tanggalBerakhir);

  return {
    meta: {
      uidTurnamen: event.uidTurnamen,
      namaTurnamen: event.namaTurnamen,
      tanggalMulai,
      tanggalBerakhir,
      tanggalTeks: formatTanggalIndonesia(
        event.tanggalMulai,
        event.tanggalBerakhir,
      ),
      tahunDokumen: Number(today.slice(0, 4)),
      tahunKegiatan: Number(tanggalMulai.slice(0, 4)),
      levelTurnamen: event.levelTurnamen,
      lokasiTurnamen: event.lokasiTurnamen,
      jumlahLaporan: histories.length,
    },
    petugas: mapPetugas(event.petugasLaporan),
    atlet: buildAtletList(histories),
    rekapan: buildRekapan(histories),
    matrix: buildMatrix(histories),
    kesimpulan: event.laporanKegiatan?.kesimpulan || "",
  };
};

export const fetchPetugasOptions = async () => {
  const options = await findPetugasOptions();
  return {
    pelatih: options.pelatih,
    official: options.official,
    jabatan: JABATAN_PETUGAS,
    matrixColumns: MATRIX_COLUMNS,
  };
};

const ensureEventExists = async (uidTurnamen) => {
  const event = await findEventReportDocument(uidTurnamen);
  if (!event) throw appError("Turnamen tidak ditemukan", 404);
  return event;
};

const resolvePetugasSource = async (payload, existing = null) => {
  const uidPelatih =
    payload.uidPelatih !== undefined
      ? payload.uidPelatih || null
      : existing?.uidPelatih || null;
  const uidOfficial =
    payload.uidOfficial !== undefined
      ? payload.uidOfficial || null
      : existing?.uidOfficial || null;

  if (uidPelatih && uidOfficial) {
    throw appError("Pilih salah satu sumber petugas, bukan keduanya", 400);
  }

  if (uidPelatih) {
    const pelatih = await findPelatihByUid(uidPelatih);
    if (!pelatih) throw appError("Pelatih tidak ditemukan", 404);
    return { uidPelatih, uidOfficial: null, nama: pelatih.namaLengkap };
  }

  if (uidOfficial) {
    const official = await findOfficialByUid(uidOfficial);
    if (!official) throw appError("Official tidak ditemukan", 404);
    return { uidPelatih: null, uidOfficial, nama: official.namaLengkap };
  }

  const nama =
    payload.nama !== undefined
      ? String(payload.nama || "").trim()
      : String(existing?.nama || "").trim();
  if (!nama) throw appError("Nama petugas wajib diisi", 400);

  return { uidPelatih: null, uidOfficial: null, nama };
};

export const saveEventReport = async (
  uidTurnamen,
  payload,
  userUid,
) => {
  await ensureEventExists(uidTurnamen);

  const seenSources = new Set();
  const petugas = [];

  for (const [index, item] of (payload.petugas || []).entries()) {
    const source = await resolvePetugasSource(item);
    const sourceKey = source.uidPelatih
      ? `pelatih:${source.uidPelatih}`
      : source.uidOfficial
        ? `official:${source.uidOfficial}`
        : null;

    if (sourceKey) {
      if (seenSources.has(sourceKey)) {
        throw appError("Petugas tidak boleh duplikat", 400);
      }
      seenSources.add(sourceKey);
    }

    petugas.push({
      ...source,
      jabatan: item.jabatan,
      urutan: index + 1,
    });
  }

  const saved = await replacePetugasAndKesimpulan({
    uidTurnamen,
    petugas,
    kesimpulan: payload.kesimpulan,
    userUid,
  });

  return {
    petugas: mapPetugas(saved.petugas),
    kesimpulan: saved.kesimpulan,
  };
};
