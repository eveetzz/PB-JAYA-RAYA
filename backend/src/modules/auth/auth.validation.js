import Joi from "joi";

// Ganti password mandiri (self-service).
// Konfirmasi wajib sama dengan password baru agar tidak salah ketik.
export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required().messages({
    "string.empty": "Password lama wajib diisi",
    "any.required": "Password lama wajib diisi",
  }),
  newPassword: Joi.string().min(8).required().messages({
    "string.min": "Password baru minimal 8 karakter",
    "string.empty": "Password baru wajib diisi",
    "any.required": "Password baru wajib diisi",
  }),
  confirmPassword: Joi.string()
    .valid(Joi.ref("newPassword"))
    .required()
    .messages({
      "any.only": "Konfirmasi password tidak cocok",
      "string.empty": "Konfirmasi password wajib diisi",
      "any.required": "Konfirmasi password wajib diisi",
    }),
});
