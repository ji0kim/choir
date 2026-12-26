# 001 Profile

Status: Partial

## Purpose

The profile records who the member is, so screens can greet them and a later notification can address that person. The profile form is the sign-up step of [013-login-roles.md](013-login-roles.md). It opens after a first Google sign-in whose email is not on the Role tab.

## Form

Required fields:

- First name, prefilled from the Google profile
- Last name, prefilled from the Google profile
- Gender: `Sister` or `Brother`
- Part: `Soprano` and `Alto` for Sister; `Tenor` and `Bass` for Brother

Optional field:

- Preferred name: "Is there a name you'd like to be called?" An empty value greets the member by first name.

Changing gender clears a part that is no longer allowed. Part stays disabled until a gender is chosen. Continue stays disabled until the save finishes. A failed save shows the API error and keeps the form open. `Back to sign in` returns to the login screen.

## Sheet write

`POST /api/auth/signup` appends one Role row. See [013-login-roles.md](013-login-roles.md) for the columns.

- A new row gets the next `member_id` (`M001`, `M002`, ...), `role` `MEMBER`, and `is_active` `TRUE`.
- A first and last name that already match a row, ignoring case, is refused. The existing row is not changed.
- Missing column headers are added to the end of the header row. The live `fist_name` header is still read as the first name.
- `auth_code` is left empty for Google members. See [011-auth-code.md](011-auth-code.md).

## Gaps

- The service account must be an Editor to save a profile. Viewer access can read the sheet and cannot write.
- A member cannot edit their profile after sign-up. An admin edits the Role row.
- PIN sign-up without Google is not built yet.

## Acceptance

- AC-001-01: A new member creates one Role row with the next member id.
- AC-001-02: A sign-up with an existing first and last name is refused and the row is unchanged.
- AC-001-03: Sister cannot submit Tenor or Bass.
- AC-001-04: Brother cannot submit Soprano or Alto.
- AC-001-05: A failed save shows the API error and keeps the form open.
- AC-001-06: An empty preferred name greets the member by first name.
