import { Router } from "express";
import {
  requireAuth,
  requireRole,
  requireApproved,
} from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { aiLimiter, scanLimiter } from "../middleware/rateLimiters.js";
import { handleUpload } from "../middleware/upload.js";
import { chatSchema, scanFieldsSchema } from "../validators/ai.schemas.js";
import { chat, cropScan } from "../controllers/ai.controller.js";

const router = Router();
router.use(requireAuth, requireRole("FARMER"), requireApproved);

router.post("/chat", aiLimiter, validate(chatSchema), chat);
router.post(
  "/crop-scan",
  scanLimiter,
  handleUpload,
  validate(scanFieldsSchema),
  cropScan,
);

export default router;
