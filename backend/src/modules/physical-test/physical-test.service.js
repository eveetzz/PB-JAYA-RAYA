import { appError } from "../../utils/errorHandler.js";
import { toDateOnlyString } from "../../utils/matchDate.js";
import {
  calculateAgeAtDate,
  evaluateResult,
} from "./physical-test.evaluator.js";
import {
  countActiveAthletesByGender,
  countResultsByPeriod,
  createPeriod,
  findAnthropometryByAthlete,
  findAnthropometryByPeriod,
  createStandard,
  createSubTest,
  createTest,
  findActiveAthletes,
  findApplicableStandard,
  findAthleteByUid,
  findPeriodByKey,
  findPeriodByKeyIncludingDeleted,
  findPeriodByUid,
  findPeriods,
  findResultByUid,
  findResultsByAthlete,
  findResultsByPeriod,
  findStandardByUid,
  findStandards,
  findStandardsForOverlap,
  findSubTestByKode,
  findSubTestByKodeIncludingDeleted,
  findSubTestByUid,
  findTestByKode,
  findTestByKodeIncludingDeleted,
  findTestByUid,
  findTests,
  restorePeriod,
  restoreSubTest,
  restoreTest,
  softDeletePeriod,
  softDeleteResult,
  softDeleteStandard,
  softDeleteSubTest,
  softDeleteTest,
  updatePeriod,
  updateStandard,
  updateSubTest,
  updateTest,
  upsertAnthropometry,
  upsertResult,
} from "./physical-test.repository.js";

const KATEGORI_URUTAN = ["Poor", "Average", "Good", "Very Good", "Excellent"];

const tanggalOnly = (value) => toDateOnlyString(value);

const tahunDariTanggal = (value) => {
  const tanggal = tanggalOnly(value);
  if (!tanggal) throw appError("Tanggal pelaksanaan tidak valid", 400);
  return Number(tanggal.slice(0, 4));
};

const mapTest = (test) => ({
  ...test,
  subTesList: (test.subTesList || []).map((subTes) => ({ ...subTes })),
});

const mapPeriod = (period) => ({
  ...period,
  tanggalPelaksanaan: tanggalOnly(period.tanggalPelaksanaan),
  jumlahHasil: period._count?.hasilList ?? period.jumlahHasil ?? 0,
});

const mapResult = (result) => ({
  uidHasilTes: result.uidHasilTes,
  uidPeriodeTes: result.uidPeriodeTes,
  uidAtlet: result.uidAtlet,
  uidJenisTes: result.uidJenisTes,
  uidSubTes: result.uidSubTes,
  subTesKey: result.subTesKey,
  usia: result.usia,
  parameter: result.parameter,
  nilai: result.nilai,
  kategori: result.kategori,
  skor: result.skor,
  updatedAt: result.updatedAt,
  atlet: result.atlet
    ? { ...result.atlet, tanggalLahir: tanggalOnly(result.atlet.tanggalLahir) }
    : null,
  jenisTes: result.jenisTes ? mapTest(result.jenisTes) : null,
  subTes: result.subTes || null,
  standar: result.standar || null,
  periode: result.periode
    ? {
        ...result.periode,
        tanggalPelaksanaan: tanggalOnly(result.periode.tanggalPelaksanaan),
      }
    : null,
});

const mapAnthropometry = (row) => ({
  uidAntropometri: row.uidAntropometri,
  uidPeriodeTes: row.uidPeriodeTes,
  uidAtlet: row.uidAtlet,
  tinggiBadan: row.tinggiBadan,
  beratBadan: row.beratBadan,
  updatedAt: row.updatedAt,
  atlet: row.atlet || null,
  periode: row.periode
    ? {
        ...row.periode,
        tanggalPelaksanaan: tanggalOnly(row.periode.tanggalPelaksanaan),
      }
    : null,
});

const angkaOpsional = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const assertUniqueKode = async (kode, excludeUid = null) => {
  const existing = await findTestByKode(kode);
  if (existing && existing.uidJenisTes !== excludeUid) {
    throw appError(`Kode tes "${kode}" sudah dipakai`, 409);
  }
};

const resolveSubTes = async ({ uidJenisTes, uidSubTes }) => {
  if (!uidSubTes) return { subTes: null, subTesKey: "" };

  const subTes = await findSubTestByUid(uidSubTes);
  if (!subTes) throw appError("Sub tes tidak ditemukan", 404);
  if (subTes.uidJenisTes !== uidJenisTes) {
    throw appError("Sub tes tidak sesuai dengan jenis tes", 400);
  }

  return { subTes, subTesKey: subTes.kode };
};

const buildPenilaian = async ({
  uidPeriodeTes,
  uidAtlet,
  uidJenisTes,
  uidSubTes,
  parameter,
}) => {
  const period = await findPeriodByUid(uidPeriodeTes);
  if (!period) throw appError("Periode tes tidak ditemukan", 404);

  const athlete = await findAthleteByUid(uidAtlet);
  if (!athlete) throw appError("Atlet tidak ditemukan", 404);

  if (athlete.jenisKelamin !== period.jenisKelamin) {
    throw appError("Atlet tidak sesuai dengan jenis kelamin periode tes", 400);
  }

  const test = await findTestByUid(uidJenisTes);
  if (!test) throw appError("Jenis tes tidak ditemukan", 404);
  if (!test.aktif) throw appError("Jenis tes tidak aktif", 400);

  const { subTes, subTesKey } = await resolveSubTes({ uidJenisTes, uidSubTes });

  if (test.butuhSubTes && !subTes) {
    throw appError("Sub tes wajib dipilih untuk tes ini", 400);
  }
  if (!test.butuhSubTes && subTes) {
    throw appError("Tes ini tidak memakai sub tes", 400);
  }
  if (subTes && !subTes.aktif) {
    throw appError("Sub tes tidak aktif", 400);
  }

  const usia = calculateAgeAtDate(
    athlete.tanggalLahir,
    period.tanggalPelaksanaan,
  );

  const standard = await findApplicableStandard({
    uidJenisTes,
    uidSubTes: subTes?.uidSubTes || null,
    jenisKelamin: period.jenisKelamin,
    usia,
    tanggalPelaksanaan: period.tanggalPelaksanaan,
  });

  if (!standard) {
    throw appError(
      `Standar penilaian untuk usia ${usia} tahun belum tersedia. Tambahkan standar melalui menu Standar Tes Fisik.`,
      422,
    );
  }

  const { nilai, kategori, skor } = evaluateResult({
    test,
    subTest: subTes,
    standard,
    parameter,
  });

  return {
    periode: period,
    atlet: athlete,
    tes: test,
    subTes,
    subTesKey,
    standar: standard,
    usia,
    nilai,
    kategori,
    skor,
    parameter,
  };
};

export const fetchTests = async (query = {}) => {
  const tests = await findTests({ includeInactive: query.includeInactive });
  return { data: tests.map(mapTest) };
};

export const addTest = async (payload, userUid) => {
  await assertUniqueKode(payload.kode);
  const deleted = await findTestByKodeIncludingDeleted(payload.kode);
  const test = deleted?.deletedAt
    ? await restoreTest(deleted.uidJenisTes, payload, userUid)
    : await createTest(payload, userUid);
  return mapTest({ ...test, subTesList: [] });
};

export const editTest = async (uidJenisTes, payload, userUid) => {
  const existing = await findTestByUid(uidJenisTes);
  if (!existing) throw appError("Jenis tes tidak ditemukan", 404);

  if (payload.kode) {
    await assertUniqueKode(payload.kode, uidJenisTes);
    const revoked = await findTestByKodeIncludingDeleted(payload.kode);
    if (revoked && revoked.uidJenisTes !== uidJenisTes) {
      throw appError(`Kode tes "${payload.kode}" sudah dipakai`, 409);
    }
  }

  if (payload.butuhSubTes === false) {
    payload.mode = payload.mode ?? existing.mode ?? "THRESHOLD";
  }

  const updated = await updateTest(uidJenisTes, payload, userUid);
  return mapTest(updated);
};

export const removeTest = async (uidJenisTes, userUid) => {
  const existing = await findTestByUid(uidJenisTes);
  if (!existing) throw appError("Jenis tes tidak ditemukan", 404);
  await softDeleteTest(uidJenisTes, userUid);
  return { uidJenisTes };
};

export const addSubTest = async (payload, userUid) => {
  const test = await findTestByUid(payload.uidJenisTes);
  if (!test) throw appError("Jenis tes tidak ditemukan", 404);
  if (!test.butuhSubTes) {
    throw appError("Jenis tes ini tidak memakai sub tes", 400);
  }

  const existing = await findSubTestByKode(payload.uidJenisTes, payload.kode);
  if (existing)
    throw appError(`Kode sub tes "${payload.kode}" sudah dipakai`, 409);

  const deleted = await findSubTestByKodeIncludingDeleted(
    payload.uidJenisTes,
    payload.kode,
  );
  if (deleted?.deletedAt) {
    const restored = await restoreSubTest(deleted.uidSubTes, payload, userUid);
    return { ...restored };
  }

  const subTes = await createSubTest(payload, userUid);
  return { ...subTes };
};

export const editSubTest = async (uidSubTes, payload, userUid) => {
  const existing = await findSubTestByUid(uidSubTes);
  if (!existing) throw appError("Sub tes tidak ditemukan", 404);

  if (payload.kode && payload.kode !== existing.kode) {
    const duplicate = await findSubTestByKode(
      payload.uidJenisTes || existing.uidJenisTes,
      payload.kode,
    );
    if (duplicate && duplicate.uidSubTes !== uidSubTes) {
      throw appError(`Kode sub tes "${payload.kode}" sudah dipakai`, 409);
    }
    const revoked = await findSubTestByKodeIncludingDeleted(
      payload.uidJenisTes || existing.uidJenisTes,
      payload.kode,
    );
    if (revoked && revoked.uidSubTes !== uidSubTes) {
      throw appError(`Kode sub tes "${payload.kode}" sudah dipakai`, 409);
    }
  }

  const updated = await updateSubTest(uidSubTes, payload, userUid);
  return { ...updated };
};

export const removeSubTest = async (uidSubTes, userUid) => {
  const existing = await findSubTestByUid(uidSubTes);
  if (!existing) throw appError("Sub tes tidak ditemukan", 404);
  await softDeleteSubTest(uidSubTes, userUid);
  return { uidSubTes };
};

const validateAmbangOrder = (ambang) => {
  const kategori = ambang.map((tier) => tier.kategori);
  const seen = new Set();

  for (const item of kategori) {
    if (seen.has(item)) {
      throw appError(`Kategori "${item}" tidak boleh duplikat`, 400);
    }
    seen.add(item);
  }

  const bestToWorst = [...KATEGORI_URUTAN].reverse();
  const known = kategori.filter((item) => KATEGORI_URUTAN.includes(item));
  const sorted = [...known].sort(
    (a, b) => bestToWorst.indexOf(a) - bestToWorst.indexOf(b),
  );
  if (known.join("|") !== sorted.join("|")) {
    throw appError(
      "Urutan ambang harus dari kategori terbaik ke terburuk",
      400,
    );
  }
};

const assertNoOverlap = async (payload, excludeUid = null) => {
  const rows = await findStandardsForOverlap({
    uidJenisTes: payload.uidJenisTes,
    uidSubTes: payload.uidSubTes,
    jenisKelamin: payload.jenisKelamin,
    excludeUid,
  });

  const mulai = tanggalOnly(payload.berlakuMulai);
  const selesai = payload.berlakuSampai
    ? tanggalOnly(payload.berlakuSampai)
    : null;

  const bentrok = rows.find((row) => {
    const rowMulai = tanggalOnly(row.berlakuMulai);
    const rowSelesai = row.berlakuSampai
      ? tanggalOnly(row.berlakuSampai)
      : null;
    const usiaBentrok =
      payload.usiaMin <= row.usiaMax && payload.usiaMax >= row.usiaMin;
    const tanggalBentrok =
      (selesai === null || rowMulai <= selesai) &&
      (rowSelesai === null || mulai <= rowSelesai);
    return usiaBentrok && tanggalBentrok;
  });

  if (bentrok) {
    throw appError(
      `Standar bentrok dengan versi ${bentrok.versi} (usia ${bentrok.usiaMin}-${bentrok.usiaMax}). Nonaktifkan standar lama terlebih dahulu.`,
      409,
    );
  }
};

export const fetchStandards = async (query = {}) => {
  const result = await findStandards(query);
  return {
    data: result.data.map((row) => ({
      ...row,
      berlakuMulai: tanggalOnly(row.berlakuMulai),
      berlakuSampai: row.berlakuSampai ? tanggalOnly(row.berlakuSampai) : null,
    })),
    meta: result.meta,
  };
};

export const addStandard = async (payload, userUid) => {
  validateAmbangOrder(payload.ambang);
  await assertNoOverlap(payload);
  const row = await createStandard(payload, userUid);
  return {
    ...row,
    berlakuMulai: tanggalOnly(row.berlakuMulai),
    berlakuSampai: row.berlakuSampai ? tanggalOnly(row.berlakuSampai) : null,
  };
};

export const editStandard = async (uidStandarTes, payload, userUid) => {
  const existing = await findStandardByUid(uidStandarTes);
  if (!existing) throw appError("Standar tes tidak ditemukan", 404);

  const merged = {
    uidJenisTes: existing.uidJenisTes,
    uidSubTes: existing.uidSubTes,
    jenisKelamin: existing.jenisKelamin,
    usiaMin: existing.usiaMin,
    usiaMax: existing.usiaMax,
    ambang: existing.ambang,
    versi: existing.versi,
    berlakuMulai: tanggalOnly(existing.berlakuMulai),
    berlakuSampai: existing.berlakuSampai
      ? tanggalOnly(existing.berlakuSampai)
      : null,
    aktif: existing.aktif,
    ...payload,
  };

  if (merged.usiaMin > merged.usiaMax) {
    throw appError(
      "Usia minimal tidak boleh lebih besar dari usia maksimal",
      400,
    );
  }

  validateAmbangOrder(merged.ambang);

  if (merged.aktif) {
    await assertNoOverlap(merged, uidStandarTes);
  }

  const row = await updateStandard(uidStandarTes, payload, userUid);
  return {
    ...row,
    berlakuMulai: tanggalOnly(row.berlakuMulai),
    berlakuSampai: row.berlakuSampai ? tanggalOnly(row.berlakuSampai) : null,
  };
};

export const removeStandard = async (uidStandarTes, userUid) => {
  const existing = await findStandardByUid(uidStandarTes);
  if (!existing) throw appError("Standar tes tidak ditemukan", 404);
  await softDeleteStandard(uidStandarTes, userUid);
  return { uidStandarTes };
};

export const validateStandard = async (payload) => {
  validateAmbangOrder(payload.ambang);

  const test = await findTestByUid(payload.uidJenisTes);
  if (!test) throw appError("Jenis tes tidak ditemukan", 404);

  if (payload.uidSubTes) {
    const subTes = await findSubTestByUid(payload.uidSubTes);
    if (!subTes) throw appError("Sub tes tidak ditemukan", 404);
    if (subTes.uidJenisTes !== payload.uidJenisTes) {
      throw appError("Sub tes tidak sesuai dengan jenis tes", 400);
    }
  }

  const overlaps = await findStandardsForOverlap({
    uidJenisTes: payload.uidJenisTes,
    uidSubTes: payload.uidSubTes,
    jenisKelamin: payload.jenisKelamin,
    excludeUid: payload.uidStandarTes || null,
  });

  return {
    valid: true,
    jumlahStandarAktif: overlaps.length,
  };
};

export const fetchPeriods = async (query = {}) => {
  const result = await findPeriods(query);
  return {
    data: result.data.map(mapPeriod),
    meta: result.meta,
  };
};

export const fetchPeriod = async (uidPeriodeTes) => {
  const period = await findPeriodByUid(uidPeriodeTes);
  if (!period) throw appError("Periode tes tidak ditemukan", 404);
  return mapPeriod(period);
};

const buildPeriodPayload = async (payload, existing = null) => {
  const tanggalPelaksanaan = tanggalOnly(
    payload.tanggalPelaksanaan ?? existing?.tanggalPelaksanaan,
  );
  const periode = payload.periode ?? existing?.periode;
  const jenisKelamin = payload.jenisKelamin ?? existing?.jenisKelamin;
  const tahun = tahunDariTanggal(tanggalPelaksanaan);

  const duplicate = await findPeriodByKey({ tahun, periode, jenisKelamin });
  if (duplicate && duplicate.uidPeriodeTes !== existing?.uidPeriodeTes) {
    throw appError(
      `Periode ${periode} tahun ${tahun} untuk jenis kelamin ini sudah terdaftar`,
      409,
    );
  }

  return {
    tahun,
    periode,
    jenisKelamin,
    tanggalPelaksanaan,
  };
};

export const addPeriod = async (payload, userUid) => {
  const data = await buildPeriodPayload(payload);

  const deleted = await findPeriodByKeyIncludingDeleted(data);
  const period = deleted?.deletedAt
    ? await restorePeriod(deleted.uidPeriodeTes, data, userUid)
    : await createPeriod(data, userUid);

  return mapPeriod(period);
};

export const editPeriod = async (uidPeriodeTes, payload, userUid) => {
  const existing = await findPeriodByUid(uidPeriodeTes);
  if (!existing) throw appError("Periode tes tidak ditemukan", 404);

  const data = await buildPeriodPayload(payload, existing);

  if (
    (existing.jumlahHasil || 0) > 0 &&
    data.jenisKelamin !== existing.jenisKelamin
  ) {
    throw appError(
      "Jenis kelamin periode tidak dapat diubah karena sudah memiliki hasil tes",
      409,
    );
  }

  const conflict = await findPeriodByKeyIncludingDeleted(data);
  if (conflict && conflict.uidPeriodeTes !== uidPeriodeTes) {
    throw appError(
      `Periode ${data.periode} tahun ${data.tahun} untuk jenis kelamin ini sudah terdaftar`,
      409,
    );
  }

  const period = await updatePeriod(uidPeriodeTes, data, userUid);
  return mapPeriod(period);
};

export const removePeriod = async (uidPeriodeTes, userUid) => {
  const existing = await findPeriodByUid(uidPeriodeTes);
  if (!existing) throw appError("Periode tes tidak ditemukan", 404);
  await softDeletePeriod(uidPeriodeTes, userUid);
  return { uidPeriodeTes };
};

export const fetchPeriodAthletes = async (uidPeriodeTes, query = {}) => {
  const period = await findPeriodByUid(uidPeriodeTes);
  if (!period) throw appError("Periode tes tidak ditemukan", 404);

  const [athletes, results, totalAtlet, anthropometry] = await Promise.all([
    findActiveAthletes({
      jenisKelamin: period.jenisKelamin,
      search: query.search,
    }),
    countResultsByPeriod(uidPeriodeTes),
    countActiveAthletesByGender(period.jenisKelamin),
    findAnthropometryByPeriod(uidPeriodeTes),
  ]);

  const hasilMap = new Map();
  for (const row of results) {
    const key = row.uidAtlet || "";
    if (!hasilMap.has(key)) hasilMap.set(key, []);
    hasilMap.get(key).push({
      uidJenisTes: row.uidJenisTes,
      uidSubTes: row.uidSubTes,
      subTesKey: row.subTesKey,
      kategori: row.kategori,
    });
  }

  const antropometriMap = new Map(
    anthropometry.map((row) => [row.uidAtlet, row]),
  );

  const data = athletes.map((athlete) => ({
    ...athlete,
    tanggalLahir: tanggalOnly(athlete.tanggalLahir),
    usia: calculateAgeAtDate(athlete.tanggalLahir, period.tanggalPelaksanaan),
    hasil: hasilMap.get(athlete.uidAtlet) || [],
    antropometri: mapAnthropometry(
      antropometriMap.get(athlete.uidAtlet) || {
        uidAtlet: athlete.uidAtlet,
        uidPeriodeTes,
        tinggiBadan: null,
        beratBadan: null,
      },
    ),
  }));

  return {
    data,
    meta: {
      uidPeriodeTes,
      jenisKelamin: period.jenisKelamin,
      tanggalPelaksanaan: tanggalOnly(period.tanggalPelaksanaan),
      totalAtlet,
    },
  };
};

const validasiPeriodeAtlet = async (uidPeriodeTes, uidAtlet) => {
  const period = await findPeriodByUid(uidPeriodeTes);
  if (!period) throw appError("Periode tes tidak ditemukan", 404);

  const athlete = await findAthleteByUid(uidAtlet);
  if (!athlete) throw appError("Atlet tidak ditemukan", 404);

  if (athlete.jenisKelamin !== period.jenisKelamin) {
    throw appError(
      "Atlet tidak sesuai dengan jenis kelamin periode tes",
      400,
    );
  }

  return { period, athlete };
};

export const saveAnthropometry = async (
  uidPeriodeTes,
  payload,
  userUid,
) => {
  await validasiPeriodeAtlet(uidPeriodeTes, payload.uidAtlet);

  const tinggiBadan = angkaOpsional(payload.tinggiBadan);
  const beratBadan = angkaOpsional(payload.beratBadan);

  if (tinggiBadan === null && beratBadan === null) {
    throw appError("Minimal tinggi badan atau berat badan harus diisi", 400);
  }

  const row = await upsertAnthropometry(
    {
      uidPeriodeTes,
      uidAtlet: payload.uidAtlet,
      tinggiBadan,
      beratBadan,
    },
    userUid,
  );

  return mapAnthropometry(row);
};

const simpanAntropometriDariPayload = async (
  uidPeriodeTes,
  payload,
  userUid,
) => {
  if (
    payload.tinggiBadan === undefined &&
    payload.beratBadan === undefined
  ) {
    return;
  }

  const tinggiBadan = angkaOpsional(payload.tinggiBadan);
  const beratBadan = angkaOpsional(payload.beratBadan);
  if (tinggiBadan === null && beratBadan === null) return;

  await saveAnthropometry(
    uidPeriodeTes,
    {
      uidAtlet: payload.uidAtlet,
      tinggiBadan,
      beratBadan,
    },
    userUid,
  );
};

export const fetchPeriodAnthropometry = async (uidPeriodeTes) => {
  const period = await findPeriodByUid(uidPeriodeTes);
  if (!period) throw appError("Periode tes tidak ditemukan", 404);

  const rows = await findAnthropometryByPeriod(uidPeriodeTes);
  return { data: rows.map(mapAnthropometry) };
};

export const fetchAthleteAnthropometry = async (uidAtlet, query = {}) => {
  const athlete = await findAthleteByUid(uidAtlet);
  if (!athlete) throw appError("Atlet tidak ditemukan", 404);

  const rows = await findAnthropometryByAthlete({
    uidAtlet,
    tahun: query.tahun,
  });

  return {
    data: rows.map(mapAnthropometry),
    meta: { uidAtlet, namaAtlet: athlete.namaLengkap, total: rows.length },
  };
};

export const previewResult = async (uidPeriodeTes, payload) => {
  const hasil = await buildPenilaian({
    uidPeriodeTes,
    uidAtlet: payload.uidAtlet,
    uidJenisTes: payload.uidJenisTes,
    uidSubTes: payload.uidSubTes,
    parameter: payload.parameter,
  });

  return {
    uidAtlet: hasil.atlet.uidAtlet,
    namaAtlet: hasil.atlet.namaLengkap,
    usia: hasil.usia,
    uidJenisTes: hasil.tes.uidJenisTes,
    uidSubTes: hasil.subTes?.uidSubTes || null,
    subTesKey: hasil.subTesKey,
    satuan: hasil.tes.satuan,
    arah: hasil.tes.arah,
    parameter: hasil.parameter,
    nilai: hasil.nilai,
    kategori: hasil.kategori,
    skor: hasil.skor,
    standar: {
      uidStandarTes: hasil.standar.uidStandarTes,
      versi: hasil.standar.versi,
      usiaMin: hasil.standar.usiaMin,
      usiaMax: hasil.standar.usiaMax,
      ambang: hasil.standar.ambang,
    },
  };
};

export const saveResult = async (uidPeriodeTes, payload, userUid) => {
  const hasil = await buildPenilaian({
    uidPeriodeTes,
    uidAtlet: payload.uidAtlet,
    uidJenisTes: payload.uidJenisTes,
    uidSubTes: payload.uidSubTes,
    parameter: payload.parameter,
  });

  const saved = await upsertResult(
    {
      uidPeriodeTes,
      uidAtlet: hasil.atlet.uidAtlet,
      uidJenisTes: hasil.tes.uidJenisTes,
      uidSubTes: hasil.subTes?.uidSubTes || null,
      subTesKey: hasil.subTesKey,
      uidStandarTes: hasil.standar.uidStandarTes,
      usia: hasil.usia,
      parameter: hasil.parameter,
      nilai: hasil.nilai,
      kategori: hasil.kategori,
      skor: hasil.skor,
    },
    userUid,
  );

  await simpanAntropometriDariPayload(uidPeriodeTes, payload, userUid);

  return mapResult(saved);
};

export const fetchPeriodResults = async (uidPeriodeTes, query = {}) => {
  const period = await findPeriodByUid(uidPeriodeTes);
  if (!period) throw appError("Periode tes tidak ditemukan", 404);

  const results = await findResultsByPeriod({
    uidPeriodeTes,
    uidJenisTes: query.uidJenisTes,
    uidSubTes: query.uidSubTes,
    uidAtlet: query.uidAtlet,
    search: query.search,
  });

  const data = results.map(mapResult);
  const kategori = data.reduce((acc, row) => {
    acc[row.kategori] = (acc[row.kategori] || 0) + 1;
    return acc;
  }, {});

  return {
    data,
    summary: {
      totalHasil: data.length,
      kategori,
      rataRataSkor: data.length
        ? Number(
            (
              data.reduce((total, row) => total + (row.skor || 0), 0) /
              data.length
            ).toFixed(2),
          )
        : 0,
    },
  };
};

export const removeResult = async (uidHasilTes, userUid) => {
  const existing = await findResultByUid(uidHasilTes);
  if (!existing) throw appError("Hasil tes tidak ditemukan", 404);
  await softDeleteResult(uidHasilTes, userUid);
  return { uidHasilTes };
};

export const fetchAthleteResults = async (uidAtlet, query = {}) => {
  const athlete = await findAthleteByUid(uidAtlet);
  if (!athlete) throw appError("Atlet tidak ditemukan", 404);

  const results = await findResultsByAthlete({ uidAtlet, tahun: query.tahun });
  const data = results.map(mapResult);

  return {
    data,
    meta: {
      uidAtlet,
      namaAtlet: athlete.namaLengkap,
      total: data.length,
    },
  };
};
