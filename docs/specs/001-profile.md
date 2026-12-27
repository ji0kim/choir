# 001 Sign-in and profile

Status: Implemented

## Purpose

Only people on the choir list can use the app. An admin keeps the list in the Role tab, and members sign in with Google. There is no sign-up, password, or database.

## Role tab

| Column | Purpose |
| --- | --- |
| `member_id` | Stable id, such as `M001` |
| `email` | The Google account the member signs in with. Required column |
| `first_name`, `last_name` | Shown in the app. The older `fist_name` header still works |
| `part` | `Soprano`, `Alto`, `Tenor`, or `Bass` |
| `role` | `ADMIN` or `MEMBER`. Anything else counts as `MEMBER` |
| `is_active` | Only `TRUE` lets the member in. Required column |

- To add someone, add a row. To remove someone, set `is_active` to `FALSE`. Either takes effect within the cache time, 60 seconds by default.
- Emails match without regard to case or surrounding spaces.
- The Role tab may be hidden. The app still reads it for sign-in.
- The app never writes to the sheet, so the service account only needs Viewer access.

## Sign-in

1. The app shows Google's sign-in button.
2. `POST /api/session` checks the Google token: signature, `aud`, `iss`, `exp`, and `email_verified`.
3. The email is looked up in the Role tab. No active row returns 403 with a message to ask the choir admin.
4. A match sets a session cookie for 30 days. It is `HttpOnly`, `SameSite=Lax`, and `Secure` on https, and is signed with `SESSION_SECRET`.
5. Each later request looks the email up again, so a removed member loses access before the cookie expires.

`Sign out` on home clears the cookie and the choir data held by the page.

Changing `SESSION_SECRET` signs everyone out.

## Access

| Route | Who |
| --- | --- |
| `/api/health`, `/api/session` | Anyone |
| `/api/home`, `/api/songs`, `/api/orchestra`, `/api/services`, `/api/notices` | Members |
| `/api/spreadsheet` | Admins |

## Gaps

- Files opened from Drive links follow their own Drive sharing. Sign-in does not protect a file that is shared with anyone who has the link.
- For an email that is not Gmail or Google Workspace, Google confirmed the address once, when the account was made. If a member gives up an address like that, remove it from the sheet.

## Acceptance

- AC-001-01: A listed, active member can sign in and sees their own first name.
- AC-001-02: An unlisted, inactive, or unfinished row is refused.
- AC-001-03: A token that is expired, altered, unverified, or made for another app is refused.
- AC-001-04: Choir data returns 401 without a valid session.
- AC-001-05: A member who is switched off loses access while their cookie is still valid.
- AC-001-06: Only an admin can load the sheet inspector.
