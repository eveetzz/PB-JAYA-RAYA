import { findAllForExport as findAllAthletes } from "../athlete/athlete.repository.js";
import { findAllForExport as findAllCoaches } from "../coach/coach.repository.js";
import { findAllForExport as findAllOfficials } from "../official/official.repository.js";
import { EXPORT_TYPES } from "./export.constants.js";

// Ambil seluruh baris master sesuai tipe export. Tidak memakai pagination,
// pencarian, maupun filter status.
export const findRowsForExport = async (type) => {
  switch (type) {
    case EXPORT_TYPES.ATLET:
      return findAllAthletes();
    case EXPORT_TYPES.PELATIH:
      return findAllCoaches();
    case EXPORT_TYPES.OFFICIAL:
      return findAllOfficials();
    default:
      return [];
  }
};
