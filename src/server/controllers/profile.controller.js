import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getProfile, updateProfile } from "../services/profile.service.js";

export const get = asyncHandler(async (req, res) =>
  ok(res, await getProfile(req.user.id)),
);
export const update = asyncHandler(async (req, res) =>
  ok(res, await updateProfile(req.user.id, req.body)),
);
