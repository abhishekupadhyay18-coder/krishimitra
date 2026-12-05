import { fail } from '../utils/response.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Defence in depth against cross-site request forgery for cookie sessions (SameSite=Lax is the first layer).
 * A browser always sends an Origin header on cross-origin POST/PATCH/DELETE: if it is present and is not this
 * app's origin, the request is refused. Mobile apps and server-to-server calls send no Origin and are unaffected.
 */
export function originGuard(allowedOrigin) {
  return (req, res, next) => {
    if (SAFE_METHODS.has(req.method)) return next();
    const origin = req.get('origin');
    if (!origin || origin === allowedOrigin) return next();
    return fail(res, 403, 'BAD_ORIGIN', 'Request origin is not allowed');
  };
}
