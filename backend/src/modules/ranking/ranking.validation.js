import Joi from "joi";
import {
  KATEGORI_RANKING,
  KELOMPOK_USIA_RANKING,
  SEKTOR_RANKING,
  isSektorGanda,
} from "./ranking.constants.js";

const uidPasanganField = Joi.string()
  .uuid()
  .empty("")
  .allow(null)
  .default(null);

const cekPasangan = (value, helpers) => {
  const { sektor, uidAtlet, uidPasangan } = value;

  if (uidPasangan && uidAtlet && uidPasangan === uidAtlet) {
    return helpers.message("Pasangan tidak boleh sama dengan atlet utama");
  }

  if (sektor && isSektorGanda(sektor) && !uidPasangan) {
    return helpers.message("Pasangan wajib diisi untuk sektor ganda");
  }

  if (
    sektor &&
    !isSektorGanda(sektor) &&
    uidPasangan !== undefined &&
    uidPasangan !== null
  ) {
    return helpers.message("Pasangan hanya dipakai untuk sektor ganda");
  }

  return value;
};

const payload = (required) => {
  const field = (schema) => (required ? schema.required() : schema.optional());

  return Joi.object({
    kategori: field(Joi.string().valid(...KATEGORI_RANKING)),
    kelompokUsia: field(Joi.string().valid(...KELOMPOK_USIA_RANKING)),
    sektor: field(Joi.string().valid(...SEKTOR_RANKING)),
    uidAtlet: field(Joi.string().uuid()),
    uidPasangan: uidPasanganField,
    tanggalUpdate: field(Joi.date().iso()),
    rank: field(Joi.number().integer().min(1).max(100000)),
    skorTotal: field(Joi.number().min(0).max(1000000)),
  })
    .custom(cekPasangan, "pasangan")
    .messages({
      "date.base": "Tanggal update harus berformat YYYY-MM-DD",
      "date.format": "Tanggal update harus berformat YYYY-MM-DD",
    });
};

export const createRankingSchema = payload(true);

// Saat edit, aturan pasangan hanya diperiksa bila field terkait dikirim.
// Pemeriksaan menyeluruh terhadap data gabungan dilakukan di service.
export const updateRankingSchema = Joi.object({
  kategori: Joi.string().valid(...KATEGORI_RANKING),
  kelompokUsia: Joi.string().valid(...KELOMPOK_USIA_RANKING),
  sektor: Joi.string().valid(...SEKTOR_RANKING),
  uidAtlet: Joi.string().uuid(),
  uidPasangan: uidPasanganField,
  tanggalUpdate: Joi.date().iso(),
  rank: Joi.number().integer().min(1).max(100000),
  skorTotal: Joi.number().min(0).max(1000000),
})
  .min(1)
  .prefs({ noDefaults: true })
  .custom((value, helpers) => {
    if (
      value.uidAtlet &&
      value.uidPasangan &&
      value.uidAtlet === value.uidPasangan
    ) {
      return helpers.message("Pasangan tidak boleh sama dengan atlet utama");
    }
    return value;
  }, "pasangan")
  .messages({
    "object.min": "Minimal ada satu data yang diubah",
    "date.base": "Tanggal update harus berformat YYYY-MM-DD",
    "date.format": "Tanggal update harus berformat YYYY-MM-DD",
  });

export const rankingListQuerySchema = Joi.object({
  kategori: Joi.string().valid(...KATEGORI_RANKING).allow(""),
  sektor: Joi.string().valid(...SEKTOR_RANKING).allow(""),
  kelompokUsia: Joi.string().valid(...KELOMPOK_USIA_RANKING).allow(""),
  search: Joi.string().trim().allow(""),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

export const athleteRankingQuerySchema = Joi.object({
  kategori: Joi.string().valid(...KATEGORI_RANKING).allow(""),
  sektor: Joi.string().valid(...SEKTOR_RANKING).allow(""),
  kelompokUsia: Joi.string().valid(...KELOMPOK_USIA_RANKING).allow(""),
  search: Joi.string().trim().allow(""),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

export const athleteOptionsQuerySchema = Joi.object({
  search: Joi.string().trim().allow(""),
});
