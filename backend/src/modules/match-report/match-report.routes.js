import express from "express";
import multer from "multer";
import { protect } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validation.middleware.js";
import {
  addReportController,
  addReportRoundController,
  deleteReportRoundController,
  downloadMatchReportTemplateController,
  editReportRoundController,
  fetchAthleteReportDetailController,
  fetchAthleteReportsController,
  fetchReportDetailController,
  fetchReportsController,
  importMatchReportController,
} from "./match-report.controller.js";
import {
  createReportSchema,
  createRoundSchema,
  reportListSchema,
  updateRoundSchema,
} from "./match-report.validation.js";

const router = express.Router();

// Upload Excel hanya di memori (tidak perlu disimpan ke disk)
const excelUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
    ];
    if (allowed.includes(file.mimetype)) return cb(null, true);
    return cb(new Error("File harus berupa .xlsx atau .xls"));
  },
});

router.get(
  "/",
  protect("match-report:read"),
  validate(reportListSchema, "query"),
  fetchReportsController,
);

router.get(
  "/import-template",
  protect("match-report:manage"),
  downloadMatchReportTemplateController,
);

router.post(
  "/import-excel",
  protect("match-report:manage"),
  excelUpload.single("file"),
  importMatchReportController,
);

router.get(
  "/athlete/:uidAtlet",
  protect("match-report:read"),
  validate(reportListSchema, "query"),
  fetchAthleteReportsController,
);

router.post(
  "/athlete/:uidAtlet",
  protect("match-report:manage"),
  validate(createReportSchema),
  addReportController,
);

router.get(
  "/athlete/:uidAtlet/:uidHistori",
  protect("match-report:read"),
  fetchAthleteReportDetailController,
);

router.get(
  "/:uidHistori",
  protect("match-report:read"),
  fetchReportDetailController,
);

router.post(
  "/:uidHistori/round",
  protect("match-report:manage"),
  validate(createRoundSchema),
  addReportRoundController,
);

router.put(
  "/:uidHistori/round/:uidBabak",
  protect("match-report:manage"),
  validate(updateRoundSchema),
  editReportRoundController,
);

router.delete(
  "/:uidHistori/round/:uidBabak",
  protect("match-report:manage"),
  deleteReportRoundController,
);

export default router;
