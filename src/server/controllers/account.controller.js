import { ok } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { clearSession } from '../lib/session.js';
import { deleteOwnAccount } from '../services/account.service.js';

export const removeAccount = asyncHandler(async (req, res) => {
  await deleteOwnAccount(req.user.id, req.body);
  clearSession(res);
  return ok(res, { deleted: true });
});
