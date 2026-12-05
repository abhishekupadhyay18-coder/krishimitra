# Troubleshooting

| Problem | Cause and fix |
|---|---|
| `Invalid environment configuration` at start | Open the list it prints and fix `.env`. Production needs `JWT_SECRET` of 32+ characters and refuses `SMS_PROVIDER=console`. |
| `ERR_MODULE_NOT_FOUND ... file` | A file was not created or is in the wrong folder. Compare with the file list of the phase. |
| Prisma: "Environment variable not found: DATABASE_URL" | `.env` must be in the project root (next to `package.json`). |
| `db:migrate` asks for a name | `npm run db:migrate -- --name add_phase6`. |
| `P1001 Can't reach database` | PostgreSQL is not running, or the password/port in `DATABASE_URL` is wrong. |
| Login works but you are signed out after a refresh in production | `APP_URL` must match the real address exactly (https, no trailing slash). Cookies are `Secure` in production. |
| Every POST says `BAD_ORIGIN` | The page origin differs from `APP_URL`. Fix `APP_URL` (also check http vs https and the port). |
| Google button missing or blank in production | `VITE_GOOGLE_CLIENT_ID` was empty at BUILD time (redeploy after setting it) or the production URL is not in the OAuth "Authorized JavaScript origins". |
| "AI service is temporarily unavailable" | No/invalid `GEMINI_API_KEY`, or the model name changed: set `GEMINI_MODEL`. The server log has the HTTP status. |
| "Weather information is currently unavailable" + "could not find <district>" | The district name was not found in that state. Use the common spelling in Profile. |
| "Account recovery by mobile OTP is not available" | `SMS_PROVIDER` is empty. Use `console` while developing or configure Twilio. |
| OTP sent but never arrives (India) | The sender/template is not DLT-registered or the text differs from the registered template. See README "SMS and OTP". |
| Playwright: `E2E_DATABASE_URL is missing` | Create `.env.e2e` from `.env.e2e.example` (separate database). |
| Playwright cannot find a browser | `npx playwright install chromium`. |
| Render build fails on `vite: not found` | Use the build command from `render.yaml` (`npm ci --include=dev ...`). |
| `i18n:check` fails | It names the missing key or language. Add the key to `src/shared/i18n/en.js` and `hi.js`. |
