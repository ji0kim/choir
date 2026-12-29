import type { SheetTab, Spreadsheet } from './sheets.ts'

export type SongPart = {
  name: string
  url: string
}

export type Song = {
  id: string | null
  title: string
  sheetMusic: string | null
  parts: SongPart[]
  lyrics: string | null
}

export type ServiceSchedule = {
  columns: string[]
  items: { date: string; values: Record<string, string> }[]
}

export type Notice = {
  date: string | null
  title: string
  content: string
}

export type OrchestraHymn = {
  number: string | null
  nameKor: string | null
  nameEng: string | null
  part: string | null
  role: 'Opening' | 'Closing' | null
}

export type ChoirPraise = {
  date: string
  number: string | null
  name: string
  songId: string | null
  song: Song | null
  singBy: string | null
}

export type OrchestraWeek = {
  date: string
  leader: string | null
  hymns: OrchestraHymn[]
}

export type Home = {
  choir: ChoirPraise | null
  orchestra: OrchestraWeek | null
  fetchedAt: string
}

// All names are matched after normalize(), so 'Sheet Music', 'sheet_music'
// and 'SheetMusic' are all 'sheetmusic'.
const TAB_NAMES = {
  choir: ['choir', '찬양대'],
  songs: ['songs', 'song', '찬양', '곡'],
  orchestra: ['orchestra', '오케스트라'],
  schedule: ['schedule', 'service', 'services', '예배'],
  notices: ['notices', 'notice', 'updates', '공지'],
}

const COLUMN_NAMES = {
  section: ['section', 'key', '항목'],
  value: ['value', '값'],
  song: ['song', 'title', 'songname', 'hymnname', '곡명', '제목'],
  songId: ['songid', 'id'],
  sheetMusic: ['sheetmusic', 'score', '악보'],
  lyrics: ['lyrics', '가사'],
  date: ['date', '날짜'],
  hymnNumber: ['hymnnumber', 'hymnno', 'number', '번호', '장'],
  nameKor: ['hymnnamekor', 'namekor', 'korean', '한글'],
  nameEng: ['hymnnameeng', 'nameeng', 'english', '영문'],
  leader: ['leader', 'leadby', '인도자', '인도'],
  singBy: ['singby', 'sungby'],
  part: ['part', '파트'],
  notice: ['notice', 'title', '공지', '제목'],
  content: ['content', 'details', '내용'],
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

function normalize(name: string) {
  return name.toLowerCase().replace(/[\s_-]+/g, '')
}

// The sheet also holds member details, auth codes and fines. Only the tabs the
// app shows may leave the server, so a new tab stays private until it is added
// to TAB_NAMES.
export function getPublicSpreadsheet(sheet: Spreadsheet): Spreadsheet {
  const shown = Object.values(TAB_NAMES).flat()
  return { ...sheet, tabs: sheet.tabs.filter((tab) => !tab.hidden && shown.includes(normalize(tab.name))) }
}

function findTab(sheet: Spreadsheet, key: keyof typeof TAB_NAMES, required: true): SheetTab
function findTab(sheet: Spreadsheet, key: keyof typeof TAB_NAMES, required: false): SheetTab | undefined
function findTab(sheet: Spreadsheet, key: keyof typeof TAB_NAMES, required: boolean) {
  const tab = sheet.tabs.find((t) => !t.hidden && TAB_NAMES[key].includes(normalize(t.name)))
  if (!tab && required) {
    throw new Error(`시트에 '${TAB_NAMES[key].join("' 또는 '")}' 탭이 없습니다.`)
  }
  return tab
}

function findColumn(tab: SheetTab, key: keyof typeof COLUMN_NAMES, required: true): string
function findColumn(tab: SheetTab, key: keyof typeof COLUMN_NAMES, required: false): string | undefined
function findColumn(tab: SheetTab, key: keyof typeof COLUMN_NAMES, required: boolean) {
  const column = tab.columns.find((c) => COLUMN_NAMES[key].includes(normalize(c)))
  if (!column && required) {
    throw new Error(
      `'${tab.name}' 탭에 '${COLUMN_NAMES[key].join("' 또는 '")}' 컬럼이 없습니다.`,
    )
  }
  return column
}

function cell(row: Record<string, string>, column: string | undefined) {
  return (column && row[column]) || null
}

function isoDate(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return date.toISOString().slice(0, 10)
}

// Accepts the formats Sheets commonly displays: 2026-12-06, 2026. 12. 6.,
// 6/12/2026 (UK day-first), 6 Dec 2026, 06-Dec-2026, Dec 6, 2026, with an
// optional weekday. Dates without a year (06-Dec, Dec 6) get the year that
// puts them closest to `today`.
export function parseDate(value: string, today = londonToday()): string | null {
  const text = value
    .trim()
    .replace(/^[a-z]+day,?\s+/i, '')
    .replace(/\s*\([^)]*\)$/, '')

  let m = text.match(/^(\d{4})\s*[-./]\s*(\d{1,2})\s*[-./]\s*(\d{1,2})\.?$/)
  if (m) return isoDate(+m[1], +m[2], +m[3])

  m = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (m) return isoDate(+m[3], +m[2], +m[1])

  m = text.match(/^(\d{1,2})[\s-]+([a-z]+)\.?,?[\s-]+(\d{4})$/i)
  if (m) return monthName(m[2], +m[1], +m[3])

  m = text.match(/^([a-z]+)\.?[\s-]+(\d{1,2}),?[\s-]+(\d{4})$/i)
  if (m) return monthName(m[1], +m[2], +m[3])

  m = text.match(/^(\d{1,2})[\s-]+([a-z]+)\.?$/i)
  if (m) return nearestYear(m[2], +m[1], today)

  m = text.match(/^([a-z]+)\.?[\s-]+(\d{1,2})$/i)
  if (m) return nearestYear(m[1], +m[2], today)

  return null
}

function monthName(name: string, day: number, year: number) {
  const month = MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1
  return month ? isoDate(year, month, day) : null
}

function nearestYear(name: string, day: number, today: string) {
  const year = Number(today.slice(0, 4))
  const distance = (iso: string) => Math.abs(Date.parse(iso) - Date.parse(today))
  return [year - 1, year, year + 1]
    .map((y) => monthName(name, day, y))
    .filter((iso): iso is string => iso !== null)
    .sort((a, b) => distance(a) - distance(b))[0] ?? null
}

export function londonToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date())
}

type CatalogSong = Song & { number: string | null }

function hymnNumberValue(value: string | null) {
  return !value || value === '-' ? null : value
}

function publicSong(song: CatalogSong): Song {
  return {
    id: song.id,
    title: song.title,
    sheetMusic: song.sheetMusic,
    parts: song.parts,
    lyrics: song.lyrics,
  }
}

function songsFromTab(tab: SheetTab): CatalogSong[] {
  const songColumn = findColumn(tab, 'song', true)
  const songIdColumn = findColumn(tab, 'songId', false)
  const numberColumn = findColumn(tab, 'hymnNumber', false)
  const sheetMusicColumn = findColumn(tab, 'sheetMusic', false)
  const lyricsColumn = findColumn(tab, 'lyrics', false)
  // Every other column that holds a link (Soprano, Alto, Piano, ...) is a practice part.
  const partColumns = tab.columns.filter(
    (c) =>
      c !== songColumn &&
      c !== songIdColumn &&
      c !== numberColumn &&
      c !== sheetMusicColumn &&
      c !== lyricsColumn,
  )

  return tab.rows
    .map((row, i) => {
      const links = tab.links[i]
      return {
        id: cell(row, songIdColumn),
        title: row[songColumn],
        number: hymnNumberValue(cell(row, numberColumn)),
        sheetMusic: (sheetMusicColumn && links[sheetMusicColumn]) || null,
        parts: partColumns.flatMap((name) => (links[name] ? [{ name, url: links[name] }] : [])),
        lyrics: cell(row, lyricsColumn),
      }
    })
    .filter((song) => song.title !== '')
}

function findSong(songs: CatalogSong[], songId: string | null, name: string) {
  if (songId) {
    const byId = songs.find((song) => song.id === songId)
    if (byId) return byId
  }
  if (!name) return null
  return songs.find((song) => normalize(song.title) === normalize(name)) ?? null
}

function columnByNames(tab: SheetTab, names: string[]) {
  return tab.columns.find((column) => names.includes(normalize(column)))
}

function hymnFromSlot(
  row: Record<string, string>,
  numberColumn: string | undefined,
  engColumn: string | undefined,
  korColumn: string | undefined,
  titleColumn: string | undefined,
  role: OrchestraHymn['role'],
): OrchestraHymn | null {
  const hymn = {
    number: cell(row, numberColumn),
    nameKor: cell(row, korColumn),
    nameEng: cell(row, engColumn) ?? cell(row, titleColumn),
    part: null,
    role,
  }
  return hymn.number || hymn.nameKor || hymn.nameEng ? hymn : null
}

export function getSongs(sheet: Spreadsheet): Song[] {
  return songsFromTab(findTab(sheet, 'songs', true)).map(publicSong)
}

export function getServices(sheet: Spreadsheet): ServiceSchedule {
  const tab = findTab(sheet, 'schedule', false)
  if (!tab) return { columns: [], items: [] }

  const dateColumn = findColumn(tab, 'date', true)
  const columns = tab.columns.filter((c) => c !== dateColumn)

  const items = tab.rows
    .map((row) => ({
      date: parseDate(row[dateColumn]),
      values: Object.fromEntries(columns.map((c) => [c, row[c]])),
    }))
    .filter((item): item is ServiceSchedule['items'][number] => item.date !== null)
    .sort((a, b) => a.date.localeCompare(b.date))

  return { columns, items }
}

export function getNotices(sheet: Spreadsheet): Notice[] {
  const tab = findTab(sheet, 'notices', false)
  if (!tab) return []

  const dateColumn = findColumn(tab, 'date', false)
  const noticeColumn = findColumn(tab, 'notice', true)
  const contentColumn = findColumn(tab, 'content', false)

  return tab.rows
    .map((row) => {
      const date = cell(row, dateColumn)
      return {
        date: date && parseDate(date),
        title: row[noticeColumn],
        content: cell(row, contentColumn) ?? '',
      }
    })
    .filter((n) => n.title !== '')
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
}

export function getOrchestra(sheet: Spreadsheet, today = londonToday()): OrchestraWeek[] {
  const tab = findTab(sheet, 'orchestra', false)
  if (!tab) return []

  const dateColumn = findColumn(tab, 'date', true)
  const leaderColumn = findColumn(tab, 'leader', false)
  const opening1Number = columnByNames(tab, ['1openinghymnnumber'])
  const wide = Boolean(opening1Number)

  const weeks = new Map<string, { leaders: Set<string>; hymns: OrchestraHymn[] }>()
  for (const row of tab.rows) {
    const date = parseDate(row[dateColumn], today)
    if (!date) continue

    const hymns = wide
      ? [
          hymnFromSlot(
            row,
            opening1Number,
            columnByNames(tab, ['1openinghymntitleeng']),
            columnByNames(tab, ['1openinghymntitlekor']),
            undefined,
            'Opening',
          ),
          hymnFromSlot(
            row,
            columnByNames(tab, ['2openinghymnnumber']),
            columnByNames(tab, ['2openinghymntitleeng']),
            columnByNames(tab, ['2openinghymntitlekor']),
            undefined,
            'Opening',
          ),
          hymnFromSlot(
            row,
            columnByNames(tab, ['closinghymnnumber']),
            undefined,
            undefined,
            columnByNames(tab, ['closinghymntitle']),
            'Closing',
          ),
        ].filter((hymn): hymn is OrchestraHymn => hymn !== null)
      : [
          hymnFromSlot(
            row,
            findColumn(tab, 'hymnNumber', false),
            findColumn(tab, 'nameEng', false),
            findColumn(tab, 'nameKor', false),
            undefined,
            null,
          ),
        ].flatMap((hymn) =>
          hymn
            ? [{ ...hymn, part: cell(row, findColumn(tab, 'part', false)) }]
            : [],
        )

    if (hymns.length === 0) continue

    const week = weeks.get(date) ?? { leaders: new Set(), hymns: [] }
    const leader = cell(row, leaderColumn)
    if (leader) week.leaders.add(leader)
    week.hymns.push(...hymns)
    weeks.set(date, week)
  }

  return [...weeks]
    .map(([date, week]) => ({
      date,
      leader: [...week.leaders].join(', ') || null,
      hymns: week.hymns,
    }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function getChoir(sheet: Spreadsheet, today = londonToday()): ChoirPraise | null {
  const tab = findTab(sheet, 'choir', false)
  if (!tab) return null

  const dateColumn = findColumn(tab, 'date', true)
  const numberColumn = findColumn(tab, 'hymnNumber', false)
  const nameColumn = findColumn(tab, 'song', false)
  const songIdColumn = findColumn(tab, 'songId', false)
  const singByColumn = findColumn(tab, 'singBy', false)
  if (!nameColumn && !songIdColumn) {
    throw new Error(
      `'${tab.name}' 탭에 'song_id' 또는 '${COLUMN_NAMES.song.join("' 또는 '")}' 컬럼이 없습니다.`,
    )
  }
  // Choir rows that only store song_id need the Songs tab for the hymn name.
  const songsTab = nameColumn ? findTab(sheet, 'songs', false) : findTab(sheet, 'songs', true)
  const songs = songsTab ? songsFromTab(songsTab) : []

  const upcoming = tab.rows
    .map((row) => ({
      date: parseDate(row[dateColumn], today),
      number: cell(row, numberColumn),
      name: cell(row, nameColumn)?.trim() ?? '',
      songId: cell(row, songIdColumn),
      singBy: cell(row, singByColumn),
    }))
    .filter(
      (
        row,
      ): row is {
        date: string
        number: string | null
        name: string
        songId: string | null
        singBy: string | null
      } => row.date !== null && (row.name !== '' || row.songId !== null),
    )
    .sort((a, b) => a.date.localeCompare(b.date))
    .find((row) => row.date >= today)

  if (!upcoming) return null
  const song = findSong(songs, upcoming.songId, upcoming.name)
  const name = song?.title || upcoming.name
  if (!name) return null
  return {
    date: upcoming.date,
    number: hymnNumberValue(song?.number || upcoming.number),
    name,
    songId: song?.id ?? upcoming.songId,
    song: song ? publicSong(song) : null,
    singBy: upcoming.singBy,
  }
}

// Choir and orchestra show the first date on or after today, so the coming
// Sunday's entries stay up through that Sunday and switch on Monday.
export function getHome(sheet: Spreadsheet, today = londonToday()): Home {
  return {
    choir: getChoir(sheet, today),
    orchestra: getOrchestra(sheet, today).find((week) => week.date >= today) ?? null,
    fetchedAt: sheet.fetchedAt,
  }
}
