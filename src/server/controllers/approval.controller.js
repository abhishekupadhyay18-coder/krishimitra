import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  getApprovalStatus,
  submitForApproval,
} from "../services/approval.service.js";

export const status = asyncHandler(async (req, res) =>
  ok(res, await getApprovalStatus(req.user.id)),
);
export const submit = asyncHandler(async (req, res) =>
  ok(res, await submitForApproval(req.user.id)),
);
