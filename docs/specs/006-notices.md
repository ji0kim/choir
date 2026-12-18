# 006 Notices

Status: Implemented

## Purpose

Show choir notices from the sheet.

## Sheet

Notices tab, also matched as `notice`, `updates`, or `공지`. Required column: `Notice` (also `title`, `공지`, `제목`).

Optional columns: `Date`, and `Content` (also `details`, `내용`).

A row with an empty notice title is omitted. Notices are sorted by date, newest first. A notice with no date sorts after dated notices.

## Screen

`/updates` lists each notice title, optional content, and a long date when the date parses. An empty or missing tab shows `No notices.`

The bottom bar does not include Updates. The route stays reachable by URL.

## API

`GET /api/notices` returns `{ date, title, content }[]`.

## Acceptance

- AC-006-01: Titled notice rows appear newest first.
- AC-006-02: Content shows when that cell is filled.
- AC-006-03: A parsed date shows on the notice.
- AC-006-04: A row with an empty notice title is omitted.
- AC-006-05: An empty or missing Notices tab shows `No notices.`
