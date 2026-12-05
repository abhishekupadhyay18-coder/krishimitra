import { ok } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { startRecovery, verifyRecovery, resetPasswordWithToken } from '../services/recovery.service.js';

export const start = asyncHandler(async (req, res) => ok(res, await startRecovery(req.body)));
export const verify = asyncHandler(async (req, res) => ok(res, await verifyRecovery(req.body)));
export const reset = asyncHandler(async (req, res) => {
  await resetPasswordWithToken(req.body);
  return ok(res, { reset: true });
});
