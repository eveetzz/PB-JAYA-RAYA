import express from "express";
import { protect } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validation.middleware.js";
import {
  fetchEventReportController,
  fetchEventReportsController,
  fetchPetugasOptionsController,
  saveEventReportController,
} from "./event-report.controller.js";
import {
  eventReportListSchema,
  saveReportSchema,
} from "./event-report.validation.js";

const router = express.Router();

router.get(
  "/",
  protect("event-report:read"),
  validate(eventReportListSchema, "query"),
  fetchEventReportsController,
);

router.get(
  "/:uidTurnamen/petugas-options",
  protect("event-report:manage"),
  fetchPetugasOptionsController,
);

router.put(
  "/:uidTurnamen",
  protect("event-report:manage"),
  validate(saveReportSchema),
  saveEventReportController,
);

router.get(
  "/:uidTurnamen",
  protect("event-report:read"),
  fetchEventReportController,
);

export default router;
