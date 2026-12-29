# 011 Auth code

Status: Implemented

## Purpose

`auth_code` holds the personal PIN for members who sign in without Google. The PIN is a password for this app only. It is not related to a Google password. Login and sign-up are described in [013-login-roles.md](013-login-roles.md).

## Behaviour

- A member without a Google account chooses a 4 to 6 digit PIN at sign-up and enters it twice.
- The API stores `pbkdf2$<iterations>$<salt>$<hash>` in `auth_code`. The sheet never holds the PIN itself.
- Before PBKDF2 (SHA-256, 100,000 iterations, a random 16-byte salt per member), the PIN is mixed with `PIN_PEPPER` using HMAC. `PIN_PEPPER` lives only in the server, so a copy of the sheet alone cannot be used to test guesses. Changing `PIN_PEPPER` invalidates every PIN.
- Sign-in uses first name, last name, and PIN. First and last name are unique on the Role tab, so they pick one row. A wrong name and a wrong PIN give the same message.
- Five wrong PINs for one name lock PIN sign-in for that name for 15 minutes. The count is kept in memory per running server, so a Worker spread over several instances may allow a few more tries.
- Google members leave `auth_code` empty. A PIN sign-in on a Google row is refused.

## Reset

A member who forgets the PIN asks an admin. The admin types a temporary PIN, such as `4821`, that does not start with 0 (the sheet would drop it) into `auth_code` and tells the member. Any value that is not a `pbkdf2$` hash is treated as a temporary PIN. After the first sign-in with it, the API replaces it with a hash.

A row with an empty `auth_code` and no email cannot sign in with a PIN until an admin sets a temporary PIN.

## Gaps

- A member cannot change their own PIN. A temporary PIN stays as their PIN after the first sign-in.

## Acceptance

- AC-011-01: PIN sign-up writes a hash to `auth_code`, never the PIN.
- AC-011-02: The correct PIN signs in. A wrong PIN is refused.
- AC-011-03: A Google sign-up leaves `auth_code` empty.
- AC-011-04: A temporary PIN typed into `auth_code` signs in once and is then replaced by a hash.
- AC-011-05: The sixth try after five wrong PINs for a name is refused for 15 minutes.
- AC-011-06: A hash made with one `PIN_PEPPER` does not verify with another.
