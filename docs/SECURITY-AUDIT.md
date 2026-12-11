# Security review (Phase 6)

**Method and limits.** This is a manual review of the code, plus automated checks that I ran on the new code
(unit tests with a fake database, route audit, translation and JSX checks). The browser/E2E tests and the real
database, Gemini, SMS and Google integrations were **not run by me**: run `npm run test:e2e` on your machine.
This is not a penetration test. Do one before real users depend on it.

## Problems found and fixed in this phase
| # | Finding | Fix |
|---|---|---|
| 1 | Sessions could not be revoked (stateless JWT) | `tokenVersion` on the user: a password change/reset ends all older sessions |
| 2 | Google sign-in would be blocked by the production CSP | CSP allows exactly Google's documented hosts; `blob:` for photo preview; COOP `same-origin-allow-popups` |
| 3 | bcrypt reads only 72 **bytes**, the rule counted characters | Password limit is now 72 bytes (client, server, mobile share one rule) |
| 4 | Cookie sessions rely only on SameSite=Lax against CSRF | Added an Origin check on every POST/PATCH/DELETE |
| 5 | Family "permissions" were stored but never enforced | Real family sign-in (mobile OTP); every request re-checks membership + permission in the database; the AI only sees permitted data |
| 6 | Server validation errors were English text | They are translation keys (`v.*`) |
| 7 | Rate limits were per IP only | Per-person limits for AI, scan and password change; OTP has cooldown, hourly cap and attempt cap |
| 8 | No safe way to recover a lost password/login ID | OTP recovery that never reveals whether an account exists; single-use, expiring tokens; codes stored only as HMAC |
| 9 | State Admins could only be created or reset on the command line | Super Admin routes (`/api/super`) accept only a Super Admin, can never touch another Super Admin, and a reset signs the admin out everywhere |
| 10 | A farmer could not delete their data | `POST /api/account/delete` (password, or typed email for Google-only accounts) with database cascade |
| 11 | `db:seed` could run against a production database | The seed refuses to run when `NODE_ENV=production` |

## Checked and fine (by reading the code)
Passwords bcrypt (cost 12) with a dummy comparison for unknown emails · HttpOnly + SameSite + Secure(prod) cookies · every farmer-owned query is scoped by the
authenticated `userId` (`updateMany/deleteMany where {id,userId}`) · State Admin queries are scoped by state in the database query · role/approval/state are read from the
database on each request, never from the token or body · Zod `strict()`/stripping stops role/approval injection · Prisma only (no string-built SQL) · upload limited to 5 MB,
type sniffed from the file bytes, never stored · dev routes are not mounted in production · errors are sanitised · AI output is parsed, validated, size-clipped and stripped of dose-like text.

## Known limits (not fixed)
* Registration says "already exists" (a normal trade-off); mobile numbers are not verified at sign-up, so someone can occupy another person's number.
* Anyone who controls a farmer's phone number can recover the account (SIM-swap risk). A "password changed" SMS and email-based recovery are good next steps.
* No email delivery, so no email verification. Google accounts are never auto-linked to password accounts for that reason.
* Family sessions last 12 hours and cannot be revoked individually (access is re-checked on every request, so removing the member works at once).
* Rate-limit counters are in memory (one server). Use a shared store if you run several instances.
* Crop photos go to Google's Gemini service; read Google's terms on data use for your plan and say so in your privacy policy.
* Dependencies: run `npm audit` before each release.

## Repeatable checks
`npm run audit:routes` (duplicates, unprotected routes) · `npm run i18n:check` · `npm run test` · `npm run test:e2e` (security specs: ownership, cross-state, family permissions, Origin, headers).
