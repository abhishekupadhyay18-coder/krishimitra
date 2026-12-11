# KrishiMitra API reference

Base path `/api`. JSON in, JSON out.
Success: `{ "success": true, "data": ... }`. Error: `{ "success": false, "error": { "code", "message", "fields?" } }`.
`fields` maps a form field to a translation key such as `v.mobile` (see `src/shared/i18n`).

## Signing in (web and mobile)
- **Web:** HttpOnly cookie (`km_token`, or `km_family` for family members). Nothing to store.
- **Mobile:** add header `X-Client: mobile` to login. The response contains `data.token`. Keep it in the secure store
  (Keychain/Keystore) and send `Authorization: Bearer <token>` on every request. Tokens last 30 days (family: 12 hours)
  and stop working after a password change or reset.
- Calls from a browser must come from `APP_URL` (an Origin check applies). Native apps send no Origin and are not affected.
- Photo upload (`crop-scan`) is `multipart/form-data` with field `image` (JPG/PNG/WebP, max 5 MB).
- Messages for the AI use one shape: `{ "role": "user" | "assistant", "content": "..." }`.

## Routes
Auth column: **public** = no sign-in, **farmer** = signed-in farmer, **approved** = farmer approved by the State Admin,
**state admin**, **super admin**, **family** = family member signed in by OTP.

| Method and path | Auth | Purpose |
|---|---|---|
| GET `/health` | public | Service and database status |
| POST `/auth/register` | public | Create a farmer account (name, mobile, email, state, district, landSize, password) |
| POST `/auth/login` | public | `{ email, password, rememberMe?, portal: "farmer" \| "admin" }` |
| POST `/auth/google` | public | `{ credential }` Google ID token |
| POST `/auth/logout` | public | Ends the web session |
| GET `/auth/me` | any user | Current user |
| POST `/auth/change-password` | any user | `{ currentPassword, newPassword }`; signs out other devices |
| POST `/auth/recover/start` | public | `{ email }` or `{ name, mobile }`; sends an OTP SMS. Same answer for known and unknown accounts |
| POST `/auth/recover/verify` | public | `{ challengeId, code }` returns `{ resetToken, email }` |
| POST `/auth/recover/reset` | public | `{ resetToken, newPassword }` |
| GET / PATCH `/profile` | farmer | Read / update profile |
| GET `/approval/status` | farmer | Approval state and rejection reason |
| POST `/approval/submit` | farmer | Submit or resubmit for approval |
| POST `/account/delete` | farmer | Permanently delete the account (`{ password }` or `{ confirmEmail }`) |
| GET, POST `/expenses`; PATCH, DELETE `/expenses/:id` | approved | Income and expenses (query: `from`, `to`, `type`, `limit`) |
| GET, POST `/work-history`; PATCH, DELETE `/work-history/:id` | approved | Work history (query: `from`, `to`, `workType`, `limit`) |
| GET, POST `/family`; PATCH, DELETE `/family/:id` | approved | Family members and permissions |
| GET `/weather` | approved | Weather for the farmer's district |
| GET `/schemes` | approved | Official government scheme links |
| POST `/ai/chat` | approved | `{ messages[], language? }` |
| POST `/ai/crop-scan` | approved | Multipart `image`, optional `cropName`, `language` |
| GET `/admin/stats` | state admin | Counts for the admin's state |
| GET `/admin/farmers/pending` | state admin | Pending applications (own state only) |
| GET `/admin/farmers/:id` | state admin | One application (own state only; other states answer 404) |
| POST `/admin/farmers/:id/approve` | state admin | Approve |
| POST `/admin/farmers/:id/reject` | state admin | `{ reason }` |
| GET `/super/overview` | super admin | Farmers per state by status |
| GET, POST `/super/state-admins` | super admin | List / create State Admins |
| POST `/super/state-admins/:id/reset-password` | super admin | `{ newPassword }`; signs the admin out everywhere |
| DELETE `/super/state-admins/:id` | super admin | Remove a State Admin |
| POST `/family-access/otp/start` | public | `{ mobile }` sends an OTP SMS (same answer whether or not the number was added) |
| POST `/family-access/otp/verify` | public | `{ challengeId, code }` starts the family session |
| POST `/family-access/logout` | public | Ends the family session |
| GET `/family-access/me` | family | Farms shared with this number, with permissions |
| GET `/family-access/farms/:farmerId/overview` | family + VIEW_FARM | Farm overview |
| GET `/family-access/farms/:farmerId/expenses` | family + VIEW_EXPENSES | Income and expenses |
| GET, POST `/family-access/farms/:farmerId/work-history` | family + VIEW_FARM (read) / ADD_WORK (add) | Work history |
| POST `/family-access/farms/:farmerId/ai/chat` | family + VIEW_AI | AI limited to the data the member may see |

Development only (not mounted in production): GET `/dev/demo-data`, GET `/dev/last-sms?mobile=...`.
Check the list at any time with `npm run audit:routes`.
