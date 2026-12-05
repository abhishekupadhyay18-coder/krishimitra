import { z } from "zod";
import { HttpError } from "../utils/httpError.js";

/** Use with router.param('id', uuidParam). */
export function uuidParam(req, res, next, id) {
  if (z.string().uuid().safeParse(id).success) return next();
  return next(new HttpError(400, "VALIDATION_ERROR", "Invalid id"));
}
