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
| `SPREADSHEET_ID` | Worker secret | Sheet to read |
| `CACHE_TTL_SECONDS` | Optional `vars` entry in `wrangler.jsonc` | Read cache length. Default 60 |
| `GOOGLE_CLIENT_ID` | Worker secret | Web client ID for Google sign-in. Not private, but see the note below |
| `SESSION_SECRET` | Worker secret | Signs the session cookie. At least 32 characters |

Add them as secrets, not as plain-text variables. A deploy deletes plain-text variables that were added in the dashboard and are not in `wrangler.jsonc`. It keeps secrets.

Store these on the Cloudflare Worker, not in source. Local Wrangler reads the same names from `apps/web/.dev.vars`. `apps/web/.dev.vars.example` lists the names without values.

The service account email must be shared on the sheet. Viewer access is enough.

Hosted routes:

- `GET /api/health`
- `GET /api/spreadsheet`
- `GET /api/home`
- `GET /api/songs`
- `GET /api/orchestra`
- `GET /api/services`
- `GET /api/notices`
- `GET`, `POST`, and `DELETE /api/session`

A missing secret or a failed Google read returns `{ error }` and the message is shown in the web app.

## Google sign-in setup

1. In the Google Cloud project that holds the service account, open **Google Auth Platform** and fill in **Branding**.
2. Set the audience to **External**. Leave the scopes at `openid`, `email`, and `profile`.
3. Open **Clients**, create a **Web application** client, and add these **Authorized JavaScript origins**: the hosted app's address, `http://localhost`, and `http://localhost:5173`. No redirect address is needed.
4. Copy the client ID to `GOOGLE_CLIENT_ID` in `apps/api/.env` and on the Worker.
5. Create a secret with `openssl rand -base64 32` and set it as `SESSION_SECRET`. Use a different one for local and hosted.
6. Add an `email` column to the Role tab, and a row for yourself with `role` `ADMIN` and `is_active` `TRUE`.

## Branch previews

Cloudflare builds every branch that is not `main` with `npx wrangler preview`. That command needs the `previews` block in `wrangler.jsonc`, which may be empty. `main` deploys with `wrangler deploy` and does not use it.

A preview gets none of the production secrets. Until they are added, its pages load but `/api` returns an error. To set them for every new preview, run these in `apps/web`:

```
npx wrangler preview base-config secret put SPREADSHEET_ID
npx wrangler preview base-config secret put GOOGLE_SERVICE_ACCOUNT_JSON
npx wrangler preview base-config secret put GOOGLE_CLIENT_ID
npx wrangler preview base-config secret put SESSION_SECRET
```

- A preview copies these when it is first created. For one that already exists, use `npx wrangler preview secret put NAME --name <preview>`.
- Preview addresses are public. Use a test sheet with made-up members, and a different `SESSION_SECRET`.
- Google sign-in works on a preview only when its exact address is listed under **Authorized JavaScript origins**. Google does not accept wildcards, so each branch needs its own entry. The branch address, `https://<preview>-choir.<account>.workers.dev`, stays the same between builds. The address of a single deployment does not, so do not list that one.

Previews are optional. To stop them, clear **Enable Preview Builds** under **Settings > Build > Branch control** on the Worker, and test with `npm run dev`.

## Gaps

- Hosted data appears after the Worker secrets are set and the Worker is deployed.
- Sheet music files stay on Google Drive. The app links to them and does not host the files.

## Acceptance

These checks apply to local development and to a hosted Worker that has the sheet secrets.

- AC-009-01: `npm run dev` serves the web app.
- AC-009-02: `/api/home` returns data from the configured sheet.
- AC-009-03: The app opens only for a member who signs in.
- AC-009-04: `.env`, `.dev.vars`, and `service-account*.json` are not committed.
- AC-009-05: A hosted Worker with the service account secrets returns home, songs, orchestra, notices, and spreadsheet data from the configured sheet.
