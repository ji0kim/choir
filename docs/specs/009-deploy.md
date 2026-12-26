# 009 Deploy

Status: Partial

## Purpose

Run the choir app for local use, and publish a hosted web build that can show the same sheet data as local development. About 30 members need to open the app and follow Drive links for sheet music.

## Local

From the repo root, `npm run dev` starts:

- the Node API on port 8787, from `apps/api`
- the Vite app, which proxies `/api` to that server

The API reads `apps/api/.env`. Secrets stay out of git: `.env`, `.dev.vars`, and `service-account*.json` are ignored.

## Hosted Worker

`apps/web` can be published with Wrangler. The Worker serves the built assets and `/api`.

The hosted Worker reads the private Google Sheet with a service account. It returns the same `/api` payloads as the Node API for home, songs, orchestra, schedule, notices, and the sheet inspector.

Worker values:

| Name | Where | Purpose |
| --- | --- | --- |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Worker secret | Full service account JSON, including the private key |
| `SPREADSHEET_ID` | Worker secret or variable | Sheet to read |
| `CACHE_TTL_SECONDS` | Optional Worker variable | Read cache length. Default 60 |
| `SESSION_SECRET` | Worker secret | Signs session cookies. See [013-login-roles.md](013-login-roles.md) |
| `GOOGLE_CLIENT_ID` | Worker variable | OAuth Web client id for Google sign-in |
| `PIN_PEPPER` | Worker secret | Mixed into PIN hashes. See [011-auth-code.md](011-auth-code.md) |

Store these on the Cloudflare Worker, not in source. Local Wrangler reads the same names from `apps/web/.dev.vars`. `apps/web/.dev.vars.example` lists the names without values.

The service account email must be shared on the sheet. Viewer access is enough to show hosted data. Editor access is required before a profile save can write the Role tab.

Hosted routes:

- `GET /api/health`
- `GET /api/auth/settings`
- `POST /api/auth/google`
- `POST /api/auth/pin`
- `POST /api/auth/signup`
- `POST /api/auth/logout`
- `GET /api/me`
- `GET /api/spreadsheet` (requires `ADMIN`)
- `GET /api/home`
- `GET /api/songs`
- `GET /api/orchestra`
- `GET /api/services`
- `GET /api/notices`

Data routes need a session. Locally, set `SESSION_SECRET`, `GOOGLE_CLIENT_ID`, and `PIN_PEPPER` in `apps/api/.env`.

A missing secret or a failed Google read returns `{ error }` and the message is shown in the web app.

## Gaps

- Hosted data appears after the Worker secrets are set and the Worker is deployed.
- Sheet music files stay on Google Drive. The app links to them and does not host the files.

## Acceptance

These checks apply to local development and to a hosted Worker that has the sheet secrets.

- AC-009-01: `npm run dev` serves the web app.
- AC-009-02: `/api/home` returns data from the configured sheet.
- AC-009-03: A profile save succeeds only when the API can edit the Role tab.
- AC-009-04: `.env`, `.dev.vars`, and `service-account*.json` are not committed.
- AC-009-05: A hosted Worker with the service account secrets returns home, songs, orchestra, notices, and spreadsheet data from the configured sheet.
