# 013 Login and roles

Status: Partial

## Purpose

Members sign in so the app knows who they are and which roles they hold. Roles decide which notices and screens a member sees. A member can sign in with Google, or with a personal PIN if they have no Google account.

## Sign-in methods

- Google: the member signs in on Google's own screen. The app never sees the Google password. The API (the Worker when hosted, the Node API locally) receives an ID token, verifies it against Google's public keys, and checks `aud` equals `GOOGLE_CLIENT_ID` and `email_verified` is true. The verified email finds the Role row.
- PIN: a member without a Google account chooses a 4 to 6 digit PIN at sign-up. It is a password for this app only and is unrelated to any Google password. Later sign-ins use first name, last name, and PIN.

## Sign-up

A first sign-in creates the member, but an admin has to approve them. Until then they can see nothing.

To approve someone, set `is_active` to `TRUE` on their Role row. The member then signs in again. The change takes effect within the cache time, 60 seconds by default.

- Google sign-in with an email that is not on the Role tab returns `needsSignup` and a sign-up token. The token is signed by the Worker, holds the verified email, and expires after 10 minutes.
- Sign-up without Google starts from the login screen.

The sign-up form follows [001-profile.md](001-profile.md):

- First name and last name are required and are written to the Role tab. After Google sign-in both fields are prefilled from the Google profile (`given_name`, `family_name`) and can be edited.
- Gender, then part. Brother chooses Tenor or Bass. Sister chooses Soprano or Alto. Changing gender clears a part that is no longer allowed.
- After Google sign-in the form asks for a preferred name: the name the member wants to be called. It is optional. An empty preferred name falls back to the first name.
- Without Google the form asks for a PIN and a PIN confirmation.

A new row gets the next `member_id`, `role` `MEMBER`, and `is_active` `FALSE`. No session is set, and the app says that the admin needs to approve them. Sign-up cannot choose any other role. A sign-up whose first and last name already match a row is refused instead of overwriting that row.

## Roles

Roles live in the Role tab `role` column as a comma-separated list, for example `MEMBER, PART_LEADER`. A member can hold several.

| Role | Meaning |
| --- | --- |
| `ADMIN` | Runs the app and manages members |
| `PART_LEADER` | Leads a part |
| `ACCOUNTANT` | Handles fines and money |
| `MEMBER` | Every choir member |

Admins add or remove roles by editing the sheet. Only `is_active` `TRUE` lets someone in. Any other value, including an empty cell, blocks sign-in and ends a session that is already open. An admin's first row needs `role` `ADMIN` and `is_active` `TRUE` typed into the sheet.

## Role tab

Columns: `member_id`, `first_name`, `last_name`, `preferred_name`, `gender`, `part`, `role`, `email`, `auth_code`, `is_active`.

- `email` is set by Google sign-up and empty for PIN members.
- `auth_code` holds a salted PBKDF2 hash of the PIN, never the PIN itself. It is empty for Google members. See [011-auth-code.md](011-auth-code.md).
- Sign-up adds any missing column header to the end of the header row before appending the new row. The live `fist_name` header is still read as the first name.
- Existing rows may be cleared when this feature ships.

## Session

After a successful sign-in the Worker sets a `choir_session` cookie. The cookie works like a pass:

- It holds `memberId` and an expiry 90 days ahead. It does not hold roles.
- It is signed with HMAC using the `SESSION_SECRET` Worker secret. A cookie whose contents were edited, for example to change the member, fails the signature check and is rejected.
- It is `HttpOnly` and `SameSite=Lax`, so page scripts cannot read it. Over HTTPS it is also `Secure`. Local development over plain HTTP leaves `Secure` off.
- The browser sends it with every `/api` request. The member stays signed in across reloads and app restarts until it expires or they log out.

Every `/api` request looks the member up in the Role tab, so a changed role or `is_active` takes effect within the cache time. `GET /api/me` also reissues the cookie.

## API

The Node API and the Worker share this logic from `apps/api/src/accounts.ts`.

- `GET /api/auth/settings`: returns `{ googleClientId }` so the web app can draw the Google button without a build variable.
- `POST /api/auth/google` with `{ credential }`: sets the session for a known email. Otherwise returns `{ needsSignup, signupToken, firstName, lastName }`.
- `POST /api/auth/pin` with `{ firstName, lastName, pin }`: sets the session when the PIN matches. See [011-auth-code.md](011-auth-code.md) for hashing, lockout, and reset.
- `POST /api/auth/signup` with the profile fields and either `signupToken` or `pin`: appends the Role row and returns `{ pending: true }`. It sets no session.
- `POST /api/auth/logout`: clears the cookie.
- `GET /api/me`: returns `memberId`, names, `preferredName`, `gender`, `part`, and `roles`, or `401`.

Data routes (`/api/home`, `/api/songs`, `/api/orchestra`, `/api/services`, `/api/notices`) return `401` without a session. `/api/spreadsheet` requires `ADMIN`. Data limited to a role, such as fines for `ACCOUNTANT`, is filtered in the Worker, not only hidden in the screen.

## Web app

- With no session, the app shows the login screen: a Google button, the PIN form, and a link to sign up without Google.
- After `needsSignup`, the app shows the sign-up form.
- With a session, the app shows home. Greetings use the preferred name, or the first name when it is empty.
- `hasRole(me, role)` lets screens show role-specific notices and controls.

## Configuration

| Name | Where | Purpose |
| --- | --- | --- |
| `SESSION_SECRET` | Worker secret, `apps/api/.env` locally | Signs session cookies and sign-up tokens |
| `GOOGLE_CLIENT_ID` | Worker variable, `apps/api/.env` locally | Client id for the Google button and expected `aud` of Google ID tokens |
| `PIN_PEPPER` | Worker secret, `apps/api/.env` locally | Mixed into PIN hashes. Changing it invalidates every PIN |

The OAuth client is a Web client in Google Cloud Console. Its authorised JavaScript origins list `http://localhost:5173` and the hosted domain.

## Gaps

- Anyone with the URL can send a sign-up, so unwanted rows can appear in the Role tab. They have no access. Delete them.
- No screen differs by role yet. `hasRole` is in place for that work.

## Open questions

- Should PIN sign-up also ask for a preferred name?
- Which notices and screens differ by role?

## Acceptance

- AC-013-01: Google sign-in with a known email sets a session and opens home.
- AC-013-02: Google sign-in with an unknown email shows the sign-up form with first and last name prefilled.
- AC-013-03: The sign-up form offers Tenor or Bass for Brother, and Soprano or Alto for Sister.
- AC-013-04: Sign-up appends one Role row with first name, last name, gender, part, `role` `MEMBER`, and `is_active` `FALSE`.
- AC-013-05: Google sign-up stores `email` and the optional `preferred_name`. An empty preferred name greets the member by first name.
- AC-013-06: PIN sign-up stores a hash in `auth_code`. The sheet never contains the PIN.
- AC-013-07: First name, last name, and the correct PIN sign in. A wrong PIN is refused.
- AC-013-08: A sign-up that matches an existing first and last name is refused.
- AC-013-09: Reloading the app keeps the member signed in. Logout returns to the login screen.
- AC-013-10: An edited session cookie is rejected.
- AC-013-11: A role added or removed in the sheet applies to the next request after the cache expires.
- AC-013-12: A row with `is_active` `FALSE` cannot sign in, and an existing session ends on the next request.
- AC-013-13: Data routes return `401` without a session, and `/api/spreadsheet` returns `403` without `ADMIN`.
- AC-013-14: A new sign-up sees no choir data until an admin sets `is_active` to `TRUE`.
- AC-013-15: A name that starts with `=` is stored as text.
