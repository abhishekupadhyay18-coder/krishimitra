import { fail } from "../utils/response.js";

/** Validates req.query (Express 4) and replaces it with the parsed value. */
export const validateQuery = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.query ?? {});
  if (!result.success)
    return fail(res, 400, "VALIDATION_ERROR", "Invalid filters");
  req.query = result.data;
  return next();
};
