import { prisma } from "../../config/db.js";
import { dateOnlyToDatabaseDate } from "../../utils/matchDate.js";

const athleteSelect = {
  uidAtlet: true,
  idPbsi: true,
  namaLengkap: true,
  foto: true,
  jenisKelamin: true,
  statusAtlet: true,
  klubSaatIni: true,
};

const reportInclude = {
  pertandingan: true,
  atlet: { select: athleteSelect },
  partnerAtlet: { select: athleteSelect },
  babakList: {
    where: { deletedAt: null },
    orderBy: { createdAt: "asc" },
  },
};

export const findAthleteByUid = async (uidAtlet) => {
  return prisma.mAtlet.findFirst({
    where: { uidAtlet, deletedAt: null },
    select: {
      ...athleteSelect,
      klubSaatIni: true,
    },
  });
};

export const findCompetitionByUid = async (uidPertandingan) => {
  return prisma.mPertandingan.findFirst({
    where: { uidPertandingan, deletedAt: null },
  });
};

const participantFilter = (uidAtlet) => ({
  OR: [{ uidAtlet }, { uidPartnerAtlet: uidAtlet }],
});

export const findExistingReport = async ({
  uidPertandingan,
  uidAtlet,
  uidPartnerAtlet,
  sektor,
}) => {
  const pairs = [
    { uidAtlet, uidPartnerAtlet: uidPartnerAtlet || null },
  ];

  if (uidPartnerAtlet) {
    pairs.push({
      uidAtlet: uidPartnerAtlet,
      uidPartnerAtlet: uidAtlet,
    });
  }

  return prisma.tHistoriPertandingan.findFirst({
    where: {
      uidPertandingan,
      sektor,
      deletedAt: null,
      OR: pairs,
    },
  });
};

export const createReport = async (data) => {
  return prisma.tHistoriPertandingan.create({
    data,
    include: reportInclude,
  });
};

export const findReportByUid = async (uidHistori) => {
  return prisma.tHistoriPertandingan.findFirst({
    where: { uidHistori, deletedAt: null },
    include: reportInclude,
  });
};

const buildReportWhere = ({
  athleteId,
  uidPertandingan,
  search,
  sektor,
  kelompokUsia,
  level,
}) => {
  const and = [];

  if (athleteId) {
    and.push(participantFilter(athleteId));
  }

  if (uidPertandingan) {
    and.push({ uidPertandingan });
  }

  if (search) {
    and.push({
      OR: [
        {
          pertandingan: {
            is: {
              namaPertandingan: { contains: search, mode: "insensitive" },
            },
          },
        },
        {
          pertandingan: {
            is: {
              lokasiPertandingan: { contains: search, mode: "insensitive" },
            },
          },
        },
        {
          atlet: {
            is: {
              namaLengkap: { contains: search, mode: "insensitive" },
            },
          },
        },
        {
          partnerAtlet: {
            is: {
              namaLengkap: { contains: search, mode: "insensitive" },
            },
          },
        },
        {
          babakList: {
            some: {
              deletedAt: null,
              OR: [
                { namaLawan: { contains: search, mode: "insensitive" } },
                {
                  namaPasanganLawan: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
              ],
            },
          },
        },
      ],
    });
  }

  if (level) {
    and.push({
      pertandingan: { is: { levelPertandingan: level, deletedAt: null } },
    });
  }

  return {
    deletedAt: null,
    ...(sektor ? { sektor } : {}),
    ...(kelompokUsia ? { kelompokUsia } : {}),
    ...(and.length ? { AND: and } : {}),
  };
};

export const getReports = async (query = {}, athleteId = null) => {
  const {
    search,
    uidPertandingan,
    sektor,
    kelompokUsia,
    level,
    page = 1,
    limit = 6,
  } = query;

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 6));
  const where = buildReportWhere({
    athleteId,
    uidPertandingan,
    search,
    sektor,
    kelompokUsia,
    level,
  });

  const [data, totalItems] = await Promise.all([
    prisma.tHistoriPertandingan.findMany({
      where,
      include: reportInclude,
      orderBy: { createdAt: "desc" },
      skip: (safePage - 1) * safeLimit,
      take: safeLimit,
    }),
    prisma.tHistoriPertandingan.count({ where }),
  ]);

  return {
    data,
    meta: {
      totalItems,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(totalItems / safeLimit) || 1,
    },
    summary: { total: totalItems },
  };
};

export const findRoundByUid = async (uidHistori, uidBabak) => {
  return prisma.tBabakPertandingan.findFirst({
    where: {
      uidBabak,
      uidHistori,
      deletedAt: null,
    },
  });
};

export const createRound = async (data) => {
  const { uidHistori, babak, ...rest } = data;

  // Baris soft-delete tetap memegang unique (uidHistori, babak).
  // Saat babak yang pernah dihapus diinput ulang, hidupkan kembali baris itu.
  return prisma.tBabakPertandingan.upsert({
    where: { uidHistori_babak: { uidHistori, babak } },
    create: data,
    update: {
      ...rest,
      deletedAt: null,
      deletedBy: null,
    },
  });
};

export const updateRound = async (uidBabak, data) => {
  return prisma.tBabakPertandingan.update({
    where: { uidBabak },
    data,
  });
};

export const softDeleteRound = async (uidBabak, userUid) => {
  return prisma.tBabakPertandingan.update({
    where: { uidBabak },
    data: {
      deletedAt: new Date(),
      deletedBy: userUid,
      updatedBy: userUid,
    },
  });
};

export const findUsersByIds = async (uids = []) => {
  const uniqueUids = [...new Set(uids.filter(Boolean))];
  if (!uniqueUids.length) return [];

  return prisma.mUser.findMany({
    where: { uidUser: { in: uniqueUids } },
    select: {
      uidUser: true,
      email: true,
      role: true,
      atlet: { select: athleteSelect },
      pelatih: {
        select: {
          uidPelatih: true,
          namaLengkap: true,
          foto: true,
        },
      },
      official: {
        select: {
          uidOfficial: true,
          namaLengkap: true,
          foto: true,
        },
      },
    },
  });
};

export const toDatabaseDate = dateOnlyToDatabaseDate;
