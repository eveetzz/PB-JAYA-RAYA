import { ATHLETE_EXCEL_COLUMNS } from "../athlete/athlete.importer.js";
import { COACH_EXCEL_COLUMNS } from "../coach/coach.importer.js";
import { OFFICIAL_EXCEL_COLUMNS } from "../official/official.importer.js";

// Tipe master yang dapat diekspor. Nilai ini juga dipakai sebagai query
// parameter `?type=` pada endpoint /export.
export const EXPORT_TYPES = {
  ATLET: "atlet",
  PELATIH: "pelatih",
  OFFICIAL: "official",
};

// Definisi tiap master. Kolom diambil dari template import masing-masing
// modul supaya export dan import memakai satu sumber kebenaran.
export const EXPORT_DEFINITIONS = {
  [EXPORT_TYPES.ATLET]: {
    columns: ATHLETE_EXCEL_COLUMNS,
    sheetName: "Data Atlet",
    fileBaseName: "data-atlet",
  },
  [EXPORT_TYPES.PELATIH]: {
    columns: COACH_EXCEL_COLUMNS,
    sheetName: "Data Pelatih",
    fileBaseName: "data-pelatih",
  },
  [EXPORT_TYPES.OFFICIAL]: {
    columns: OFFICIAL_EXCEL_COLUMNS,
    sheetName: "Data Official",
    fileBaseName: "data-official",
  },
};

export const getExportDefinition = (type) => EXPORT_DEFINITIONS[type] || null;
