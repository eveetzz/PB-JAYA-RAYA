import { prisma } from "../../config/db.js";

export const findByEmailUser = async (email) => {
  // Tanpa filter deletedAt agar akun Nonaktif (soft delete) dapat dikenali
  // dan login menolak dengan pesan "Akun telah dinonaktifkan".
  return await prisma.mUser.findFirst({
    where: {
      email: email,
    },
    include: {
      atlet: true,
      pelatih: true,
      official: true,
    },
  });
};

export const findByUidUser = async (uidUser) => {
  return await prisma.mUser.findUnique({
    where: {
      uidUser: uidUser,
    },
    include: {
      atlet: true,
      pelatih: true,
      official: true,
    },
  });
};

// Ganti password milik sendiri. updatedBy diisi uidUser yang sama
// karena tidak ada aktor lain dalam alur self-service ini.
export const updatePassword = async (uidUser, hashedPassword) => {
  return await prisma.mUser.update({
    where: { uidUser },
    data: {
      password: hashedPassword,
      mustChangePassword: false,
      passwordChangedAt: new Date(),
      updatedBy: uidUser,
    },
    select: {
      uidUser: true,
      email: true,
      role: true,
      mustChangePassword: true,
      passwordChangedAt: true,
    },
  });
};

export const findJenisPelatih = async (user) => {
  if (!user.uidPelatih) return [];
  return await prisma.rPelatihJenis.findMany({
    where: {
      uidPelatih: user.uidPelatih,
      deletedAt: null,
    },
    select: {
      jenisPelatih: true,
    },
  });
};
