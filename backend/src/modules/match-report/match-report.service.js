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
  findAthletesByNames,
  findCompetitionByUid,
  findExistingReport,
  findReportByUid,
  findReportsByTurnamen,
  findRoundByUid,
  findUsersByIds,
  getReports,
  softDeleteRound,
  updateRound,
  withTransaction,
} from "./match-report.repository.js";
import {
  MATCH_REPORT_COLUMN_LABELS,
  generateMatchReportTemplate,
  parseMatchReportWorkbook,
  validateMatchReportRows,
} from "./match-report.importer.js";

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

const partnerError = (athlete, partner, sektor) => {
  const meta = getSectorMeta(sektor);
  if (!meta) return "Sektor pertandingan tidak valid";

  const requiredGender = meta.gender;

  if (requiredGender === "Putra" && athlete.jenisKelamin !== "L") {
    return "Sektor ini hanya untuk atlet putra";
  }

  if (requiredGender === "Putri" && athlete.jenisKelamin !== "P") {
    return "Sektor ini hanya untuk atlet putri";
  }

  const doubles = isDoublesSector(sektor);

  if (!doubles && partner) {
    return "Sektor tunggal tidak boleh memiliki pasangan";
  }

  if (doubles && !partner) {
    return "Sektor ganda wajib memilih pasangan";
  }

  if (!partner) return null;

  if (partner.uidAtlet === athlete.uidAtlet) {
    return "Pasangan tidak boleh sama dengan atlet utama";
  }

  if (requiredGender === "Campuran" && partner.jenisKelamin === athlete.jenisKelamin) {
    return "Ganda campuran wajib berpasangan putra dan putri";
  }

  if (requiredGender === "Putra" && partner.jenisKelamin !== "L") {
    return "Pasangan sektor putra harus atlet putra";
  }

  if (requiredGender === "Putri" && partner.jenisKelamin !== "P") {
    return "Pasangan sektor putri harus atlet putri";
  }

  return null;
};

const validatePartner = (athlete, partner, sektor) => {
  const message = partnerError(athlete, partner, sektor);
  if (message) throw appError(message, 400);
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

const normalizeNameKey = (value) =>
  String(value || "").trim().toLowerCase();

const pairKeyOf = (uidAtlet, uidPartnerAtlet) =>
  [uidAtlet, uidPartnerAtlet || "-"].sort().join("|");

const groupKeyOf = (uidAtlet, uidPartnerAtlet, sektor) =>
  `${pairKeyOf(uidAtlet, uidPartnerAtlet)}|${sektor}`;

const buildRoundPayload = (row) => {
  const base = {
    babak: row.babak,
    tanggalBabak: null,
    namaLawan: row.lawan,
    namaPasanganLawan: null,
    asalKlubLawan: row.asalKlubLawan || null,
    catatan: "",
  };

  if (row.isBye) {
    return {
      ...base,
      hasil: "Menang",
      skorSet1Kita: null,
      skorSet1Lawan: null,
      skorSet2Kita: null,
      skorSet2Lawan: null,
      skorSet3Kita: null,
      skorSet3Lawan: null,
    };
  }

  if (row.isWalkover) {
    // Lawan WO: kita menang. Skor 21-0 dipakai agar laporan tetap eksplisit.
    return {
      ...base,
      catatan: "Menang WO",
      hasil: "Menang",
      skorSet1Kita: 21,
      skorSet1Lawan: 0,
      skorSet2Kita: 21,
      skorSet2Lawan: 0,
      skorSet3Kita: null,
      skorSet3Lawan: null,
    };
  }

  const resolved = resolveRoundResult(row.skor);
  return {
    ...base,
    hasil: resolved.hasil,
    skorSet1Kita: resolved.skorSet1Kita,
    skorSet1Lawan: resolved.skorSet1Lawan,
    skorSet2Kita: resolved.skorSet2Kita,
    skorSet2Lawan: resolved.skorSet2Lawan,
    skorSet3Kita: resolved.skorSet3Kita,
    skorSet3Lawan: resolved.skorSet3Lawan,
  };
};

export const importExcelReports = async (file, uidTurnamen, user, { dryRun }) => {
  if (!file) {
    throw appError("File Excel wajib diunggah", 400);
  }

  const turnamen = await findCompetitionByUid(uidTurnamen);
  if (!turnamen) {
    throw appError("Data turnamen tidak ditemukan", 404);
  }

  let parsed;
  try {
    parsed = await parseMatchReportWorkbook(file.buffer);
  } catch {
    throw appError(
      "File tidak dapat dibaca. Pastikan format .xlsx dan gunakan template yang disediakan",
      400,
    );
  }

  if (parsed.missingColumns?.length) {
    const labels = parsed.missingColumns.map(
      (key) => MATCH_REPORT_COLUMN_LABELS[key] || key,
    );
    throw appError(`Kolom wajib tidak ditemukan: ${labels.join(", ")}`, 400);
  }

  const { valid, errors } = validateMatchReportRows(parsed.rows);

  const names = [
    ...new Set(
      valid
        .flatMap((row) => [row.namaAtlet, row.namaPasangan])
        .filter(Boolean),
    ),
  ];

  const athletes = await findAthletesByNames(names);
  const athleteByName = new Map();
  athletes.forEach((athlete) => {
    const key = normalizeNameKey(athlete.namaLengkap);
    const list = athleteByName.get(key) || [];
    list.push(athlete);
    athleteByName.set(key, list);
  });

  const resolveAthlete = (nama, rowNumber, fieldLabel) => {
    const matches = athleteByName.get(normalizeNameKey(nama)) || [];
    if (!matches.length) {
      errors.push({
        row: rowNumber,
        field: fieldLabel,
        message: `Nama atlet "${nama}" tidak ditemukan`,
        value: nama,
      });
      return null;
    }
    if (matches.length > 1) {
      errors.push({
        row: rowNumber,
        field: fieldLabel,
        message: `Nama atlet "${nama}" cocok dengan lebih dari satu atlet aktif. Perbaiki data atlet terlebih dahulu`,
        value: nama,
      });
      return null;
    }
    return matches[0];
  };

  const groups = new Map();

  valid.forEach((row) => {
    const atlet = resolveAthlete(
      row.namaAtlet,
      row.row,
      MATCH_REPORT_COLUMN_LABELS.namaAtletPasangan,
    );
    if (!atlet) return;

    let pasangan = null;
    if (row.namaPasangan) {
      pasangan = resolveAthlete(
        row.namaPasangan,
        row.row,
        MATCH_REPORT_COLUMN_LABELS.namaAtletPasangan,
      );
      if (!pasangan) return;
    }

    if (atlet.statusAtlet !== "Aktif") {
      errors.push({
        row: row.row,
        field: MATCH_REPORT_COLUMN_LABELS.namaAtletPasangan,
        message: `Atlet "${row.namaAtlet}" berstatus ${atlet.statusAtlet} dan tidak dapat diimpor`,
        value: row.namaAtlet,
      });
      return;
    }

    if (pasangan && pasangan.statusAtlet !== "Aktif") {
      errors.push({
        row: row.row,
        field: MATCH_REPORT_COLUMN_LABELS.namaAtletPasangan,
        message: `Pasangan "${row.namaPasangan}" berstatus ${pasangan.statusAtlet} dan tidak dapat diimpor`,
        value: row.namaPasangan,
      });
      return;
    }

    const partnerMessage = partnerError(atlet, pasangan, row.sektor);
    if (partnerMessage) {
      errors.push({
        row: row.row,
        field: MATCH_REPORT_COLUMN_LABELS.sektor,
        message: partnerMessage,
        value: row.sektor,
      });
      return;
    }

    const key = groupKeyOf(atlet.uidAtlet, pasangan?.uidAtlet, row.sektor);
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        uidAtlet: atlet.uidAtlet,
        uidPartnerAtlet: pasangan?.uidAtlet || null,
        sektor: row.sektor,
        kelompokUsia: row.kelompokUsia,
        rows: [],
      });
    }
    groups.get(key).rows.push({ ...row, atlet, pasangan });
  });

  // Duplikat babak di dalam satu grup.
  groups.forEach((group) => {
    const seen = new Map();
    const unique = [];
    group.rows.forEach((row) => {
      if (seen.has(row.babak)) {
        errors.push({
          row: row.row,
          field: MATCH_REPORT_COLUMN_LABELS.round,
          message: `Babak ${row.babak} duplikat dalam satu grup (sudah ada di baris ${seen.get(
            row.babak,
          )})`,
          value: row.babak,
        });
        return;
      }
      seen.set(row.babak, row.row);
      unique.push(row);
    });
    group.rows = unique.sort(
      (a, b) => ROUND_ORDER.indexOf(a.babak) - ROUND_ORDER.indexOf(b.babak),
    );
  });

  const existingReports = await findReportsByTurnamen(uidTurnamen);
  const existingByGroup = new Map();
  // Unique DB hanya (uidTurnamen, uidAtlet, sektor), jadi atlet yang sama
  // dengan pasangan berbeda tidak bisa dibuat sebagai laporan kedua.
  const existingByAthleteSector = new Map();

  existingReports.forEach((report) => {
    existingByGroup.set(
      groupKeyOf(report.uidAtlet, report.uidPartnerAtlet, report.sektor),
      report,
    );
    [report.uidAtlet, report.uidPartnerAtlet]
      .filter(Boolean)
      .forEach((uidAtlet) => {
        existingByAthleteSector.set(`${uidAtlet}|${report.sektor}`, report);
      });
  });

  const plans = [];
  let reportsToCreate = 0;
  let roundsToAdd = 0;

  groups.forEach((group) => {
    const existing = existingByGroup.get(group.key) || null;

    if (!existing) {
      const conflict = [group.uidAtlet, group.uidPartnerAtlet]
        .filter(Boolean)
        .map((uidAtlet) =>
          existingByAthleteSector.get(`${uidAtlet}|${group.sektor}`),
        )
        .find(Boolean);

      if (conflict) {
        errors.push({
          row: group.rows[0].row,
          field: MATCH_REPORT_COLUMN_LABELS.namaAtletPasangan,
          message:
            "Laporan untuk atlet dan sektor ini sudah ada dengan pasangan berbeda",
          value: group.rows[0].namaAtlet,
        });
        return;
      }
    }

    const simulated = existing ? sortRounds(existing.babakList) : [];
    const plannedRounds = [];
    let groupError = false;

    for (const row of group.rows) {
      const available = getAvailableRounds(simulated);
      if (!available.includes(row.babak)) {
        const last = getLastRound(simulated);
        const reason =
          last && last.hasil !== "Menang"
            ? `Babak setelah ${last.hasil} tidak diizinkan`
            : `Babak ${row.babak} bukan babak berikutnya. Tersedia: ${
                available.join(", ") || "tidak ada"
              }`;
        errors.push({
          row: row.row,
          field: MATCH_REPORT_COLUMN_LABELS.round,
          message: reason,
          value: row.babak,
        });
        groupError = true;
        break;
      }

      let payload;
      try {
        payload = buildRoundPayload(row);
      } catch (error) {
        errors.push({
          row: row.row,
          field: MATCH_REPORT_COLUMN_LABELS.skorSet1,
          message: error.message,
          value: null,
        });
        groupError = true;
        break;
      }

      plannedRounds.push(payload);
      simulated.push({ babak: payload.babak, hasil: payload.hasil });
    }

    if (groupError || !plannedRounds.length) return;

    if (!existing) reportsToCreate += 1;
    roundsToAdd += plannedRounds.length;
    plans.push({ group, existing, rounds: plannedRounds });
  });

  const errorRows = new Set(errors.map((item) => item.row));

  const result = {
    dryRun: Boolean(dryRun),
    totalRows: parsed.rows.length,
    validRows: Math.max(0, parsed.rows.length - errorRows.size),
    invalidRows: errorRows.size,
    reportsToCreate,
    roundsToAdd,
    errors,
  };

  if (dryRun) {
    return result;
  }

  if (errors.length) {
    throw appError(
      "Import dibatalkan: masih terdapat baris yang tidak valid. Perbaiki file lalu cek ulang",
      422,
    );
  }

  if (!plans.length) {
    throw appError("Tidak ada baris untuk diimport", 400);
  }

  const created = await withTransaction(async (tx) => {
    let reportCount = 0;
    let roundCount = 0;

    for (const plan of plans) {
      let uidHistori = plan.existing?.uidHistori;

      if (!uidHistori) {
        const report = await createReport(
          {
            uidAtlet: plan.group.uidAtlet,
            uidPartnerAtlet: plan.group.uidPartnerAtlet,
            uidTurnamen,
            sektor: plan.group.sektor,
            kelompokUsia: plan.group.kelompokUsia,
            createdBy: user.uidUser,
            updatedBy: user.uidUser,
          },
          tx,
        );
        uidHistori = report.uidHistori;
        reportCount += 1;
      }

      for (const payload of plan.rounds) {
        await createRound(
          {
            ...payload,
            uidHistori,
            createdBy: user.uidUser,
            updatedBy: user.uidUser,
          },
          tx,
        );
        roundCount += 1;
      }
    }

    return { reportsCreated: reportCount, roundsCreated: roundCount };
  });

  return { ...result, ...created };
};

export const downloadMatchReportTemplate = async () => {
  return generateMatchReportTemplate();
};

