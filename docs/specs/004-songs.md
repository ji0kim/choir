# 004 Songs

Status: Implemented

## Purpose

Members can open the music library, read a song, and follow Drive links for sheet music and practice parts. The hymn card also uses this tab to show this week's choir song materials.

## Sheet

Songs tab. Required column: `Song` (also `title`, `song name`, `hymn name`, `곡명`, `제목`).

`song_id` is the stable id used by the Choir tab and the hymn card. A row may omit it until the column is added.

Optional columns:

- `hymn_number`
- `SheetMusic` or `Score`: a link
- `Lyrics`
- Any other column whose cell is a link, such as `Soprano`, `Alto`, `Tenor`, `Bass`, or `Piano`, is a practice part

`song_id` and `hymn_number` are not practice parts. A row with an empty song title is omitted. A part cell with no `http` or `https` link is omitted.

Orchestra hymns are a separate list and are not stored on this tab.

## Screens

- Home links to the library with `Music library`.
- `/songs` lists each song title and a short materials line: sheet music, part count, lyrics, or `No materials yet`.
- `/songs/:title` shows the song title, link buttons, and lyrics. Lyrics keep their line breaks.
- Link buttons open in a new tab.
- An unknown title shows `This song isn't in the Songs tab.`
- An empty Songs tab shows `No songs yet.`
- The hymn card shows `Sheet music` and `Lyrics` buttons when the matched Songs row has those values. See [003-hymn-card.md](003-hymn-card.md).

The bottom bar does not include Songs. The route stays reachable from the home library link and by URL.

## API

`GET /api/songs` returns `{ id, title, sheetMusic, parts: [{ name, url }], lyrics }[]`. `id` is the `song_id` value, or `null` when the column is missing.

## Acceptance

- AC-004-01: Each Songs row with a title appears in the list.
- AC-004-02: A sheet-music link opens the stored URL.
- AC-004-03: Each part link opens the stored URL.
- AC-004-04: Lyrics render on the song page when the cell has text.
- AC-004-05: An unknown song title shows `This song isn't in the Songs tab.`
- AC-004-06: An empty Songs tab shows `No songs yet.`
- AC-004-07: A `song_id` value is returned as the song id and is not treated as a part link.
