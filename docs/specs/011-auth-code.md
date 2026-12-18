# 011 Auth code

Status: Skeleton

## Purpose

The Role tab already has an `auth_code` column. The app does not read or write it.

## Known notes

- Existing rows may already contain a code.
- A new profile row leaves `auth_code` empty.
- The welcome form does not ask for a code.
- There is no login that checks a code.

## Open questions

- Is the code a shared choir code, or one code per member?
- Should a new row receive a generated code?
- What happens when two rows share the same code?

## Acceptance

These checks describe the current gap. The login behaviour is not decided.

- AC-011-01: The Role tab can store an `auth_code` value.
- AC-011-02: The current app does not ask for or check an auth code.
- AC-011-03: A new profile row leaves `auth_code` empty.
