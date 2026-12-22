# 001 Profile

Status: Partial

## Purpose

The first visit records who the member is, so a later notification can address that person. There is no password, login session, or logout.

## Form

Required fields:

- First name
- Last name
- Gender: `Sister` or `Brother`
- Part: `Soprano` and `Alto` for Sister; `Bass` and `Tenor` for Brother

Changing gender clears a part that is no longer allowed. Continue stays disabled until the save finishes. A failed save shows the API error and keeps the form open.

The profile is not stored in `localStorage` or another browser store. Reloading the page starts the visit again.

## Sheet write

`POST /api/members` upserts the Role tab.

Live Role columns today: `member_id`, `fist_name`, `last_name`, `part`, `role`, `auth_code`, `is_active`. The existing `fist_name` header is accepted as the first name.

- The same first and last name, ignoring case, updates `part` and `gender` on that row.
- A new name appends a row with the next `member_id` (`M001`, `M002`, ...), `role` `MEMBER`, and `is_active` `TRUE`.
- If the Role tab has no `gender` column, the API adds that header and writes the chosen gender.
- `auth_code` is left unchanged. See [011-auth-code.md](011-auth-code.md).

Values are written as plain text, so a name that starts with `=` is not run as a formula. Names can be up to 50 characters. An invalid profile returns 400.

On the hosted Worker the save returns 403 unless `PROFILE_SAVE_ENABLED` is `true`.

The greeting uses the submitted first name for this view only.

## Gaps

- `SKIP_PROFILE` in `apps/web/src/pages/Layout.tsx` is `true`, so a visit skips the form and opens home as guest `there`.
- The live Role tab has no `gender` column yet. Adding it needs Editor access.
- The service account must be an Editor to save a profile. Viewer access can read the sheet and cannot write.
- A hosted profile save needs the Worker service account secrets and Editor access on the sheet. See [009-deploy.md](009-deploy.md).

## Acceptance

These checks apply when the form is enabled.

- AC-001-01: A new name creates one Role row with the next member id.
- AC-001-02: The same first and last name updates gender and part on the existing row.
- AC-001-03: Sister cannot submit Bass or Tenor.
- AC-001-04: Brother cannot submit Soprano or Alto.
- AC-001-05: A failed save shows the API error and keeps the form open.
- AC-001-06: Reloading the page shows the form again, because the profile is not stored in the browser.
