# 009 Deploy

Status: Partial

## Purpose

Run the choir app for local use, and publish a web build. About 30 members need to open the app and follow Drive links for sheet music.

## Local

From the repo root, `npm run dev` starts:

- the Node API on port 8787, from `apps/api`
- the Vite app, which proxies `/api` to that server

The API reads `apps/api/.env`. Secrets stay out of git: `.env` and `service-account*.json` are ignored.

## Cloudflare demo

`apps/web` can be published with Wrangler. The Worker serves the built assets and a small `/api`.

Current Worker behaviour:

- `GET /api/songs` reads one published Songs CSV URL.
- `GET /api/home` returns the first song as the choir hymn and `orchestra: null`.
- `GET /api/services`, `/api/notices`, and `/api/orchestra` return empty data.
- `POST /api/members` returns 501, because the Worker cannot edit the sheet.

The published CSV URL is written in `apps/web/worker/index.ts`. That URL is readable by anyone who has it.

## Gaps

- Production home, orchestra, profile writes, schedule, and notices need the Node API, or a Worker that can call Google with a service account.
- The Worker does not yet use the private sheet or the Role tab.
- Sheet music files stay on Google Drive. The app links to them and does not host the files.

## Acceptance

These checks apply to local development.

- AC-009-01: `npm run dev` serves the web app.
- AC-009-02: `/api/home` returns data from the configured sheet or fixtures.
- AC-009-03: A profile save succeeds only when the API can edit the Role tab.
- AC-009-04: `.env` and `service-account*.json` are not committed.
