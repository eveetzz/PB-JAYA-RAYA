import express from "express";
import { exportDataController } from "./export.controller.js";
import { protect } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validation.middleware.js";
import { exportQuerySchema } from "./export.validation.js";

const router = express.Router();

// GET /export?type=atlet|pelatih|official
router.get(
  "/",
  protect("data:export"),
  validate(exportQuerySchema, "query"),
  exportDataController,
);

export default router;
