import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { rejectSchema } from "../validators/schemas.js";
import { HttpError } from "../utils/httpError.js";
import {
  stats,
  pending,
  farmer,
  approve,
  reject,
} from "../controllers/admin.controller.js";

const router = Router();

const requireState = (req, res, next) =>
  req.user.state
    ? next()
    : next(
        new HttpError(
          403,
          "NO_STATE_ASSIGNED",
          "No state is assigned to this admin account",
        ),
      );

router.use(requireAuth, requireRole("STATE_ADMIN"), requireState);

router.param("id", (req, res, next, id) => {
  if (z.string().uuid().safeParse(id).success) return next();
  return next(new HttpError(400, "VALIDATION_ERROR", "Invalid id"));
});

router.get("/stats", stats);
router.get("/farmers/pending", pending);
router.get("/farmers/:id", farmer);
router.post("/farmers/:id/approve", approve);
router.post("/farmers/:id/reject", validate(rejectSchema), reject);

export default router;
