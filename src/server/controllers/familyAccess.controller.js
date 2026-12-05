import { ok } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { startFamilySession, clearFamilySession, issueFamilyApiToken } from '../lib/session.js';
import {
  startFamilyLogin,
  verifyFamilyLogin,
  listFarmsFor,
  getFarmOverview,
  listFarmExpenses,
  listFarmWork,
  addFarmWork,
  chatForFarm,
} from '../services/familyAccess.service.js';

const isMobileClient = (req) => req.get('x-client') === 'mobile';

export const startOtp = asyncHandler(async (req, res) => ok(res, await startFamilyLogin(req.body)));

export const verifyOtp = asyncHandler(async (req, res) => {
  const { mobile } = await verifyFamilyLogin(req.body);
  if (isMobileClient(req)) return ok(res, { token: issueFamilyApiToken(mobile) });
  startFamilySession(res, mobile);
  return ok(res, { signedIn: true });
});

export const logout = (req, res) => {
  clearFamilySession(res);
  return ok(res, { loggedOut: true });
};

export const me = asyncHandler(async (req, res) =>
  ok(res, { mobile: req.family.mobile, farms: await listFarmsFor(req.family.mobile) }),
);

export const overview = asyncHandler(async (req, res) => ok(res, await getFarmOverview(req.farm.farmerId)));
export const expenses = asyncHandler(async (req, res) => ok(res, await listFarmExpenses(req.farm.farmerId, req.query)));
export const workList = asyncHandler(async (req, res) => ok(res, await listFarmWork(req.farm.farmerId, req.query)));
export const workAdd = asyncHandler(async (req, res) =>
  ok(res, { item: await addFarmWork(req.farm.farmerId, req.body, req.farm.member) }, 201),
);
export const chat = asyncHandler(async (req, res) => ok(res, await chatForFarm(req.farm.farmerId, req.body, req.farm.member)));
