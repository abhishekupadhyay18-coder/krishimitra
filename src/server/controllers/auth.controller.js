import { ok } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { toPublicUser } from '../utils/serializers.js';
import { startSession, clearSession, issueApiToken } from '../lib/session.js';
import { registerFarmer, authenticate, authenticateWithGoogle, changePassword } from '../services/auth.service.js';

const isMobileClient = (req) => req.get('x-client') === 'mobile';

/**
 * Web clients get an HttpOnly cookie (the token is never readable by JavaScript).
 * Mobile clients (header "X-Client: mobile") get the token in the response body instead.
 */
function respondWithSession(req, res, user, { remember, status = 200 }) {
  const data = { user: toPublicUser(user) };
  if (isMobileClient(req)) data.token = issueApiToken(user.id, user.tokenVersion);
  else startSession(res, user.id, remember, user.tokenVersion);
  return ok(res, data, status);
}

export const register = asyncHandler(async (req, res) => {
  const user = await registerFarmer(req.body);
  return respondWithSession(req, res, user, { remember: false, status: 201 });
});

export const login = asyncHandler(async (req, res) => {
  const user = await authenticate(req.body);
  return respondWithSession(req, res, user, { remember: req.body.rememberMe });
});

export const google = asyncHandler(async (req, res) => {
  const user = await authenticateWithGoogle(req.body.credential);
  return respondWithSession(req, res, user, { remember: true });
});

/** Every other device is signed out (tokenVersion changed); this device gets a fresh session. */
export const changeOwnPassword = asyncHandler(async (req, res) => {
  const user = await changePassword(req.user.id, req.body);
  return respondWithSession(req, res, user, { remember: false });
});

export const logout = (req, res) => {
  clearSession(res); // mobile apps simply delete their stored token
  return ok(res, { loggedOut: true });
};

export const me = (req, res) => ok(res, { user: toPublicUser(req.user) });
