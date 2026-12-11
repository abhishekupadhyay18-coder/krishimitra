import { ok } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getOverview, listStateAdmins, createStateAdmin, resetStateAdminPassword, removeStateAdmin } from '../services/superAdmin.service.js';

export const overview = asyncHandler(async (req, res) => ok(res, await getOverview()));
export const list = asyncHandler(async (req, res) => ok(res, await listStateAdmins()));
export const create = asyncHandler(async (req, res) => ok(res, { item: await createStateAdmin(req.body) }, 201));
export const resetPassword = asyncHandler(async (req, res) => {
  await resetStateAdminPassword(req.params.id, req.body.newPassword);
  return ok(res, { reset: true });
});
export const remove = asyncHandler(async (req, res) => {
  await removeStateAdmin(req.params.id);
  return ok(res, { deleted: true });
});
