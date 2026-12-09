import { prisma } from "../../config/db.js";
import { getJakartaTodayDatabaseDate } from "../../utils/matchDate.js";

const athleteSelect = {
  uidAtlet: true,
  namaLengkap: true,
};

const petugasInclude = {
  where: { deletedAt: null },
  orderBy: { urutan: "asc" },
};

export const findEventReportDocument = async (uidTurnamen) => {
  return prisma.mTurnamen.findFirst({
    where: { uidTurnamen, deletedAt: null },
    include: {
      petugasLaporan: petugasInclude,
      laporanKegiatan: true,
    },
  });
};

export const getEventReportList = async (query = {}) => {
  const {
    search,
    status = "aktif",
    page = 1,
    limit = 9,
  } = query;

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 9));
  const safeStatus = ["aktif", "selesai", "semua"].includes(status)
    ? status
    : "aktif";
  const today = getJakartaTodayDatabaseDate();

  const where = { deletedAt: null };
  if (search) {
    where.OR = [
      { namaTurnamen: { contains: search } },
      { lokasiTurnamen: { contains: search } },
    ];
  }
  if (safeStatus === "aktif") where.tanggalBerakhir = { gte: today };
  if (safeStatus === "selesai") where.tanggalBerakhir = { lt: today };

  const orderDir = safeStatus === "selesai" ? "desc" : "asc";
  const orderField =
    safeStatus === "selesai" ? "tanggalBerakhir" : "tanggalMulai";

  const [data, totalItems] = await Promise.all([
    prisma.mTurnamen.findMany({
      where,
      orderBy: { [orderField]: orderDir },
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
      include: {
        _count: {
          select: {
            historiList: { where: { deletedAt: null } },
            petugasLaporan: { where: { deletedAt: null } },
          },
        },
        laporanKegiatan: { select: { kesimpulan: true } },
      },
    }),
    prisma.mTurnamen.count({ where }),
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

export const findEventHistories = async (uidTurnamen) => {
  return prisma.tHistoriPertandingan.findMany({
    where: { uidTurnamen, deletedAt: null },
    include: {
      atlet: { select: athleteSelect },
      partnerAtlet: { select: athleteSelect },
      babakList: {
        where: { deletedAt: null },
        orderBy: { createdAt: "asc" },
      },
    },
  });
};

export const findPetugasOptions = async () => {
  const [pelatih, official] = await Promise.all([
    prisma.mPelatih.findMany({
      where: { deletedAt: null, statusPelatih: "Aktif" },
      select: { uidPelatih: true, namaLengkap: true },
      orderBy: { namaLengkap: "asc" },
    }),
    prisma.mOfficial.findMany({
      where: { deletedAt: null, statusOfficial: "Aktif" },
      select: { uidOfficial: true, namaLengkap: true },
      orderBy: { namaLengkap: "asc" },
    }),
  ]);

  return { pelatih, official };
};

export const findPelatihByUid = async (uidPelatih) => {
  return prisma.mPelatih.findFirst({
    where: { uidPelatih, deletedAt: null },
    select: { uidPelatih: true, namaLengkap: true },
  });
};

export const findOfficialByUid = async (uidOfficial) => {
  return prisma.mOfficial.findFirst({
    where: { uidOfficial, deletedAt: null },
    select: { uidOfficial: true, namaLengkap: true },
  });
};

export const replacePetugasAndKesimpulan = async ({
  uidTurnamen,
  petugas = [],
  kesimpulan,
  userUid,
}) => {
  return prisma.$transaction(async (tx) => {
    await tx.rPetugasLaporan.updateMany({
      where: { uidTurnamen, deletedAt: null },
      data: {
        deletedAt: new Date(),
        deletedBy: userUid,
        updatedBy: userUid,
      },
    });

    const created = [];
    for (const row of petugas) {
      created.push(
        await tx.rPetugasLaporan.create({
          data: {
            uidTurnamen,
            uidPelatih: row.uidPelatih,
            uidOfficial: row.uidOfficial,
            nama: row.nama,
            jabatan: row.jabatan,
            urutan: row.urutan,
            createdBy: userUid,
            updatedBy: userUid,
          },
        }),
      );
    }

    const laporan = await tx.tLaporanKegiatan.upsert({
      where: { uidTurnamen },
      create: {
        uidTurnamen,
        kesimpulan,
        createdBy: userUid,
        updatedBy: userUid,
      },
      update: {
        kesimpulan,
        updatedBy: userUid,
      },
    });

    return { petugas: created, kesimpulan: laporan.kesimpulan };
  });
};
