# 005 Schedule

Status: Implemented

## Purpose

Show the service schedule from the sheet as a table.

## Sheet

Schedule tab, also matched as `service`, `services`, or `예배`. Required column: `Date`. Every other column is shown as a table column, in sheet order.

A row whose date cannot be parsed is omitted. Rows are sorted by date, earliest first.

## Screen

`/schedule` shows a `Date` column formatted as `13 Dec`, then the remaining sheet columns. An empty or missing schedule shows `No services scheduled.`

The bottom bar does not include Schedule. The route stays reachable by URL.

## API

`GET /api/services` returns `{ columns, items: [{ date, values }] }`. A missing tab returns empty columns and items.

## Acceptance

- AC-005-01: Parsed schedule rows appear in date order, earliest first.
- AC-005-02: Sheet columns other than Date appear as table headers.
- AC-005-03: A row whose date cannot be parsed is omitted.
- AC-005-04: An empty or missing schedule shows `No services scheduled.`
