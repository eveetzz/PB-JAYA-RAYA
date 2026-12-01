import { prisma } from "../../config/db.js";
import {
  dateOnlyToDatabaseDate,
  getJakartaTodayDatabaseDate,
} from "../../utils/matchDate.js";

const testSelect = {
  uidJenisTes: true,
  kode: true,
  nama: true,
  deskripsi: true,
  satuan: true,
  arah: true,
  butuhSubTes: true,
  mode: true,
  parameterSchema: true,
  konfigurasi: true,
  urutan: true,
  aktif: true,
};

const subTestSelect = {
  uidSubTes: true,
  uidJenisTes: true,
  kode: true,
  nama: true,
  mode: true,
  parameterSchema: true,
  konfigurasi: true,
  urutan: true,
  aktif: true,
};

const standardInclude = {
  jenisTes: { select: testSelect },
  subTes: { select: subTestSelect },
};

const resultInclude = {
  atlet: {
    select: {
      uidAtlet: true,
      namaLengkap: true,
      idPbsi: true,
      jenisKelamin: true,
      tanggalLahir: true,
    },
  },
  jenisTes: { select: testSelect },
  subTes: { select: subTestSelect },
  standar: { select: { uidStandarTes: true, versi: true, usiaMin: true, usiaMax: true } },
  periode: {
    select: {
      uidPeriodeTes: true,
      tahun: true,
      periode: true,
      jenisKelamin: true,
      tanggalPelaksanaan: true,
    },
  },
};

export const findTests = async ({ includeInactive = false } = {}) => {
  return prisma.mJenisTes.findMany({
    where: {
      deletedAt: null,
      ...(includeInactive ? {} : { aktif: true }),
    },
    orderBy: [{ urutan: "asc" }, { nama: "asc" }],
    include: {
      subTesList: {
        where: {
          deletedAt: null,
          ...(includeInactive ? {} : { aktif: true }),
        },
        orderBy: [{ urutan: "asc" }, { nama: "asc" }],
        select: subTestSelect,
      },
    },
  });
};

export const findTestByUid = async (uidJenisTes) => {
  return prisma.mJenisTes.findFirst({
    where: { uidJenisTes, deletedAt: null },
    include: {
      subTesList: {
        where: { deletedAt: null },
        orderBy: [{ urutan: "asc" }, { nama: "asc" }],
        select: subTestSelect,
      },
    },
  });
};

export const findTestByKode = async (kode) => {
  return prisma.mJenisTes.findFirst({
    where: { kode, deletedAt: null },
  });
};

export const findTestByKodeIncludingDeleted = async (kode) => {
  return prisma.mJenisTes.findFirst({ where: { kode } });
};

export const restoreTest = async (uidJenisTes, data, userUid) => {
  return prisma.mJenisTes.update({
    where: { uidJenisTes },
    data: {
      ...data,
      deskripsi: data.deskripsi || null,
      parameterSchema: data.parameterSchema ?? null,
      konfigurasi: data.konfigurasi ?? null,
      deletedAt: null,
      deletedBy: null,
      updatedBy: userUid,
    },
  });
};

export const createTest = async (data, userUid) => {
  return prisma.mJenisTes.create({
    data: {
      kode: data.kode,
      nama: data.nama,
      deskripsi: data.deskripsi || null,
      satuan: data.satuan,
      arah: data.arah,
      butuhSubTes: data.butuhSubTes,
      mode: data.mode || null,
      parameterSchema: data.parameterSchema ?? null,
      konfigurasi: data.konfigurasi ?? null,
      urutan: data.urutan ?? 0,
      aktif: data.aktif,
      createdBy: userUid,
      updatedBy: userUid,
    },
  });
};

export const updateTest = async (uidJenisTes, data, userUid) => {
  return prisma.mJenisTes.update({
    where: { uidJenisTes },
    data: {
      ...data,
      ...(data.deskripsi !== undefined
        ? { deskripsi: data.deskripsi || null }
        : {}),
      updatedBy: userUid,
    },
  });
};

export const softDeleteTest = async (uidJenisTes, userUid) => {
  return prisma.$transaction(async (tx) => {
    await tx.mSubTes.updateMany({
      where: { uidJenisTes, deletedAt: null },
      data: {
        deletedAt: new Date(),
        deletedBy: userUid,
        updatedBy: userUid,
      },
    });

    return tx.mJenisTes.update({
      where: { uidJenisTes },
      data: {
        deletedAt: new Date(),
        deletedBy: userUid,
        updatedBy: userUid,
      },
    });
  });
};

export const findSubTestByUid = async (uidSubTes) => {
  return prisma.mSubTes.findFirst({
    where: { uidSubTes, deletedAt: null },
    include: { jenisTes: { select: testSelect } },
  });
};

export const findSubTestByKode = async (uidJenisTes, kode) => {
  return prisma.mSubTes.findFirst({
    where: { uidJenisTes, kode, deletedAt: null },
  });
};

export const findSubTestByKodeIncludingDeleted = async (uidJenisTes, kode) => {
  return prisma.mSubTes.findFirst({ where: { uidJenisTes, kode } });
};

export const restoreSubTest = async (uidSubTes, data, userUid) => {
  return prisma.mSubTes.update({
    where: { uidSubTes },
    data: {
      ...data,
      konfigurasi: data.konfigurasi ?? null,
      deletedAt: null,
      deletedBy: null,
      updatedBy: userUid,
    },
  });
};

export const createSubTest = async (data, userUid) => {
  return prisma.mSubTes.create({
    data: {
      uidJenisTes: data.uidJenisTes,
      kode: data.kode,
      nama: data.nama,
      mode: data.mode,
      parameterSchema: data.parameterSchema,
      konfigurasi: data.konfigurasi ?? null,
      urutan: data.urutan ?? 0,
      aktif: data.aktif,
      createdBy: userUid,
      updatedBy: userUid,
    },
  });
};

export const updateSubTest = async (uidSubTes, data, userUid) => {
  return prisma.mSubTes.update({
    where: { uidSubTes },
    data: {
      ...data,
      updatedBy: userUid,
    },
  });
};

export const softDeleteSubTest = async (uidSubTes, userUid) => {
  return prisma.mSubTes.update({
    where: { uidSubTes },
    data: {
      deletedAt: new Date(),
      deletedBy: userUid,
      updatedBy: userUid,
    },
  });
};

export const findStandards = async (query = {}) => {
  const {
    uidJenisTes,
    uidSubTes,
    jenisKelamin,
    usia,
    aktif,
    search,
    page = 1,
    limit = 50,
  } = query;

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));

  const where = {
    deletedAt: null,
    ...(uidJenisTes ? { uidJenisTes } : {}),
    ...(uidSubTes !== undefined
      ? { uidSubTes: uidSubTes || null }
      : {}),
    ...(jenisKelamin ? { jenisKelamin } : {}),
    ...(aktif !== undefined ? { aktif: aktif === true || aktif === "true" } : {}),
    ...(usia
      ? { usiaMin: { lte: Number(usia) }, usiaMax: { gte: Number(usia) } }
      : {}),
    ...(search
      ? {
          OR: [
            { jenisTes: { nama: { contains: search, mode: "insensitive" } } },
            { subTes: { nama: { contains: search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [data, totalItems] = await Promise.all([
    prisma.mStandarTesFisik.findMany({
      where,
      include: standardInclude,
      orderBy: [
        { jenisTes: { urutan: "asc" } },
        { jenisKelamin: "asc" },
        { usiaMin: "asc" },
        { versi: "desc" },
      ],
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
    }),
    prisma.mStandarTesFisik.count({ where }),
  ]);

  return {
    data,
    meta: {
      totalItems,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(totalItems / safeLimit) || 1,
    },
  };
};

export const findStandardByUid = async (uidStandarTes) => {
  return prisma.mStandarTesFisik.findFirst({
    where: { uidStandarTes, deletedAt: null },
    include: standardInclude,
  });
};

export const findStandardsForOverlap = async ({
  uidJenisTes,
  uidSubTes,
  jenisKelamin,
  excludeUid,
}) => {
  return prisma.mStandarTesFisik.findMany({
    where: {
      uidJenisTes,
      uidSubTes: uidSubTes || null,
      jenisKelamin,
      aktif: true,
      deletedAt: null,
      ...(excludeUid ? { uidStandarTes: { not: excludeUid } } : {}),
    },
  });
};

export const findApplicableStandard = async ({
  uidJenisTes,
  uidSubTes,
  jenisKelamin,
  usia,
  tanggalPelaksanaan,
}) => {
  const date = dateOnlyToDatabaseDate(tanggalPelaksanaan);
  const baseWhere = {
    uidJenisTes,
    jenisKelamin,
    usiaMin: { lte: usia },
    usiaMax: { gte: usia },
    aktif: true,
    deletedAt: null,
    berlakuMulai: { lte: date },
    OR: [{ berlakuSampai: null }, { berlakuSampai: { gte: date } }],
  };

  if (uidSubTes) {
    const exact = await prisma.mStandarTesFisik.findFirst({
      where: { ...baseWhere, uidSubTes },
      include: standardInclude,
      orderBy: [{ berlakuMulai: "desc" }, { versi: "desc" }],
    });
    if (exact) return exact;
  }

  return prisma.mStandarTesFisik.findFirst({
    where: { ...baseWhere, uidSubTes: null },
    include: standardInclude,
    orderBy: [{ berlakuMulai: "desc" }, { versi: "desc" }],
  });
};

export const createStandard = async (data, userUid) => {
  return prisma.mStandarTesFisik.create({
    data: {
      uidJenisTes: data.uidJenisTes,
      uidSubTes: data.uidSubTes || null,
      jenisKelamin: data.jenisKelamin,
      usiaMin: data.usiaMin,
      usiaMax: data.usiaMax,
      ambang: data.ambang,
      versi: data.versi,
      berlakuMulai: dateOnlyToDatabaseDate(data.berlakuMulai),
      berlakuSampai: data.berlakuSampai
        ? dateOnlyToDatabaseDate(data.berlakuSampai)
        : null,
      aktif: data.aktif,
      catatan: data.catatan || null,
      createdBy: userUid,
      updatedBy: userUid,
    },
    include: standardInclude,
  });
};

export const updateStandard = async (uidStandarTes, data, userUid) => {
  return prisma.mStandarTesFisik.update({
    where: { uidStandarTes },
    data: {
      ...data,
      ...(data.uidSubTes !== undefined
        ? { uidSubTes: data.uidSubTes || null }
        : {}),
      ...(data.berlakuMulai !== undefined
        ? { berlakuMulai: dateOnlyToDatabaseDate(data.berlakuMulai) }
        : {}),
      ...(data.berlakuSampai !== undefined
        ? {
            berlakuSampai: data.berlakuSampai
              ? dateOnlyToDatabaseDate(data.berlakuSampai)
              : null,
          }
        : {}),
      ...(data.catatan !== undefined
        ? { catatan: data.catatan || null }
        : {}),
      updatedBy: userUid,
    },
    include: standardInclude,
  });
};

export const softDeleteStandard = async (uidStandarTes, userUid) => {
  return prisma.mStandarTesFisik.update({
    where: { uidStandarTes },
    data: {
      deletedAt: new Date(),
      deletedBy: userUid,
      updatedBy: userUid,
    },
  });
};

export const findPeriods = async (query = {}) => {
  const { tahun, jenisKelamin, search, page = 1, limit = 12 } = query;
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 12));

  const where = {
    deletedAt: null,
    ...(tahun ? { tahun: Number(tahun) } : {}),
    ...(jenisKelamin ? { jenisKelamin } : {}),
    ...(search
      ? {
          OR: [
            { tahun: { equals: Number(search) || -1 } },
            { periode: { equals: Number(search) || -1 } },
          ],
        }
      : {}),
  };

  const [data, totalItems] = await Promise.all([
    prisma.mPeriodeTes.findMany({
      where,
      orderBy: [{ tahun: "desc" }, { periode: "asc" }, { jenisKelamin: "asc" }],
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
      include: {
        _count: { select: { hasilList: { where: { deletedAt: null } } } },
      },
    }),
    prisma.mPeriodeTes.count({ where }),
  ]);

  return {
    data,
    meta: {
      totalItems,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(totalItems / safeLimit) || 1,
    },
  };
};

export const findPeriodByUid = async (uidPeriodeTes) => {
  return prisma.mPeriodeTes.findFirst({
    where: { uidPeriodeTes, deletedAt: null },
    include: {
      _count: { select: { hasilList: { where: { deletedAt: null } } } },
    },
  });
};

const antropometriInclude = {
  periode: {
    select: {
      uidPeriodeTes: true,
      tahun: true,
      periode: true,
      jenisKelamin: true,
      tanggalPelaksanaan: true,
    },
  },
  atlet: {
    select: {
      uidAtlet: true,
      namaLengkap: true,
      idPbsi: true,
      jenisKelamin: true,
    },
  },
};

export const findAnthropometryByPeriodAndAthlete = async (
  uidPeriodeTes,
  uidAtlet,
) => {
  return prisma.tAntropometriTesFisik.findFirst({
    where: { uidPeriodeTes, uidAtlet, deletedAt: null },
  });
};

export const findAnthropometryByPeriod = async (uidPeriodeTes) => {
  return prisma.tAntropometriTesFisik.findMany({
    where: { uidPeriodeTes, deletedAt: null },
    include: antropometriInclude,
    orderBy: [{ atlet: { namaLengkap: "asc" } }],
  });
};

export const findAnthropometryByAthlete = async ({ uidAtlet, tahun }) => {
  return prisma.tAntropometriTesFisik.findMany({
    where: {
      uidAtlet,
      deletedAt: null,
      ...(tahun ? { periode: { tahun: Number(tahun) } } : {}),
    },
    include: antropometriInclude,
    orderBy: [{ periode: { tanggalPelaksanaan: "asc" } }],
  });
};

export const upsertAnthropometry = async (data, userUid) => {
  return prisma.tAntropometriTesFisik.upsert({
    where: {
      uidPeriodeTes_uidAtlet: {
        uidPeriodeTes: data.uidPeriodeTes,
        uidAtlet: data.uidAtlet,
      },
    },
    create: {
      uidPeriodeTes: data.uidPeriodeTes,
      uidAtlet: data.uidAtlet,
      tinggiBadan: data.tinggiBadan,
      beratBadan: data.beratBadan,
      createdBy: userUid,
      updatedBy: userUid,
    },
    update: {
      tinggiBadan: data.tinggiBadan,
      beratBadan: data.beratBadan,
      deletedAt: null,
      deletedBy: null,
      updatedBy: userUid,
    },
  });
};

export const findPeriodByKey = async ({ tahun, periode, jenisKelamin }) => {
  return prisma.mPeriodeTes.findFirst({
    where: { tahun, periode, jenisKelamin, deletedAt: null },
  });
};

export const findPeriodByKeyIncludingDeleted = async ({
  tahun,
  periode,
  jenisKelamin,
}) => {
  return prisma.mPeriodeTes.findFirst({
    where: { tahun, periode, jenisKelamin },
  });
};

export const restorePeriod = async (uidPeriodeTes, data, userUid) => {
  return prisma.mPeriodeTes.update({
    where: { uidPeriodeTes },
    data: {
      ...data,
      tanggalPelaksanaan: dateOnlyToDatabaseDate(data.tanggalPelaksanaan),
      deletedAt: null,
      deletedBy: null,
      updatedBy: userUid,
    },
  });
};

export const createPeriod = async (data, userUid) => {
  return prisma.mPeriodeTes.create({
    data: {
      tahun: data.tahun,
      periode: data.periode,
      jenisKelamin: data.jenisKelamin,
      tanggalPelaksanaan: dateOnlyToDatabaseDate(data.tanggalPelaksanaan),
      createdBy: userUid,
      updatedBy: userUid,
    },
  });
};

export const updatePeriod = async (uidPeriodeTes, data, userUid) => {
  return prisma.mPeriodeTes.update({
    where: { uidPeriodeTes },
    data: {
      ...data,
      ...(data.tanggalPelaksanaan !== undefined
        ? {
            tanggalPelaksanaan: dateOnlyToDatabaseDate(data.tanggalPelaksanaan),
          }
        : {}),
      updatedBy: userUid,
    },
  });
};

export const softDeletePeriod = async (uidPeriodeTes, userUid) => {
  return prisma.$transaction(async (tx) => {
    await tx.tHasilTesFisik.updateMany({
      where: { uidPeriodeTes, deletedAt: null },
      data: {
        deletedAt: new Date(),
        deletedBy: userUid,
        updatedBy: userUid,
      },
    });

    return tx.mPeriodeTes.update({
      where: { uidPeriodeTes },
      data: {
        deletedAt: new Date(),
        deletedBy: userUid,
        updatedBy: userUid,
      },
    });
  });
};

export const countResultsByPeriod = async (uidPeriodeTes) => {
  return prisma.tHasilTesFisik.findMany({
    where: { uidPeriodeTes, deletedAt: null },
    select: {
      uidAtlet: true,
      uidJenisTes: true,
      uidSubTes: true,
      subTesKey: true,
      kategori: true,
    },
  });
};

export const countActiveAthletesByGender = async (jenisKelamin) => {
  return prisma.mAtlet.count({
    where: {
      deletedAt: null,
      statusAtlet: "Aktif",
      jenisKelamin,
    },
  });
};

export const findActiveAthletes = async ({ jenisKelamin, search }) => {
  return prisma.mAtlet.findMany({
    where: {
      deletedAt: null,
      statusAtlet: "Aktif",
      jenisKelamin,
      ...(search
        ? {
            OR: [
              { namaLengkap: { contains: search, mode: "insensitive" } },
              { idPbsi: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    select: {
      uidAtlet: true,
      namaLengkap: true,
      idPbsi: true,
      jenisKelamin: true,
      tanggalLahir: true,
    },
    orderBy: { namaLengkap: "asc" },
  });
};

export const findAthleteByUid = async (uidAtlet) => {
  return prisma.mAtlet.findFirst({
    where: { uidAtlet, deletedAt: null },
    select: {
      uidAtlet: true,
      namaLengkap: true,
      jenisKelamin: true,
      tanggalLahir: true,
      statusAtlet: true,
    },
  });
};

export const findResultsByPeriod = async ({
  uidPeriodeTes,
  uidJenisTes,
  uidSubTes,
  uidAtlet,
  search,
}) => {
  return prisma.tHasilTesFisik.findMany({
    where: {
      uidPeriodeTes,
      deletedAt: null,
      ...(uidJenisTes ? { uidJenisTes } : {}),
      ...(uidSubTes !== undefined ? { uidSubTes: uidSubTes || null } : {}),
      ...(uidAtlet ? { uidAtlet } : {}),
      ...(search
        ? {
            atlet: {
              OR: [
                { namaLengkap: { contains: search, mode: "insensitive" } },
                { idPbsi: { contains: search, mode: "insensitive" } },
              ],
            },
          }
        : {}),
    },
    include: resultInclude,
    orderBy: [{ atlet: { namaLengkap: "asc" } }, { createdAt: "desc" }],
  });
};

export const findResultByUid = async (uidHasilTes) => {
  return prisma.tHasilTesFisik.findFirst({
    where: { uidHasilTes, deletedAt: null },
    include: resultInclude,
  });
};

export const findResultsByAthlete = async ({ uidAtlet, tahun }) => {
  return prisma.tHasilTesFisik.findMany({
    where: {
      uidAtlet,
      deletedAt: null,
      ...(tahun ? { periode: { tahun: Number(tahun) } } : {}),
    },
    include: resultInclude,
    orderBy: [{ periode: { tanggalPelaksanaan: "desc" } }, { createdAt: "desc" }],
  });
};

export const upsertResult = async (data, userUid) => {
  return prisma.tHasilTesFisik.upsert({
    where: {
      uidPeriodeTes_uidAtlet_uidJenisTes_subTesKey: {
        uidPeriodeTes: data.uidPeriodeTes,
        uidAtlet: data.uidAtlet,
        uidJenisTes: data.uidJenisTes,
        subTesKey: data.subTesKey,
      },
    },
    create: {
      uidPeriodeTes: data.uidPeriodeTes,
      uidAtlet: data.uidAtlet,
      uidJenisTes: data.uidJenisTes,
      uidSubTes: data.uidSubTes || null,
      subTesKey: data.subTesKey,
      uidStandarTes: data.uidStandarTes,
      usia: data.usia,
      parameter: data.parameter,
      nilai: data.nilai,
      kategori: data.kategori,
      skor: data.skor,
      createdBy: userUid,
      updatedBy: userUid,
    },
    update: {
      uidSubTes: data.uidSubTes || null,
      uidStandarTes: data.uidStandarTes,
      usia: data.usia,
      parameter: data.parameter,
      nilai: data.nilai,
      kategori: data.kategori,
      skor: data.skor,
      deletedAt: null,
      deletedBy: null,
      updatedBy: userUid,
    },
    include: resultInclude,
  });
};

export const softDeleteResult = async (uidHasilTes, userUid) => {
  return prisma.tHasilTesFisik.update({
    where: { uidHasilTes },
    data: {
      deletedAt: new Date(),
      deletedBy: userUid,
      updatedBy: userUid,
    },
  });
};

export const getJakartaDateForQuery = () => getJakartaTodayDatabaseDate();
