import Joi from "joi";
import { EXPORT_TYPES } from "./export.constants.js";

export const exportQuerySchema = Joi.object({
  type: Joi.string()
    .valid(...Object.values(EXPORT_TYPES))
    .required()
    .messages({
      "any.required": "Parameter type wajib diisi",
      "any.only": "Parameter type harus salah satu dari: atlet, pelatih, official",
    }),
});
