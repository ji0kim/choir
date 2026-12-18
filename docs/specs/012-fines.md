# 012 Fines

Status: Skeleton

## Purpose

The spreadsheet has a Fines tab. No screen or API route reads it.

## Known sheet notes

Fines columns: `Name`, `Date`, `Reason`, `Amount`.

A sample row uses a member name, a date such as `06 Sep`, a reason such as `Late`, and an amount such as `£2`.

## Open questions

- Who can see fines: every member, or only the person named on the row?
- Should home, a separate page, or neither show the list?
- Are amounts summed per person?

## Acceptance

These checks describe the sheet as it exists. The screen is not built.

- AC-012-01: The Fines tab has `Name`, `Date`, `Reason`, and `Amount` columns.
- AC-012-02: No current screen or API route reads the Fines tab.
