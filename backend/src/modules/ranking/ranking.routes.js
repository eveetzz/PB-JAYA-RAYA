import express from "express";
import { protect } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validation.middleware.js";
import { appError } from "../../utils/errorHandler.js";
import {
  addRankingController,
  deleteRankingController,
  editRankingController,
  fetchAthleteOptionsController,
  fetchAthleteRankingController,
  fetchRankingController,
  fetchRankingsController,
} from "./ranking.controller.js";
import {
  athleteOptionsQuerySchema,
  athleteRankingQuerySchema,
  createRankingSchema,
  rankingListQuerySchema,
  updateRankingSchema,
} from "./ranking.validation.js";

const router = express.Router();

router.get(
  "/",
  protect("ranking:read"),
  validate(rankingListQuerySchema, "query"),
  fetchRankingsController,
);

router.get(
  "/atlet-options",
  protect("ranking:input"),
  validate(athleteOptionsQuerySchema, "query"),
  fetchAthleteOptionsController,
);

router.get(
  "/atlet/:uidAtlet",
  protect("ranking:read"),
  validate(athleteRankingQuerySchema, "query"),
  (req, res, next) => {
    if (req.user.role === "Atlet" && req.user.uidAtlet !== req.params.uidAtlet) {
      return next(appError("Hak akses tidak tersedia untuk role ini", 403));
    }
    return next();
  },
  fetchAthleteRankingController,
);

router.get("/:uidRanking", protect("ranking:read"), fetchRankingController);

router.post(
  "/",
  protect("ranking:input"),
  validate(createRankingSchema),
  addRankingController,
);

router.patch(
  "/:uidRanking",
  protect("admin:ranking:manage"),
  validate(updateRankingSchema),
  editRankingController,
);

router.delete(
  "/:uidRanking",
  protect("admin:ranking:manage"),
  deleteRankingController,
);

export default router;
