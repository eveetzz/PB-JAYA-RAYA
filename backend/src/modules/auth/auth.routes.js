import express from "express";
import {
  changePasswordController,
  checkAuthController,
  loginController,
  logoutController,
} from "./auth.controller.js";
import { changePasswordSchema } from "./auth.validation.js";
import { protect } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validation.middleware.js";

const router = express.Router();

router.post("/login", loginController);

// protected routes
router.get("/me", protect(), checkAuthController);
router.post("/logout", protect(), logoutController);

// Ganti password mandiri. Tidak memakai permission khusus karena
// semua role yang login boleh mengganti password miliknya sendiri.
router.post(
  "/change-password",
  protect(),
  validate(changePasswordSchema),
  changePasswordController,
);

export default router;
