# 007 Sheet data

Status: Implemented

## Purpose

The Node API and the hosted Worker read the choir Google Sheet and turn each tab into data the web app can request. The browser never calls Google Sheets.

## Access

- `SPREADSHEET_ID` selects the sheet.
- Locally, a service account key (`GOOGLE_APPLICATION_CREDENTIALS`) reads a private sheet. An API key works only when the sheet is shared as anyone with the link can view.
- On the hosted Worker, the same service account is stored as `GOOGLE_SERVICE_ACCOUNT_JSON`, with `SPREADSHEET_ID`. See [009-deploy.md](009-deploy.md).
- Viewer access is enough to read.
- Successful reads are cached for `CACHE_TTL_SECONDS` (default 60). `GET /api/spreadsheet?refresh=1` bypasses the cache.
- `/api/spreadsheet` returns only the Choir, Songs, Orchestra, Schedule, and Notices tabs. Role, Fines, and any unknown tab never leave the server.
- Hidden tabs are never shown. A hidden Role tab is still read for sign-in. The first row of a tab is the header. Empty body rows are skipped.

## Name matching

Tab and column names match after lowercasing and removing spaces, underscores, and hyphens. `Hymn Name` and `hymn_name` are the same column.

Known tabs:

| Tab | Accepted names |
| --- | --- |
| Choir | `choir`, `찬양대` |
| Songs | `songs`, `song`, `찬양`, `곡` |
| Orchestra | `orchestra`, `오케스트라` |
| Schedule | `schedule`, `service`, `services`, `예배` |
| Notices | `notices`, `notice`, `updates`, `공지` |
| Role | `role`, `roles`, `member`, `members` |

Songs is required for `GET /api/songs`. Other feature tabs are optional: a missing tab returns empty data for that feature.

## Dates

Dates are calendar days in `Europe/London`, returned as `YYYY-MM-DD`.

Accepted displays include `2026-12-06`, `6/12/2026` (day first), `6 Dec 2026`, `Dec 6, 2026`, and a leading weekday. A date with no year, such as `06-Dec` or `Dec 6`, uses the year that places it closest to today in London.

## API

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/health` | `{ ok: true }` |
| GET | `/api/spreadsheet` | Columns, rows, and cell links of the known tabs, without Role |
| GET | `/api/home` | This week's choir hymn and orchestra hymns |
| GET | `/api/songs` | Songs tab |
| GET | `/api/orchestra` | Every orchestra week the parser can read |
| GET | `/api/services` | Schedule tab |
| GET | `/api/notices` | Notices tab |
| GET | `/api/session` | The signed-in member, or `null`, and the Google client ID |
| POST | `/api/session` | Sign in with a Google token |
| DELETE | `/api/session` | Sign out |

Every route except `/api/health` and `/api/session` needs a signed-in member. See [001-profile.md](001-profile.md).

A failed read returns `{ error }`. An admin sees the cause. Other people see a plain message, and the cause is in the server log.

## Acceptance

- AC-007-01: A shared sheet loads through the service account.
- AC-007-02: The column aliases in this spec resolve without a code change.
- AC-007-03: A second request within the cache window does not need a fresh Google read.
- AC-007-04: `GET /api/spreadsheet?refresh=1` reads the sheet again.
- AC-007-05: A failed read shows its cause to an admin and a plain message to everyone else.
- AC-007-06: `GET /api/spreadsheet` does not return the Role or Fines tab.
