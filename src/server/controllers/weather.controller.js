import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getWeatherFor } from "../services/weather/index.js";

// Location comes from the authenticated user's database record (state/district), not from the request.
export const get = asyncHandler(async (req, res) =>
  ok(res, await getWeatherFor(req.user)),
);
