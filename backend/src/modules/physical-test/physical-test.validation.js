import Joi from "joi";
import {
  MODE_HITUNG,
  OPERATOR_AMBANG,
} from "./physical-test.constants.js";

const genderValues = ["L", "P"];
const dateMessage = {
  "date.base": "Tanggal harus berformat YYYY-MM-DD",
};

const parameterSchemaField = Joi.object({
  key: Joi.string().trim().max(50).required(),
  label: Joi.string().trim().max(100).required(),
  tipe: Joi.string()
    .valid("number", "integer", "select", "text")
    .default("number"),
  satuan: Joi.string().trim().max(30).allow("", null).default(""),
  wajib: Joi.boolean().default(true),
  min: Joi.number().allow(null),
  max: Joi.number().allow(null),
  step: Joi.number().allow(null),
  opsi: Joi.array()
    .items(
      Joi.object({
        value: Joi.string().required(),
        label: Joi.string().required(),
      }),
    )
    .allow(null),
  tampilJika: Joi.object({
    field: Joi.string().required(),
    value: Joi.any().required(),
  }).allow(null),
}).unknown(true);

const ambangItem = Joi.object({
  kategori: Joi.string().trim().max(50).required(),
  operator: Joi.string()
    .valid(...OPERATOR_AMBANG)
    .required(),
  nilai: Joi.number().allow(null),
  skor: Joi.number().allow(null),
});

const validateAmbang = (value, helpers) => {
  if (!Array.isArray(value) || value.length < 2) {
    return helpers.error("array.min");
  }
  if (!value.some((item) => item.operator === "ELSE")) {
    return helpers.error("any.invalid");
  }
  if (value[value.length - 1].operator !== "ELSE") {
    return helpers.error("any.invalid");
  }
  return value;
};

const validateUsia = (value, helpers) => {
  if (value.usiaMin > value.usiaMax) {
    return helpers.error("any.invalid");
  }
  return value;
};

const testPayload = Joi.object({
  kode: Joi.string().trim().uppercase().max(50).required(),
  nama: Joi.string().trim().max(100).required(),
  deskripsi: Joi.string().max(2000).allow("", null).default(""),
  satuan: Joi.string().trim().max(50).required(),
  arah: Joi.string().valid("NAIK", "TURUN").required(),
  butuhSubTes: Joi.boolean().default(false),
  mode: Joi.string()
    .valid(...MODE_HITUNG)
    .allow(null, "")
    .default(null),
  parameterSchema: Joi.array()
    .items(parameterSchemaField)
    .allow(null)
    .default(null),
  konfigurasi: Joi.object().unknown(true).allow(null).default(null),
  urutan: Joi.number().integer().min(0).default(0),
  aktif: Joi.boolean().default(true),
});

export const testListSchema = Joi.object({
  includeInactive: Joi.boolean().default(false),
});

export const createTestSchema = testPayload;

export const updateTestSchema = testPayload
  .fork(["kode", "nama", "satuan", "arah"], (schema) => schema.optional())
  .min(1)
  .prefs({ noDefaults: true })
  .messages({ "object.min": "Minimal ada satu data yang diubah" });

export const subTestPayload = Joi.object({
  uidJenisTes: Joi.string().uuid().required(),
  kode: Joi.string().trim().uppercase().max(50).required(),
  nama: Joi.string().trim().max(100).required(),
  mode: Joi.string()
    .valid(...MODE_HITUNG)
    .required(),
  parameterSchema: Joi.array().items(parameterSchemaField).min(1).required(),
  konfigurasi: Joi.object().unknown(true).allow(null).default(null),
  urutan: Joi.number().integer().min(0).default(0),
  aktif: Joi.boolean().default(true),
});

export const createSubTestSchema = subTestPayload;

export const updateSubTestSchema = subTestPayload
  .fork(
    ["uidJenisTes", "kode", "nama", "mode", "parameterSchema"],
    (schema) => schema.optional(),
  )
  .min(1)
  .prefs({ noDefaults: true })
  .messages({ "object.min": "Minimal ada satu data yang diubah" });

export const standardPayload = Joi.object({
  uidJenisTes: Joi.string().uuid().required(),
  uidSubTes: Joi.string().uuid().allow(null, "").default(null),
  jenisKelamin: Joi.string().valid(...genderValues).required(),
  usiaMin: Joi.number().integer().min(0).max(100).required(),
  usiaMax: Joi.number().integer().min(0).max(100).required(),
  ambang: Joi.array()
    .items(ambangItem)
    .min(2)
    .required()
    .custom(validateAmbang, "ambang"),
  versi: Joi.string().trim().max(20).required(),
  berlakuMulai: Joi.date().iso().required().messages(dateMessage),
  berlakuSampai: Joi.date().iso().allow(null).default(null).messages(dateMessage),
  aktif: Joi.boolean().default(true),
  catatan: Joi.string().max(2000).allow("", null).default(""),
})
  .custom(validateUsia, "rentang usia")
  .messages({
    "array.min": "Ambang minimal berisi 2 tingkat",
    "any.invalid": "Ambang harus diakhiri tingkat ELSE dan rentang usia valid",
  });

export const createStandardSchema = standardPayload;

export const updateStandardSchema = standardPayload
  .fork(
    [
      "uidJenisTes",
      "jenisKelamin",
      "usiaMin",
      "usiaMax",
      "ambang",
      "versi",
      "berlakuMulai",
    ],
    (schema) => schema.optional(),
  )
  .min(1)
  .prefs({ noDefaults: true })
  .messages({ "object.min": "Minimal ada satu data yang diubah" });

export const validateStandardSchema = standardPayload.keys({
  uidStandarTes: Joi.string().uuid().allow(null, "").default(null),
});

export const standardListSchema = Joi.object({
  uidJenisTes: Joi.string().uuid(),
  uidSubTes: Joi.string().uuid().allow(""),
  jenisKelamin: Joi.string().valid(...genderValues),
  usia: Joi.number().integer().min(0).max(100),
  aktif: Joi.boolean(),
  search: Joi.string().trim().allow(""),
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100),
});

const periodPayload = Joi.object({
  periode: Joi.number().integer().min(1).max(3).required().messages({
    "number.min": "Periode harus 1 sampai 3",
    "number.max": "Periode harus 1 sampai 3",
  }),
  jenisKelamin: Joi.string().valid(...genderValues).required(),
  tanggalPelaksanaan: Joi.date().iso().required().messages(dateMessage),
});

export const createPeriodSchema = periodPayload;

export const updatePeriodSchema = periodPayload
  .fork(["periode", "jenisKelamin", "tanggalPelaksanaan"], (schema) =>
    schema.optional(),
  )
  .min(1)
  .messages({ "object.min": "Minimal ada satu data yang diubah" });

export const periodListSchema = Joi.object({
  tahun: Joi.number().integer().min(1900).max(2200),
  jenisKelamin: Joi.string().valid(...genderValues),
  search: Joi.string().trim().allow(""),
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100),
});

export const athleteOptionsSchema = Joi.object({
  search: Joi.string().trim().allow(""),
  uidJenisTes: Joi.string().uuid().allow(""),
  uidSubTes: Joi.string().uuid().allow(""),
});

const tinggiBadanField = Joi.number()
  .min(0)
  .max(250)
  .empty("")
  .allow(null)
  .default(null);

const beratBadanField = Joi.number()
  .min(0)
  .max(300)
  .empty("")
  .allow(null)
  .default(null);

export const anthropometryPayload = Joi.object({
  uidAtlet: Joi.string().uuid().required(),
  tinggiBadan: tinggiBadanField,
  beratBadan: beratBadanField,
}).custom((value, helpers) => {
  if (value.tinggiBadan === null && value.beratBadan === null) {
    return helpers.error("any.invalid");
  }
  return value;
}).messages({
  "any.invalid": "Minimal tinggi badan atau berat badan harus diisi",
});

export const previewSchema = Joi.object({
  uidAtlet: Joi.string().uuid().required(),
  uidJenisTes: Joi.string().uuid().required(),
  uidSubTes: Joi.string().uuid().allow(null, "").default(null),
  parameter: Joi.object().unknown(true).required(),
  tinggiBadan: tinggiBadanField.optional(),
  beratBadan: beratBadanField.optional(),
});

export const resultListSchema = Joi.object({
  uidJenisTes: Joi.string().uuid().allow(""),
  uidSubTes: Joi.string().uuid().allow(""),
  uidAtlet: Joi.string().uuid().allow(""),
  search: Joi.string().trim().allow(""),
});

export const athleteResultQuerySchema = Joi.object({
  tahun: Joi.number().integer().min(1900).max(2200),
});
