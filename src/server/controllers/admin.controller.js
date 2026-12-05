import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  getStats,
  listPending,
  getFarmer,
  approveFarmer,
  rejectFarmer,
} from "../services/admin.service.js";

export const stats = asyncHandler(async (req, res) =>
  ok(res, await getStats(req.user.state)),
);
export const pending = asyncHandler(async (req, res) =>
  ok(res, { farmers: await listPending(req.user.state) }),
);
export const farmer = asyncHandler(async (req, res) =>
  ok(res, { farmer: await getFarmer(req.user.state, req.params.id) }),
);

export const approve = asyncHandler(async (req, res) => {
  await approveFarmer(req.user, req.params.id);
  return ok(res, { status: "APPROVED" });
});

export const reject = asyncHandler(async (req, res) => {
  await rejectFarmer(req.user, req.params.id, req.body.reason);
  return ok(res, { status: "REJECTED" });
});
