import express from "express";
import { fetchPelatihOfficialController } from "./pelatih-official.controller.js";
import { protect } from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.get(
  "/",
  protect("pelatih-official:read"),
  fetchPelatihOfficialController,
);

export default router;