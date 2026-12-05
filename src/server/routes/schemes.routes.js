import { Router } from "express";
import {
  requireAuth,
  requireRole,
  requireApproved,
} from "../middleware/auth.js";
import { list } from "../controllers/schemes.controller.js";

const router = Router();
router.use(requireAuth, requireRole("FARMER"), requireApproved);
router.get("/", list);

export default router;
