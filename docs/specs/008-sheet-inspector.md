# 008 Sheet inspector

Status: Implemented

## Purpose

Show the spreadsheet as the API read it, so a tab or column can be checked without opening Google Sheets.

## Screen

`/sheet` loads `GET /api/spreadsheet`. Only an `ADMIN` can open it.

- The page title is the spreadsheet title, or `Sheet`.
- Each visible tab is a tab button. The selected tab is stored in the `tab` query parameter.
- The selected tab renders as a table of its columns and rows.
- Role, Fines, and unknown tabs are not listed. See [007-sheet-data.md](007-sheet-data.md).
- An empty tab shows `This tab is empty.`
- The page shows when the spreadsheet was fetched.

The bottom bar does not include this page. The route stays reachable by URL.

## Acceptance

- AC-008-01: Every visible tab returned by the API can be selected.
- AC-008-02: The selected tab is stored in the `tab` query parameter.
- AC-008-03: The table shows the header names and cell text from that tab.
- AC-008-04: An empty tab shows `This tab is empty.`
- AC-008-05: The page shows when the spreadsheet was fetched.
