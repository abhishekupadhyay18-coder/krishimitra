import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  listWork,
  createWork,
  updateWork,
  deleteWork,
} from "../services/workHistory.service.js";

export const list = asyncHandler(async (req, res) =>
  ok(res, await listWork(req.user.id, req.query)),
);
export const create = asyncHandler(async (req, res) =>
  ok(res, { item: await createWork(req.user.id, req.body) }, 201),
);
export const update = asyncHandler(async (req, res) =>
  ok(res, { item: await updateWork(req.user.id, req.params.id, req.body) }),
);
export const remove = asyncHandler(async (req, res) => {
  await deleteWork(req.user.id, req.params.id);
  return ok(res, { deleted: true });
});
