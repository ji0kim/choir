# 003 Hymn card

Status: Partial

## Purpose

The main home card is the hymn card. It shows this week's choir hymn, the matched Songs materials, and this week's orchestra hymns.

## Sheet

**Songs** tab. Add `song_id`. Each Songs row has a stable id. Other song columns stay as in [004-songs.md](004-songs.md).

**Choir** tab. Columns are `date`, `song_id`, and `sing_by`. The hymn card finds the Songs row with the same id and uses that row's `hymn_name` and `hymn_number`. `sing_by` is the name shown on the card for who sings the choir hymn.

Until a Choir row has `song_id`, the card may match Songs by hymn name so an existing title such as `Amazing Grace` still resolves. When a Songs row matches, the card uses the Songs title and number. Otherwise it uses the Choir `hymn_name` and `hymn_number` when those columns are still present.

**Orchestra** tab. One row per Sunday. This list is separate from Songs. The hymn card does not look up orchestra hymns in Songs.

- `Date`, `Lead_by`
- `1_opening_hymn_number`, `1_opening_hymn_title_eng`, `1_opening_hymn_title_kor`
- `2_opening_hymn_number`, `2_opening_hymn_title_eng`, `2_opening_hymn_title_kor`
- `closing_hymn_number`, `closing_hymn_title`

A slot with no number and no title is omitted. The older one-hymn-per-row layout still loads.

## Card

- The top of the card has a `Sunday Hymn` heading. The top right of that heading shows a read-only pill with the Choir `sing_by` name. Members do not change this value; it follows the Choir tab. The choir hymn number and name appear under that heading.
- When `sing_by` is empty, the pill is omitted.
- There is no part filter on the card.
- When the matched Songs row has `SheetMusic`, the `Sunday Hymn` section shows a `Sheet music` button that opens that link.
- When the matched Songs row has `Lyrics`, the `Sunday Hymn` section shows a `Lyrics` button that opens the song page.
- A missing `SheetMusic` or `Lyrics` value omits that button. When the Songs row has no materials, the card shows only the hymn number and name.
- Practice part links still appear when those cells have a URL.
- There is no `View rehearsal` control.
- Orchestra hymns for the selected Sunday appear on the same card under a `Starting Hymn` heading. The top right of that heading shows a read-only pill with the Orchestra `Lead_by` name. When `Lead_by` is empty, the pill is omitted.
- Opening hymns are grouped under one `Opening` label at the top left. Closing hymns are grouped under one `Closing` label at the top left. Hymn rows do not repeat those labels.
- Each orchestra hymn shows the number, then the English title first and the Korean title as the second line. If only one title exists, the card shows that title.
- The date line follows the date of the service shown. See [002-home.md](002-home.md).
- Markup and styles use hymn-card names.

Home still chooses the first choir date and orchestra date on or after today. See [002-home.md](002-home.md).

## Acceptance

- AC-003-01: The home card shows a `Sunday Hymn` heading and this week's choir hymn number and name.
- AC-003-02: The same card lists this week's orchestra hymns from the Sunday row.
- AC-003-03: A hymn slot with no number and no title is omitted.
- AC-003-04: The card has no `View rehearsal` control.
- AC-003-05: For a service on the same day the date line reads `Today`.
- AC-003-06: For a service on the next day the date line reads `Tomorrow`.
- AC-003-07: From Monday to Friday, a service on the coming Sunday reads `This Sunday`. A later service shows its date.
- AC-003-08: When the matched Songs row has `SheetMusic`, `Sunday Hymn` shows a `Sheet music` button. When it has `Lyrics`, `Sunday Hymn` shows a `Lyrics` button. A missing value omits that button.
- AC-003-09: When no Songs row matches, the card still shows the choir hymn name when the Choir tab has one.
- AC-003-10: Orchestra hymns are not looked up in the Songs tab.
- AC-003-11: The top right of the `Sunday Hymn` heading shows the Choir `sing_by` name and has no part select.
- AC-003-12: The card shows a `Starting Hymn` heading and the Orchestra `Lead_by` name.
- AC-003-13: Orchestra hymns show the English title first.
- AC-003-14: `Opening` and `Closing` each appear once for their group, not on every hymn row.
