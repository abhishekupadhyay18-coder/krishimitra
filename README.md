# KrishiMitra — Your AI Companion from Seed to Harvest

A farmer-first platform for Indian farmers: sign-up with **state approval**, AI help (Gemini), crop-photo scan, live weather,
official government links, profit & loss, work history, family members with real permissions, Hindi and English, light/dark theme.

JavaScript + JSX only (no TypeScript). React + Vite + Tailwind, Express, PostgreSQL + Prisma, Zod, Playwright.

## How it is built

```
React (Vite)  ->  /api  ->  Express routes -> validation -> auth -> controller -> service -> Prisma -> PostgreSQL
                                                                              \-> Gemini / Open-Meteo / SMS provider
```
* The **server is the source of truth** for who you are, your role, approval status, state and permissions. The browser is never trusted.
* Everything in `src/shared/` is plain JavaScript shared by the web app, the server and a future mobile app
  (password rule, states, phone numbers, translations, constants).
* Only data that must be saved is in PostgreSQL. Weather, schemes and AI answers are not stored. AI chat history and theme live in the browser.

```
src/server/{routes,controllers,services,middleware,validators,config,lib,utils}
src/client/{pages,components,context,hooks,services,utils}
src/shared/            i18n, phone, password, states, constants, schemes, helplines
prisma/                schema.prisma, migrations, seed.js (DEMO data), create-admin.js
e2e/                   Playwright tests        scripts/   check-i18n, audit-routes, make-release
```

## Set up (Windows, macOS, Linux)
1. Install Node 22+ and PostgreSQL. Create two empty databases: `krishimitra` and (for tests) `krishimitra_e2e`.
2. `copy .env.example .env` and fill `DATABASE_URL`, `JWT_SECRET`, `APP_URL`.
3. ```
   npm install
   npm run db:generate
   npm run db:migrate          # creates/updates the tables (additive, never drops data)
   npm run db:seed             # 7 clearly labelled DEMO rows, safe to run many times
   npm run dev                 # web http://localhost:5173   API http://localhost:3000
   ```
4. Create a State Admin (they cannot register on the site):
   `npm run admin:create -- --email upadmin@example.com --name "UP Admin" --state "Uttar Pradesh" --password "ChangeMe123"`

### Check PostgreSQL really stores data
Seed, then open pgAdmin: *krishimitra > Schemas > public > Tables > User > View/Edit Data*. Demo rows have `isDemo = true`.
Or `psql -d krishimitra -c "SELECT name,email,role FROM \"User\" WHERE \"isDemo\" = true;"`.
Add an expense in the app, refresh the page, then look at the `Expense` table.

## The approval workflow
1. Farmer registers (name, mobile, email, state, district, land size, password) and signs in.
2. In **Profile** they complete details and press *Submit for State Approval* -> status **PENDING**.
3. The **State Admin of that state only** sees the application, reviews it, then **approves** or **rejects with a reason**.
4. Rejected farmers see the reason, update the profile and **resubmit** (back to PENDING). Approved farmers unlock every service.
Status is changed only on the server. Google sign-in does **not** skip approval.

## Account recovery (forgot password / forgot login ID)
`/forgot` offers two ways, both end with an **OTP sent by SMS to the mobile number registered on the account**:
* *I know my email* -> OTP -> new password.
* *I forgot my email* -> name + mobile -> OTP -> the login email is shown -> new password.
The answer is identical whether or not an account matches (no account guessing). Codes last 10 minutes, allow 5 tries, and each number
gets at most 5 SMS per hour. After a reset or a password change, **all older sessions are signed out**. State Admin passwords are reset by a Super Admin (or
`npm run admin:create` with the same email and a new password).

## Family members (real permissions)
A farmer adds a family member with a **mobile number** and permissions. The member opens **/family**, signs in with an **OTP** (no password
or account) and sees only what was allowed, checked in the database on every request:
`VIEW_FARM` overview + work list · `VIEW_EXPENSES` income/expenses · `ADD_WORK` add a work entry (recorded as "added by") · `VIEW_AI` AI that only
sees the data they may see. Removing a member cuts access immediately.

## SMS and OTP
Set `SMS_PROVIDER` in `.env`:
* empty — the two OTP features show "not available" (nothing pretends to send).
* `console` — development only: the code is printed in the server terminal (automatically refused in production).
* `twilio` — real SMS (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM`).
**India:** SMS to Indian phones must use a sender and message template registered under TRAI's DLT rules, and your provider will block text that does not
match. Register the template and keep `src/server/services/sms/templates.js` identical to it. To use another gateway, add a file next to
`twilio.provider.js` with a `send({to, body, template})` method and register it in `sms/index.js`.

## Google sign-in
Google Cloud Console > Credentials > OAuth client ID (Web): add **Authorized JavaScript origins** `http://localhost:5173` and your production URL.
Put the same ID in `GOOGLE_CLIENT_ID` and `VITE_GOOGLE_CLIENT_ID`. The server sends the right security headers (CSP, popup-safe COOP) for it in production.

## Gemini, weather, government links
* **Gemini:** `GEMINI_API_KEY` from Google AI Studio. The browser never calls Gemini; `/api/ai/*` does. If it fails the app says
  "AI service is temporarily unavailable." and never invents an answer. Set `GEMINI_MODEL` if the default model is renamed.
* **Weather:** Open-Meteo, located from the farmer's state + district. Free without a key for non-commercial use; for commercial use set `WEATHER_API_KEY`.
* **Government schemes / helplines:** `src/shared/schemes.js` and `helplines.js` hold only official links and numbers. **Open every link and confirm every number before release.**

## Tests and checks
```
npm run lint            npm run test            (unit tests: OTP logic, validation, permissions, helpers)
npm run i18n:check      every translation key exists in English and Hindi
npm run audit:routes    no duplicate routes, no unprotected route by accident
npm run test:e2e        Playwright (needs .env.e2e, see below)
```
End-to-end: copy `.env.e2e.example` to `.env.e2e` (a SEPARATE database), then `npx playwright install chromium` and `npm run test:e2e`.
AI, Gemini and weather are mocked in the browser tests; the SMS console provider lets tests read OTP codes.

## Production on Render
1. Push the project to GitHub (no `.env`).  2. Render > New > **Blueprint** > pick the repo (it reads `render.yaml`).
3. Enter the secrets it asks for. `APP_URL` must be the exact public address (for example `https://krishimitra.onrender.com`).
4. Deploy. Build: `npm ci --include=dev && npx prisma generate && npm run build`. Start: `npx prisma migrate deploy && npm start`. Health check: `/api/health`.
5. Create the first State Admin from the Render shell: `npm run admin:create -- ...`. Do **not** run `db:seed` in production.
Express serves the built React app, and refreshing any page works. Changing `VITE_GOOGLE_CLIENT_ID` needs a new deploy.

**Release zip** (no `.env`, `node_modules`, `dist`, `.git`): `npm run release` -> `release/krishimitra-release.zip`.

## Mobile app later
Use the same `/api`. Sign in with header `X-Client: mobile` and keep the returned `token` in secure storage; send `Authorization: Bearer <token>`.
Upload crop photos as multipart field `image`. Chat history uses `{role, content}`. Import `src/shared/*` for rules and translations.

See `docs/TROUBLESHOOTING.md` and `docs/SECURITY-AUDIT.md`.

## Super Admin, account deletion and the demo seed

- **Super Admin** (`/super`): create the first one on the command line, then manage everything from the page:
  `npm run admin:create -- --role SUPER_ADMIN --email you@example.com --name "Your Name" --password "a long password"`.
  From the page a Super Admin sees farmers per state, creates State Admins, resets their passwords and removes them.
  There is no way to become a Super Admin through the website.
- **Delete my account** (Profile -> Security): a farmer can permanently delete their profile, farm details, income/expenses,
  work history and family list. It asks for the password (or the typed email for accounts without a password).
- **Demo seed is blocked in production:** `npm run db:seed` refuses to run when `NODE_ENV=production`
  (set `ALLOW_DEMO_SEED=true` only for a staging database).
- **API reference:** `docs/API.md` (includes how a mobile app signs in).

## Operations notes

- **Rate limits are kept in memory.** That is correct for one server instance (the default on Render). If you ever run several instances, move the limiters to a shared store such as Redis.
