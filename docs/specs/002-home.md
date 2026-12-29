# 002 Home

Status: Partial

## Purpose

After a visit starts, the home screen shows this week's choir hymn and this week's orchestra hymns on the hymn card.

## Current behaviour

- Eyebrow: `The choir room`
- Greeting: `Hi` plus the current first name. While the profile form is skipped, that name is `there`.
- The date line names the day of the service on the card: `Today`, `Tomorrow`, or `This Sunday`, using `Europe/London`. A later date, or a midweek service, is written out, such as `Sunday 10 Jan 2027`. The choir date is used first, then the orchestra date. When the two differ, `Starting Hymn` shows its own date.
- `Music library` opens `/songs`.
- The hymn card shows the choir hymn for the first Choir row on or after today. Details are in [003-hymn-card.md](003-hymn-card.md).
- The choir hymn joins Songs by `song_id`, then by name if the Choir row has no id. The card uses the Songs `hymn_name` and `hymn_number`. `Sunday Hymn` shows a `Sheet music` button when the Songs row has `SheetMusic`, and a `Lyrics` button when it has `Lyrics`. A missing value omits that button.
- There is no `View rehearsal` control.
- The hymn card lists every orchestra hymn for the selected date. There is no part filter.
- Orchestra hymns come from the Orchestra tab only. They are not looked up in Songs.
- Empty choir data shows `No choir praise scheduled.` Empty orchestra data shows `No orchestra hymns.`
- The bottom bar has `Overview` only, pointing at `/`.

Choir and orchestra both use the first date on or after today in `Europe/London`, so a Sunday stays up through that Sunday and changes on Monday.

## API

`GET /api/home` returns `{ choir, orchestra, fetchedAt }`.

Choir is `{ date, number, name, songId, song, singBy }`. `song` is the matched Songs row, or `null`. `singBy` is the Choir `sing_by` name, or `null`. Orchestra is `{ date, leader, hymns }` where each hymn is `{ number, nameKor, nameEng, part, role }`.

## Gaps

- Until a Choir row has `song_id`, the card matches Songs by hymn name.
- The live Role and profile gaps are outside this screen. See [001-profile.md](001-profile.md).

## Acceptance

- AC-002-01: A Choir row on or after today appears on the hymn card.
- AC-002-02: Orchestra hymns for the selected date appear under the choir hymn.
- AC-002-03: The hymn card lists every orchestra hymn for that date.
- AC-002-04: Empty choir data shows `No choir praise scheduled.`
- AC-002-05: Empty orchestra data shows `No orchestra hymns.`
- AC-002-06: `Music library` opens the songs list.
- AC-002-07: The bottom bar shows `Overview` and opens home.
- AC-002-08: The date line uses `Today`, `Tomorrow`, or `This Sunday`.
