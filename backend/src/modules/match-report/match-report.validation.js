import Joi from "joi";
import {
  ROUND_VALUES,
  SECTOR_VALUES,
} from "./match-report.constants.js";

const score = Joi.number().integer().min(0).max(30);

export const createReportSchema = Joi.object({
  uidPertandingan: Joi.string().required().messages({
    "string.empty": "Pertandingan wajib dipilih",
    "any.required": "Pertandingan wajib dipilih",
  }),
  sektor: Joi.string()
    .valid(...SECTOR_VALUES)
    .required()
    .messages({
      "any.only": "Sektor pertandingan tidak valid",
      "any.required": "Sektor wajib dipilih",
    }),
  uidPartnerAtlet: Joi.string().allow(null, "").default(null),
});

export const reportListSchema = Joi.object({
  search: Joi.string().trim().allow(""),
  uidPertandingan: Joi.string(),
  sektor: Joi.string().valid(...SECTOR_VALUES),
  kelompokUsia: Joi.string().valid("U13", "U15", "U17", "U19", "Dewasa"),
  level: Joi.string().valid("Nasional", "Internasional"),
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100),
});

export const createRoundSchema = Joi.object({
  babak: Joi.string()
    .valid(...ROUND_VALUES)
    .required()
    .messages({
      "any.only": "Babak pertandingan tidak valid",
      "any.required": "Babak wajib dipilih",
    }),
  tanggalBabak: Joi.date().iso().allow(null, "").default(null),
  namaLawan: Joi.string().trim().max(100).required().messages({
    "string.empty": "Nama lawan wajib diisi",
    "string.max": "Nama lawan maksimal 100 karakter",
    "any.required": "Nama lawan wajib diisi",
  }),
  namaPasanganLawan: Joi.string().trim().max(100).allow("", null).default(null),
  asalKlubLawan: Joi.string().trim().max(100).allow("", null).default(null),
  walkover: Joi.boolean().default(false),
  skorSet1Kita: score.allow(null).default(null),
  skorSet1Lawan: score.allow(null).default(null),
  skorSet2Kita: score.allow(null).default(null),
  skorSet2Lawan: score.allow(null).default(null),
  skorSet3Kita: score.allow(null).default(null),
  skorSet3Lawan: score.allow(null).default(null),
  catatan: Joi.string().max(2000).allow("", null).default(""),
});

export const updateRoundSchema = Joi.object({
  tanggalBabak: Joi.date().iso().allow(null, ""),
  namaLawan: Joi.string().trim().max(100),
  namaPasanganLawan: Joi.string().trim().max(100).allow("", null),
  asalKlubLawan: Joi.string().trim().max(100).allow("", null),
  walkover: Joi.boolean(),
  skorSet1Kita: score.allow(null),
  skorSet1Lawan: score.allow(null),
  skorSet2Kita: score.allow(null),
  skorSet2Lawan: score.allow(null),
  skorSet3Kita: score.allow(null),
  skorSet3Lawan: score.allow(null),
  catatan: Joi.string().max(2000).allow("", null),
})
  .min(1)
  .messages({
    "object.min": "Minimal harus ada 1 data yang dikirim untuk diupdate",
  });
