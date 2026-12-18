# 007 Sheet data

Status: Implemented

## Purpose

The Node API reads the choir Google Sheet and turns each tab into data the web app can request. The browser never calls Google Sheets.

## Access

- `SPREADSHEET_ID` selects the sheet.
- A service account key (`GOOGLE_APPLICATION_CREDENTIALS`) reads a private sheet. An API key works only when the sheet is shared as anyone with the link can view.
- Viewer access is enough to read. Saving a profile needs Editor access.
- `USE_FIXTURES=true` serves the sample tabs in `apps/api/src/fixture.ts` and skips Google.
- Successful reads are cached for `CACHE_TTL_SECONDS` (default 60). `GET /api/spreadsheet?refresh=1` bypasses the cache.
- Hidden tabs are omitted. The first row of a tab is the header. Empty body rows are skipped.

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
| GET | `/api/spreadsheet` | Raw tabs, columns, rows, and cell links |
| GET | `/api/home` | This week's choir hymn and orchestra hymns |
| GET | `/api/songs` | Songs tab |
| GET | `/api/orchestra` | Every orchestra week the parser can read |
| GET | `/api/services` | Schedule tab |
| GET | `/api/notices` | Notices tab |
| POST | `/api/members` | Create or update a Role row |

A failed read returns `{ error }` and the message is shown in the web app.

## Acceptance

- AC-007-01: A shared sheet loads through the service account.
- AC-007-02: The column aliases in this spec resolve without a code change.
- AC-007-03: A second request within the cache window does not need a fresh Google read.
- AC-007-04: `GET /api/spreadsheet?refresh=1` reads the sheet again.
- AC-007-05: Fixture mode returns the sample spreadsheet with no Google credentials.
- AC-007-06: A failed read returns the error message to the web app.
