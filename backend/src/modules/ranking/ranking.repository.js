import { prisma } from "../../config/db.js";

const atletSelect = {
  uidAtlet: true,
  namaLengkap: true,
  idPbsi: true,
  jenisKelamin: true,
};

export const rankingInclude = {
  atlet: { select: atletSelect },
  pasangan: { select: atletSelect },
};

export const findAthleteByUid = async (uidAtlet) =>
  prisma.mAtlet.findFirst({
    where: { uidAtlet, deletedAt: null },
    select: atletSelect,
  });

export const findAthleteOptions = async ({ search } = {}) =>
  prisma.mAtlet.findMany({
    where: {
      deletedAt: null,
      statusAtlet: "Aktif",
      ...(search
        ? {
            OR: [
              { namaLengkap: { contains: search, mode: "insensitive" } },
              { idPbsi: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    select: atletSelect,
    orderBy: { namaLengkap: "asc" },
    take: 200,
  });

export const findRankingRows = async ({
  kategori,
  sektor,
  kelompokUsia,
  search,
  uidAtlet,
} = {}) => {
  const and = [];

  if (uidAtlet) {
    and.push({ OR: [{ uidAtlet }, { uidPasangan: uidAtlet }] });
  }

  if (search) {
    and.push({
      OR: [
        { atlet: { namaLengkap: { contains: search, mode: "insensitive" } } },
        { atlet: { idPbsi: { contains: search, mode: "insensitive" } } },
        { pasangan: { namaLengkap: { contains: search, mode: "insensitive" } } },
      ],
    });
  }

  return prisma.tRanking.findMany({
    where: {
      deletedAt: null,
      ...(kategori ? { kategori } : {}),
      ...(sektor ? { sektor } : {}),
      ...(kelompokUsia ? { kelompokUsia } : {}),
      ...(and.length ? { AND: and } : {}),
    },
    include: rankingInclude,
    orderBy: [
      { tanggalUpdate: "desc" },
      { createdAt: "desc" },
    ],
  });
};

// Seluruh entri atlet tanpa filter, dipakai untuk menyusun daftar opsi filter
// yang benar-benar tersedia bagi atlet yang sedang dibuka.
export const findAthleteRankingFacets = async (uidAtlet) =>
  prisma.tRanking.findMany({
    where: {
      deletedAt: null,
      OR: [{ uidAtlet }, { uidPasangan: uidAtlet }],
    },
    select: {
      uidRanking: true,
      kategori: true,
      sektor: true,
      kelompokUsia: true,
      tanggalUpdate: true,
      rank: true,
      skorTotal: true,
    },
  });

export const findRankingByUid = async (uidRanking) =>
  prisma.tRanking.findFirst({
    where: { uidRanking, deletedAt: null },
    include: rankingInclude,
  });

export const createRanking = async (data) =>
  prisma.tRanking.create({
    data,
    include: rankingInclude,
  });

export const updateRanking = async (uidRanking, data) =>
  prisma.tRanking.update({
    where: { uidRanking },
    data,
    include: rankingInclude,
  });

export const softDeleteRanking = async (uidRanking, userUid) =>
  prisma.tRanking.update({
    where: { uidRanking },
    data: {
      deletedAt: new Date(),
      deletedBy: userUid,
      updatedBy: userUid,
    },
    include: rankingInclude,
  });
