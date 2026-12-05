import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { status, submit } from "../controllers/approval.controller.js";

const router = Router();
router.use(requireAuth, requireRole("FARMER"));

router.get("/status", status);
router.post("/submit", submit);

export default router;
