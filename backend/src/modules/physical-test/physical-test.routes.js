import express from "express";
import { protect } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validation.middleware.js";
import { appError } from "../../utils/errorHandler.js";
import {
  addPeriodController,
  addStandardController,
  addSubTestController,
  addTestController,
  deletePeriodController,
  deleteResultController,
  deleteStandardController,
  deleteSubTestController,
  deleteTestController,
  editPeriodController,
  editStandardController,
  editSubTestController,
  editTestController,
  fetchAthleteAnthropometryController,
  fetchAthleteResultsController,
  fetchPeriodAnthropometryController,
  fetchPeriodAthletesController,
  fetchPeriodController,
  fetchPeriodResultsController,
  fetchPeriodsController,
  fetchStandardsController,
  fetchTestsController,
  previewResultController,
  saveAnthropometryController,
  saveResultController,
  validateStandardController,
} from "./physical-test.controller.js";
import {
  anthropometryPayload,
  athleteOptionsSchema,
  athleteResultQuerySchema,
  createPeriodSchema,
  createStandardSchema,
  createSubTestSchema,
  createTestSchema,
  periodListSchema,
  previewSchema,
  resultListSchema,
  standardListSchema,
  testListSchema,
  updatePeriodSchema,
  updateStandardSchema,
  updateSubTestSchema,
  updateTestSchema,
  validateStandardSchema,
} from "./physical-test.validation.js";

const router = express.Router();

// --- Jenis tes & sub tes ---
router.get(
  "/tests",
  protect("physical-test:read"),
  validate(testListSchema, "query"),
  fetchTestsController,
);

router.post(
  "/tests",
  protect("physical-test:standard:manage"),
  validate(createTestSchema),
  addTestController,
);

router.patch(
  "/tests/:uidJenisTes",
  protect("physical-test:standard:manage"),
  validate(updateTestSchema),
  editTestController,
);

router.delete(
  "/tests/:uidJenisTes",
  protect("physical-test:standard:manage"),
  deleteTestController,
);

router.post(
  "/tests/sub-tests",
  protect("physical-test:standard:manage"),
  validate(createSubTestSchema),
  addSubTestController,
);

router.patch(
  "/sub-tests/:uidSubTes",
  protect("physical-test:standard:manage"),
  validate(updateSubTestSchema),
  editSubTestController,
);

router.delete(
  "/sub-tests/:uidSubTes",
  protect("physical-test:standard:manage"),
  deleteSubTestController,
);

// --- Standar penilaian ---
router.get(
  "/standards",
  protect("physical-test:read"),
  validate(standardListSchema, "query"),
  fetchStandardsController,
);

router.post(
  "/standards/validate",
  protect("physical-test:standard:manage"),
  validate(validateStandardSchema),
  validateStandardController,
);

router.post(
  "/standards",
  protect("physical-test:standard:manage"),
  validate(createStandardSchema),
  addStandardController,
);

router.patch(
  "/standards/:uidStandarTes",
  protect("physical-test:standard:manage"),
  validate(updateStandardSchema),
  editStandardController,
);

router.delete(
  "/standards/:uidStandarTes",
  protect("physical-test:standard:manage"),
  deleteStandardController,
);

// --- Periode tes ---
router.get(
  "/periods",
  protect("physical-test:read"),
  validate(periodListSchema, "query"),
  fetchPeriodsController,
);

router.get(
  "/periods/:uidPeriodeTes",
  protect("physical-test:read"),
  fetchPeriodController,
);

router.post(
  "/periods",
  protect("physical-test:period:manage"),
  validate(createPeriodSchema),
  addPeriodController,
);

router.patch(
  "/periods/:uidPeriodeTes",
  protect("physical-test:period:manage"),
  validate(updatePeriodSchema),
  editPeriodController,
);

router.delete(
  "/periods/:uidPeriodeTes",
  protect("physical-test:period:manage"),
  deletePeriodController,
);

// --- Peserta & hasil tes ---
router.get(
  "/periods/:uidPeriodeTes/athletes",
  protect("physical-test:input"),
  validate(athleteOptionsSchema, "query"),
  fetchPeriodAthletesController,
);

router.get(
  "/periods/:uidPeriodeTes/anthropometry",
  protect("physical-test:read"),
  fetchPeriodAnthropometryController,
);

router.post(
  "/periods/:uidPeriodeTes/anthropometry",
  protect("physical-test:input"),
  validate(anthropometryPayload),
  saveAnthropometryController,
);

router.get(
  "/periods/:uidPeriodeTes/results",
  protect("physical-test:read"),
  validate(resultListSchema, "query"),
  (req, res, next) => {
    if (req.user.role === "Atlet") {
      if (!req.user.uidAtlet) {
        return next(appError("Hak akses tidak tersedia untuk role ini", 403));
      }
      req.query.uidAtlet = req.user.uidAtlet;
    }
    return next();
  },
  fetchPeriodResultsController,
);

router.post(
  "/periods/:uidPeriodeTes/results/preview",
  protect("physical-test:input"),
  validate(previewSchema),
  previewResultController,
);

router.post(
  "/periods/:uidPeriodeTes/results",
  protect("physical-test:input"),
  validate(previewSchema),
  saveResultController,
);

router.delete(
  "/results/:uidHasilTes",
  protect("physical-test:input"),
  deleteResultController,
);

// --- Riwayat atlet (dipakai tab Hasil Tes Fisik) ---
router.get(
  "/athletes/:uidAtlet/results",
  protect("physical-test:read"),
  validate(athleteResultQuerySchema, "query"),
  (req, res, next) => {
    if (req.user.role === "Atlet" && req.user.uidAtlet !== req.params.uidAtlet) {
      return next(appError("Hak akses tidak tersedia untuk role ini", 403));
    }
    return next();
  },
  fetchAthleteResultsController,
);

router.get(
  "/athletes/:uidAtlet/anthropometry",
  protect("physical-test:read"),
  validate(athleteResultQuerySchema, "query"),
  (req, res, next) => {
    if (req.user.role === "Atlet" && req.user.uidAtlet !== req.params.uidAtlet) {
      return next(appError("Hak akses tidak tersedia untuk role ini", 403));
    }
    return next();
  },
  fetchAthleteAnthropometryController,
);

export default router;
