import { ok } from "../utils/response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  listFamily,
  createFamilyMember,
  updateFamilyMember,
  deleteFamilyMember,
} from "../services/family.service.js";

export const list = asyncHandler(async (req, res) =>
  ok(res, await listFamily(req.user.id)),
);
export const create = asyncHandler(async (req, res) =>
  ok(res, { item: await createFamilyMember(req.user.id, req.body) }, 201),
);
export const update = asyncHandler(async (req, res) =>
  ok(res, {
    item: await updateFamilyMember(req.user.id, req.params.id, req.body),
  }),
);
export const remove = asyncHandler(async (req, res) => {
  await deleteFamilyMember(req.user.id, req.params.id);
  return ok(res, { deleted: true });
});
