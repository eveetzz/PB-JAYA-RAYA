import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import {
  findByEmailUser,
  findByUidUser,
  findJenisPelatih,
  updatePassword,
} from "./auth.repository.js";
import { JWT_SECRET, JWT_EXPIRES_IN } from "../../config/env.js";
import { appError } from "../../utils/errorHandler.js";

export const login = async (data) => {
  const user = await findByEmailUser(data.email);

  if (!user) {
    throw appError("Email atau Password salah", 401);
  }

  if (user.statusAkun === "Nonaktif" || user.deletedAt) {
    throw appError("Akun telah dinonaktifkan", 403);
  }

  const validatePassword = await bcrypt.compare(data.password, user.password);

  if (!validatePassword) {
    throw appError("Email atau Password salah", 401);
  }

  let permissions = {};

  if (user.role === "Pelatih" && user.uidPelatih) {
    const checkJenisPelatih = await findJenisPelatih(user);
    permissions = {
      jenis: checkJenisPelatih.map((item) => item.jenisPelatih),
    };
  }

  const token = generateToken(user, permissions);

  return {
    token,
    user: {
      uidUser: user.uidUser,
      email: user.email,
      role: user.role,
      statusAkun: user.statusAkun,
      mustChangePassword: user.mustChangePassword,
      uidAtlet: user.uidAtlet,
      uidPelatih: user.uidPelatih,
      uidOfficial: user.uidOfficial,
      atlet: user.atlet,
      pelatih: user.pelatih,
      official: user.official,
    },
  };
};

// Ganti password mandiri. uidUser diambil dari sesi (req.user), bukan body,
// agar pengguna hanya bisa mengubah password miliknya sendiri.
export const changePassword = async (uidUser, data) => {
  const user = await findByUidUser(uidUser);

  if (!user) {
    throw appError("Sesi tidak valid", 401);
  }

  if (user.deletedAt || user.statusAkun === "Nonaktif") {
    throw appError("Akun telah dinonaktifkan", 401);
  }

  const isCurrentValid = await bcrypt.compare(
    data.currentPassword,
    user.password,
  );

  if (!isCurrentValid) {
    throw appError("Password lama salah", 401);
  }

  const isSamePassword = await bcrypt.compare(data.newPassword, user.password);

  if (isSamePassword) {
    throw appError("Password baru tidak boleh sama dengan password lama", 400);
  }

  const hashedPassword = await bcrypt.hash(data.newPassword, 12);

  const updated = await updatePassword(uidUser, hashedPassword);

  return updated;
};

const generateToken = (user, permissions) => {
  return jwt.sign(
    {
      uidUser: user.uidUser,
      email: user.email,
      role: user.role,
      uidAtlet: user.uidAtlet,
      uidPelatih: user.uidPelatih,
      uidOfficial: user.uidOfficial,
      permissions: permissions,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN },
  );
};
