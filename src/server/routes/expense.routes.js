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
  expenseCreateSchema,
  expenseUpdateSchema,
  expenseQuerySchema,
} from "../validators/farm.schemas.js";
import {
  list,
  create,
  update,
  remove,
} from "../controllers/expense.controller.js";

const router = Router();
router.use(requireAuth, requireRole("FARMER"), requireApproved);
router.param("id", uuidParam);

router.get("/", validateQuery(expenseQuerySchema), list);
router.post("/", validate(expenseCreateSchema), create);
router.patch("/:id", validate(expenseUpdateSchema), update);
router.delete("/:id", remove);

export default router;
