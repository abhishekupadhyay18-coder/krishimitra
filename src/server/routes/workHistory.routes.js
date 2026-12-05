import { Router } from "express";
import {
  requireAuth,
  requireRole,
  requireApproved,
} from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { validateQuery } from "../middleware/validateQuery.js";
import { uuidParam } from "../middleware/uuidParam.js";
import {
  workCreateSchema,
  workUpdateSchema,
  workQuerySchema,
} from "../validators/farm.schemas.js";
import {
  list,
  create,
  update,
  remove,
} from "../controllers/workHistory.controller.js";

const router = Router();
router.use(requireAuth, requireRole("FARMER"), requireApproved);
router.param("id", uuidParam);

router.get("/", validateQuery(workQuerySchema), list);
router.post("/", validate(workCreateSchema), create);
router.patch("/:id", validate(workUpdateSchema), update);
router.delete("/:id", remove);

export default router;
