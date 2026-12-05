import { env } from "../config/env.js";
import { fail } from "../utils/response.js";
import { HttpError } from "../utils/httpError.js";

export function notFound(req, res) {
  return fail(res, 404, "NOT_FOUND", "Resource not found");
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError)
    return fail(res, err.status, err.code, err.message, err.extra);
  if (err?.type === "entity.parse.failed")
    return fail(res, 400, "INVALID_JSON", "Invalid request body");
  if (err?.type === "entity.too.large")
    return fail(res, 413, "PAYLOAD_TOO_LARGE", "Request is too large");
  if (err?.code === "P2002")
    return fail(
      res,
      409,
      "ALREADY_EXISTS",
      "A record with these details already exists",
    );
  if (env.NODE_ENV !== "test") console.error(err);
  // Never leak stack traces or internal database errors.
  return fail(
    res,
    500,
    "INTERNAL_ERROR",
    "Something went wrong. Please try again.",
  );
}
