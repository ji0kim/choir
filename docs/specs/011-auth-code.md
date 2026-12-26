# 011 Auth code

Status: Planned

## Purpose

`auth_code` holds the personal PIN for members who sign in without Google. The PIN is a password for this app only. It is not related to a Google password. Login and sign-up are described in [013-login-roles.md](013-login-roles.md).

## Behaviour

- A member without a Google account chooses a 4 to 6 digit PIN at sign-up and confirms it.
- The Worker stores a salted PBKDF2 hash in `auth_code`. The sheet never holds the PIN itself.
- Sign-in uses first name, last name, and PIN. First and last name are unique on the Role tab, so they pick one row.
- Google members leave `auth_code` empty.
- A member who forgets the PIN asks an admin to clear `auth_code`. The next PIN sign-in on that row sets a new PIN.

## Current code

The app does not read or write `auth_code` yet. A new profile row leaves it empty.

## Acceptance

- AC-011-01: PIN sign-up writes a hash to `auth_code`, never the PIN.
- AC-011-02: The correct PIN signs in. A wrong PIN is refused.
- AC-011-03: A Google sign-up leaves `auth_code` empty.
- AC-011-04: Clearing `auth_code` lets the member set a new PIN on the next sign-in.
