import { appError } from "../../utils/errorHandler.js";
import {
  dateOnlyToDatabaseDate,
  isDateOnlyInRange,
  toDateOnlyString,
} from "../../utils/matchDate.js";
import {
  ROUND_ORDER,
  getAvailableRounds,
  getLastRound,
  getSectorMeta,
  isDoublesSector,
  sortRounds,
} from "./match-report.constants.js";
import {
  createReport,
  createRound,
  findAthleteByUid,
  findCompetitionByUid,
  findExistingReport,
  findReportByUid,
  findRoundByUid,
  findUsersByIds,
  getReports,
  softDeleteRound,
  updateRound,
} from "./match-report.repository.js";

const ADMIN_ROLES = new Set(["Admin", "Manajemen"]);

const ensureAthleteAccess = (user, uidAtlet) => {
  if (user.role === "Atlet" && user.uidAtlet !== uidAtlet) {
    throw appError("Hak akses tidak tersedia untuk role ini", 403);
  }
};

const resolveParticipants = (report, contextUid) => {
  const isOwner = report.uidAtlet === contextUid;
  const isPartner = report.uidPartnerAtlet === contextUid;

  if (!isOwner && !isPartner) {
    throw appError("Atlet tidak terkait dengan laporan pertandingan ini", 403);
  }

  return {
    atletUtama: isOwner ? report.atlet : report.partnerAtlet,
    pasangan: isOwner ? report.partnerAtlet : report.atlet,
  };
};

const mapEvaluator = (user) => {
  if (!user) {
    return {
      uidUser: null,
      nama: "Pengguna tidak ditemukan",
      foto: null,
      jabatan: "-",
      role: null,
    };
  }

  const profile = user.pelatih || user.official || user.atlet;

  return {
    uidUser: user.uidUser,
    nama:
      profile?.namaLengkap ||
      user.email?.split("@")[0] ||
      "Pengguna",
    foto: profile?.foto || null,
    jabatan: user.role,
    role: user.role,
  };
};

const buildSetList = (round) => {
  const sets = [
    { set: 1, skorKita: round.skorSet1Kita, skorLawan: round.skorSet1Lawan },
    { set: 2, skorKita: round.skorSet2Kita, skorLawan: round.skorSet2Lawan },
  ];

  if (round.skorSet3Kita !== null && round.skorSet3Lawan !== null) {
    sets.push({
      set: 3,
      skorKita: round.skorSet3Kita,
      skorLawan: round.skorSet3Lawan,
    });
  }

  return sets;
};

const mapReportRow = (report, contextUid) => {
  const participants = resolveParticipants(report, contextUid);
  const babakList = sortRounds(report.babakList);
  const lastRound = getLastRound(babakList);
  const availableRounds = getAvailableRounds(babakList);

  return {
    ...report,
    babakList,
    ...participants,
    babakTerakhir: lastRound?.babak || null,
    hasilTerakhir: lastRound?.hasil || null,
    lawanTerakhir: lastRound?.namaLawan || null,
    jumlahBabak: babakList.length,
    availableRounds,
    nextBabak: availableRounds[0] || null,
  };
};

const mapReportDetail = (report, contextUid, users = []) => {
  const evaluatorMap = new Map(
    users.map((user) => [user.uidUser, mapEvaluator(user)]),
  );
  const babakList = sortRounds(report.babakList).map((round) => ({
    ...round,
    setList: buildSetList(round),
    evaluator: evaluatorMap.get(round.createdBy) || mapEvaluator(null),
  }));

  const row = mapReportRow({ ...report, babakList }, contextUid);
  return row;
};

const loadDetail = async (uidHistori, contextUid) => {
  const report = await findReportByUid(uidHistori);
  if (!report) {
    throw appError("Laporan pertandingan tidak ditemukan", 404);
  }

  resolveParticipants(report, contextUid);

  const evaluatorIds = report.babakList.flatMap((round) => [
    round.createdBy,
    round.updatedBy,
  ]);
  const users = await findUsersByIds(evaluatorIds);

  return mapReportDetail(report, contextUid, users);
};

export const fetchReports = async (query, user) => {
  const athleteId = user.role === "Atlet" ? user.uidAtlet : null;
  const result = await getReports(query, athleteId);

  return {
    ...result,
    data: result.data.map((report) =>
      mapReportRow(report, athleteId || report.uidAtlet),
    ),
  };
};

export const fetchAthleteReports = async (uidAtlet, query, user) => {
  ensureAthleteAccess(user, uidAtlet);

  const athlete = await findAthleteByUid(uidAtlet);
  if (!athlete) {
    throw appError("Data atlet tidak ditemukan", 404);
  }

  const result = await getReports(query, uidAtlet);
  return {
    ...result,
    data: result.data.map((report) => mapReportRow(report, uidAtlet)),
  };
};

export const fetchReportDetail = async (uidAtlet, uidHistori, user) => {
  ensureAthleteAccess(user, uidAtlet);
  return loadDetail(uidHistori, uidAtlet);
};

export const fetchReportDetailByUid = async (uidHistori, user) => {
  const report = await findReportByUid(uidHistori);
  if (!report) {
    throw appError("Laporan pertandingan tidak ditemukan", 404);
  }

  const contextUid =
    user.role === "Atlet" ? user.uidAtlet : report.uidAtlet;

  return loadDetail(uidHistori, contextUid);
};

const validatePartner = (athlete, partner, sektor) => {
  const meta = getSectorMeta(sektor);
  if (!meta) {
    throw appError("Sektor pertandingan tidak valid", 400);
  }

  const requiredGender = meta.gender;

  if (requiredGender === "Putra" && athlete.jenisKelamin !== "L") {
    throw appError("Sektor ini hanya untuk atlet putra", 400);
  }

  if (requiredGender === "Putri" && athlete.jenisKelamin !== "P") {
    throw appError("Sektor ini hanya untuk atlet putri", 400);
  }

  const doubles = isDoublesSector(sektor);

  if (!doubles && partner) {
    throw appError("Sektor tunggal tidak boleh memiliki pasangan", 400);
  }

  if (doubles && !partner) {
    throw appError("Sektor ganda wajib memilih pasangan", 400);
  }

  if (!partner) return null;

  if (partner.uidAtlet === athlete.uidAtlet) {
    throw appError("Pasangan tidak boleh sama dengan atlet utama", 400);
  }

  if (requiredGender === "Campuran" && partner.jenisKelamin === athlete.jenisKelamin) {
    throw appError("Ganda campuran wajib berpasangan putra dan putri", 400);
  }

  if (requiredGender === "Putra" && partner.jenisKelamin !== "L") {
    throw appError("Pasangan sektor putra harus atlet putra", 400);
  }

  if (requiredGender === "Putri" && partner.jenisKelamin !== "P") {
    throw appError("Pasangan sektor putri harus atlet putri", 400);
  }

  return partner;
};

export const addReport = async (uidAtlet, data, user) => {
  const athlete = await findAthleteByUid(uidAtlet);
  if (!athlete) {
    throw appError("Data atlet tidak ditemukan", 404);
  }

  if (athlete.statusAtlet !== "Aktif") {
    throw appError("Atlet nonaktif tidak dapat ditambahkan laporan baru", 400);
  }

  const competition = await findCompetitionByUid(data.uidTurnamen);
  if (!competition) {
    throw appError("Data turnamen tidak ditemukan", 404);
  }

  let partner = null;
  if (data.uidPartnerAtlet) {
    partner = await findAthleteByUid(data.uidPartnerAtlet);
    if (!partner) {
      throw appError("Data pasangan atlet tidak ditemukan", 404);
    }
    if (partner.statusAtlet !== "Aktif") {
      throw appError("Pasangan atlet harus berstatus aktif", 400);
    }
  }

  validatePartner(athlete, partner, data.sektor);
  const meta = getSectorMeta(data.sektor);

  const duplicate = await findExistingReport({
    uidTurnamen: data.uidTurnamen,
    uidAtlet,
    uidPartnerAtlet: partner?.uidAtlet || null,
    sektor: data.sektor,
  });

  if (duplicate) {
    throw appError(
      "Laporan untuk atlet, turnamen, dan sektor tersebut sudah ada",
      409,
    );
  }

  const created = await createReport({
    uidAtlet,
    uidPartnerAtlet: partner?.uidAtlet || null,
    uidTurnamen: data.uidTurnamen,
    sektor: data.sektor,
    kelompokUsia: meta.kelompokUsia,
    createdBy: user.uidUser,
    updatedBy: user.uidUser,
  });

  return loadDetail(created.uidHistori, uidAtlet);
};

const scoreValue = (value) =>
  value === null || value === undefined || value === "" ? null : Number(value);

/**
 * Menurunkan hasil babak dari skor. Walkover mengosongkan semua skor.
 * Set 3 wajib saat kedudukan 1-1 dan diabaikan saat sudah 2-0/0-2.
 */
const resolveRoundResult = (round) => {
  if (round.walkover) {
    return {
      hasil: "Walkover",
      skorSet1Kita: null,
      skorSet1Lawan: null,
      skorSet2Kita: null,
      skorSet2Lawan: null,
      skorSet3Kita: null,
      skorSet3Lawan: null,
    };
  }

  const skorSet1Kita = scoreValue(round.skorSet1Kita);
  const skorSet1Lawan = scoreValue(round.skorSet1Lawan);
  const skorSet2Kita = scoreValue(round.skorSet2Kita);
  const skorSet2Lawan = scoreValue(round.skorSet2Lawan);

  if (
    skorSet1Kita === null ||
    skorSet1Lawan === null ||
    skorSet2Kita === null ||
    skorSet2Lawan === null
  ) {
    throw appError("Skor set 1 dan set 2 wajib diisi", 400);
  }

  const sets = [
    [skorSet1Kita, skorSet1Lawan],
    [skorSet2Kita, skorSet2Lawan],
  ];

  let kita = 0;
  let lawan = 0;

  for (const [skorKita, skorLawan] of sets) {
    if (skorKita === skorLawan) {
      throw appError("Skor set tidak boleh seri", 400);
    }
    if (skorKita > skorLawan) kita += 1;
    else lawan += 1;
  }

  let skorSet3Kita = null;
  let skorSet3Lawan = null;

  if (kita === lawan) {
    skorSet3Kita = scoreValue(round.skorSet3Kita);
    skorSet3Lawan = scoreValue(round.skorSet3Lawan);

    if (skorSet3Kita === null || skorSet3Lawan === null) {
      throw appError(
        "Skor set 3 wajib diisi karena kedudukan set 1-1",
        400,
      );
    }
    if (skorSet3Kita === skorSet3Lawan) {
      throw appError("Skor set tidak boleh seri", 400);
    }
    if (skorSet3Kita > skorSet3Lawan) kita += 1;
    else lawan += 1;
  }

  if (kita === lawan) {
    throw appError("Skor set belum menentukan pemenang", 400);
  }

  return {
    hasil: kita > lawan ? "Menang" : "Kalah",
    skorSet1Kita,
    skorSet1Lawan,
    skorSet2Kita,
    skorSet2Lawan,
    skorSet3Kita,
    skorSet3Lawan,
  };
};

const validateRoundDate = (tanggalBabak, competition) => {
  if (!tanggalBabak) return;
  const valid = isDateOnlyInRange(
    tanggalBabak,
    competition.tanggalMulai,
    competition.tanggalBerakhir,
  );

  if (!valid) {
    throw appError(
      "Tanggal babak harus berada dalam rentang tanggal pertandingan",
      400,
    );
  }
};

const normalizeRoundData = (data, existing = null) => {
  const walkover =
    data.walkover !== undefined
      ? Boolean(data.walkover)
      : existing?.hasil === "Walkover";
  const merged = {
    ...existing,
    ...data,
    walkover,
  };

  return {
    tanggalBabak:
      data.tanggalBabak !== undefined
        ? data.tanggalBabak
          ? dateOnlyToDatabaseDate(data.tanggalBabak)
          : null
        : undefined,
    namaLawan: data.namaLawan,
    namaPasanganLawan:
      data.namaPasanganLawan !== undefined
        ? data.namaPasanganLawan || null
        : undefined,
    asalKlubLawan:
      data.asalKlubLawan !== undefined ? data.asalKlubLawan || null : undefined,
    catatan:
      data.catatan !== undefined ? data.catatan || "" : undefined,
    merged,
  };
};

export const addReportRound = async (uidHistori, data, user) => {
  const report = await findReportByUid(uidHistori);
  if (!report) {
    throw appError("Laporan pertandingan tidak ditemukan", 404);
  }

  const activeRounds = sortRounds(report.babakList);
  const availableRounds = getAvailableRounds(activeRounds);

  if (!availableRounds.includes(data.babak)) {
    throw appError(
      "Babak tersebut sudah diisi atau bukan babak berikutnya",
      400,
    );
  }

  validateRoundDate(data.tanggalBabak, report.turnamen);

  const normalized = normalizeRoundData(data);
  const result = resolveRoundResult(normalized.merged);

  await createRound({
    uidHistori,
    babak: data.babak,
    tanggalBabak: normalized.tanggalBabak,
    namaLawan: data.namaLawan,
    namaPasanganLawan: normalized.namaPasanganLawan,
    asalKlubLawan: normalized.asalKlubLawan,
    skorSet1Kita: result.skorSet1Kita,
    skorSet1Lawan: result.skorSet1Lawan,
    skorSet2Kita: result.skorSet2Kita,
    skorSet2Lawan: result.skorSet2Lawan,
    skorSet3Kita: result.skorSet3Kita,
    skorSet3Lawan: result.skorSet3Lawan,
    hasil: result.hasil,
    catatan: data.catatan || "",
    createdBy: user.uidUser,
    updatedBy: user.uidUser,
  });

  return loadDetail(uidHistori, uidAtletFromReport(report, user));
};

const uidAtletFromReport = (report, user) => {
  if (user.role === "Atlet") return user.uidAtlet;
  return report.uidAtlet;
};

export const editReportRound = async (
  uidHistori,
  uidBabak,
  data,
  user,
) => {
  const report = await findReportByUid(uidHistori);
  if (!report) {
    throw appError("Laporan pertandingan tidak ditemukan", 404);
  }

  const round = await findRoundByUid(uidHistori, uidBabak);
  if (!round) {
    throw appError("Data babak tidak ditemukan", 404);
  }

  const normalized = normalizeRoundData(data, {
    ...round,
    tanggalBabak: round.tanggalBabak,
  });
  const merged = normalized.merged;

  validateRoundDate(merged.tanggalBabak, report.turnamen);

  const result = resolveRoundResult(merged);
  const currentIndex = ROUND_ORDER.indexOf(round.babak);
  const hasLaterRound = (report.babakList || []).some(
    (item) => ROUND_ORDER.indexOf(item.babak) > currentIndex,
  );

  if (hasLaterRound && round.hasil === "Menang" && result.hasil !== "Menang") {
    throw appError(
      "Hasil babak tidak bisa menjadi kalah/walkover karena sudah ada babak setelahnya. Hapus babak setelahnya terlebih dahulu.",
      400,
    );
  }

  const updateData = {
    updatedBy: user.uidUser,
    hasil: result.hasil,
    skorSet1Kita: result.skorSet1Kita,
    skorSet1Lawan: result.skorSet1Lawan,
    skorSet2Kita: result.skorSet2Kita,
    skorSet2Lawan: result.skorSet2Lawan,
    skorSet3Kita: result.skorSet3Kita,
    skorSet3Lawan: result.skorSet3Lawan,
  };

  ["tanggalBabak", "namaLawan", "namaPasanganLawan", "asalKlubLawan", "catatan"].forEach(
    (field) => {
      if (normalized[field] !== undefined) {
        updateData[field] = normalized[field];
      }
    },
  );

  await updateRound(uidBabak, updateData);
  return loadDetail(uidHistori, uidAtletFromReport(report, user));
};

export const deleteReportRound = async (uidHistori, uidBabak, user) => {
  const report = await findReportByUid(uidHistori);
  if (!report) {
    throw appError("Laporan pertandingan tidak ditemukan", 404);
  }

  const round = await findRoundByUid(uidHistori, uidBabak);
  if (!round) {
    throw appError("Data babak tidak ditemukan", 404);
  }

  const lastRound = getLastRound(report.babakList || []);
  if (!lastRound || lastRound.uidBabak !== uidBabak) {
    throw appError(
      "Hanya babak terakhir yang bisa dihapus. Hapus babak setelahnya terlebih dahulu.",
      400,
    );
  }

  await softDeleteRound(uidBabak, user.uidUser);
  return loadDetail(uidHistori, uidAtletFromReport(report, user));
};

export const isReportManager = (user) => ADMIN_ROLES.has(user.role);
