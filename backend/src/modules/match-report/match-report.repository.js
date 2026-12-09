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
  turnamen: true,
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

export const findCompetitionByUid = async (uidTurnamen) => {
  return prisma.mTurnamen.findFirst({
    where: { uidTurnamen, deletedAt: null },
  });
};

const participantFilter = (uidAtlet) => ({
  OR: [{ uidAtlet }, { uidPartnerAtlet: uidAtlet }],
});

export const findExistingReport = async ({
  uidTurnamen,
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
      uidTurnamen,
      sektor,
      deletedAt: null,
      OR: pairs,
    },
  });
};

export const createReport = async (data, client = prisma) => {
  return client.tHistoriPertandingan.create({
    data,
    include: reportInclude,
  });
};

export const withTransaction = (fn) => prisma.$transaction(fn);

export const findAthletesByNames = async (names = []) => {
  const unique = [...new Set(names.filter(Boolean))];
  if (!unique.length) return [];

  return prisma.mAtlet.findMany({
    where: {
      deletedAt: null,
      namaLengkap: { in: unique },
    },
    select: {
      uidAtlet: true,
      namaLengkap: true,
      jenisKelamin: true,
      statusAtlet: true,
    },
  });
};

export const findReportsByTurnamen = async (uidTurnamen) => {
  return prisma.tHistoriPertandingan.findMany({
    where: { uidTurnamen, deletedAt: null },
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
  uidTurnamen,
  search,
  sektor,
  kelompokUsia,
  level,
}) => {
  const and = [];

  if (athleteId) {
    and.push(participantFilter(athleteId));
  }

  if (uidTurnamen) {
    and.push({ uidTurnamen });
  }

  if (search) {
    and.push({
      OR: [
        {
          turnamen: {
            is: {
              namaTurnamen: { contains: search },
            },
          },
        },
        {
          turnamen: {
            is: {
              lokasiTurnamen: { contains: search },
            },
          },
        },
        {
          atlet: {
            is: {
              namaLengkap: { contains: search },
            },
          },
        },
        {
          partnerAtlet: {
            is: {
              namaLengkap: { contains: search },
            },
          },
        },
        {
          babakList: {
            some: {
              deletedAt: null,
              OR: [
                { namaLawan: { contains: search } },
                {
                  namaPasanganLawan: {
                    contains: search,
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
      turnamen: { is: { levelTurnamen: level, deletedAt: null } },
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
    uidTurnamen,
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
    uidTurnamen,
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

export const createRound = async (data, client = prisma) => {
  const { uidHistori, babak, ...rest } = data;

  // Baris soft-delete tetap memegang unique (uidHistori, babak).
  // Saat babak yang pernah dihapus diinput ulang, hidupkan kembali baris itu.
  return client.tBabakPertandingan.upsert({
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
