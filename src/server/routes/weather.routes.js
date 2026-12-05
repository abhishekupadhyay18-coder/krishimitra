import { Router } from "express";
import {
  requireAuth,
  requireRole,
  requireApproved,
} from "../middleware/auth.js";
import { get } from "../controllers/weather.controller.js";

const router = Router();
router.use(requireAuth, requireRole("FARMER"), requireApproved);
router.get("/", get);

export default router;
