import { Router } from "express";
import {
  requireAuth,
  requireRole,
  requireApproved,
} from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { uuidParam } from "../middleware/uuidParam.js";
import {
  familyCreateSchema,
  familyUpdateSchema,
} from "../validators/farm.schemas.js";
import {
  list,
  create,
  update,
  remove,
} from "../controllers/family.controller.js";

const router = Router();
router.use(requireAuth, requireRole("FARMER"), requireApproved);
router.param("id", uuidParam);

router.get("/", list);
router.post("/", validate(familyCreateSchema), create);
router.patch("/:id", validate(familyUpdateSchema), update);
router.delete("/:id", remove);

export default router;
