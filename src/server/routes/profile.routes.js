import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { profileUpdateSchema } from "../validators/schemas.js";
import { get, update } from "../controllers/profile.controller.js";

const router = Router();
router.use(requireAuth, requireRole("FARMER"));

router.get("/", get);
router.patch("/", validate(profileUpdateSchema), update);

export default router;
