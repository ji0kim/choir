import type { SheetTab, Spreadsheet } from './sheets.ts'

export type SongPart = {
  name: string
  url: string
}

export type Song = {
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
}

export type OrchestraWeek = {
  date: string
  leader: string | null
  hymns: OrchestraHymn[]
}

export type Home = {
  currentPraise: Song | null
  nextPraise: Song | null
  orchestra: OrchestraWeek | null
  upcomingServices: ServiceSchedule
  notices: Notice[]
  fetchedAt: string
}

// All names are matched after normalize(), so 'Sheet Music', 'sheet_music'
// and 'SheetMusic' are all 'sheetmusic'.
const TAB_NAMES = {
  home: ['home', '홈'],
  songs: ['songs', 'song', '찬양', '곡'],
  orchestra: ['orchestra', '오케스트라'],
  schedule: ['schedule', 'service', 'services', '예배'],
  notices: ['notices', 'notice', 'updates', '공지'],
}

const COLUMN_NAMES = {
  section: ['section', 'key', '항목'],
  value: ['value', '값'],
  song: ['song', 'title', 'songname', 'hymnname', '곡명', '제목'],
  sheetMusic: ['sheetmusic', 'score', '악보'],
  lyrics: ['lyrics', '가사'],
  date: ['date', '날짜'],
  hymnNumber: ['hymnnumber', 'hymnno', 'number', '번호', '장'],
  nameKor: ['hymnnamekor', 'namekor', 'korean', '한글'],
  nameEng: ['hymnnameeng', 'nameeng', 'english', '영문'],
  leader: ['leader', '인도자', '인도'],
  notice: ['notice', 'title', '공지', '제목'],
  content: ['content', 'details', '내용'],
}

const HOME_SECTIONS = {
  currentPraise: ['currentpraise', 'thisweekpraise', '이번주찬양'],
  nextPraise: ['nextpraise', 'nextweekpraise', '다음주찬양'],
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

function normalize(name: string) {
  return name.toLowerCase().replace(/[\s_-]+/g, '')
}

function findTab(sheet: Spreadsheet, key: keyof typeof TAB_NAMES, required: true): SheetTab
function findTab(sheet: Spreadsheet, key: keyof typeof TAB_NAMES, required: false): SheetTab | undefined
function findTab(sheet: Spreadsheet, key: keyof typeof TAB_NAMES, required: boolean) {
  const tab = sheet.tabs.find((t) => TAB_NAMES[key].includes(normalize(t.name)))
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

function songsFromTab(tab: SheetTab): Song[] {
  const songColumn = findColumn(tab, 'song', true)
  const sheetMusicColumn = findColumn(tab, 'sheetMusic', false)
  const lyricsColumn = findColumn(tab, 'lyrics', false)
  // Every other column that holds a link (Soprano, Alto, Piano, ...) is a practice part.
  const partColumns = tab.columns.filter(
    (c) => c !== songColumn && c !== sheetMusicColumn && c !== lyricsColumn,
  )

  return tab.rows
    .map((row, i) => {
      const links = tab.links[i]
      return {
        title: row[songColumn],
        sheetMusic: (sheetMusicColumn && links[sheetMusicColumn]) || null,
        parts: partColumns.flatMap((name) => (links[name] ? [{ name, url: links[name] }] : [])),
        lyrics: cell(row, lyricsColumn),
      }
    })
    .filter((song) => song.title !== '')
}

export function getSongs(sheet: Spreadsheet): Song[] {
  return songsFromTab(findTab(sheet, 'songs', true))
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
  const numberColumn = findColumn(tab, 'hymnNumber', false)
  const korColumn = findColumn(tab, 'nameKor', false)
  const engColumn = findColumn(tab, 'nameEng', false)
  const leaderColumn = findColumn(tab, 'leader', false)

  const weeks = new Map<string, { leaders: Set<string>; hymns: OrchestraHymn[] }>()
  for (const row of tab.rows) {
    const date = parseDate(row[dateColumn], today)
    const hymn = {
      number: cell(row, numberColumn),
      nameKor: cell(row, korColumn),
      nameEng: cell(row, engColumn),
    }
    if (!date || !(hymn.number || hymn.nameKor || hymn.nameEng)) continue

    const week = weeks.get(date) ?? { leaders: new Set(), hymns: [] }
    const leader = cell(row, leaderColumn)
    if (leader) week.leaders.add(leader)
    week.hymns.push(hymn)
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

// The Home tab names the current and next praise by song title; the details
// come from the Songs tab. A title missing from Songs is still shown on its own.
function getHomeSections(sheet: Spreadsheet) {
  const tab = findTab(sheet, 'home', false)
  const sections = new Map<string, string>()
  if (!tab) return sections

  const sectionColumn = findColumn(tab, 'section', true)
  const valueColumn = findColumn(tab, 'value', true)
  for (const row of tab.rows) {
    if (row[valueColumn]) sections.set(normalize(row[sectionColumn]), row[valueColumn])
  }
  return sections
}

// Orchestra and schedule show the first date on or after today, so the coming
// Sunday's entries stay up through that Sunday and switch on Monday.
export function getHome(sheet: Spreadsheet, today = londonToday()): Home {
  const songsTab = findTab(sheet, 'songs', false)
  const songs = songsTab ? songsFromTab(songsTab) : []
  const sections = getHomeSections(sheet)
  const services = getServices(sheet)

  const praise = (key: keyof typeof HOME_SECTIONS): Song | null => {
    const title = HOME_SECTIONS[key].map((name) => sections.get(name)).find(Boolean)
    if (!title) return null
    return (
      songs.find((song) => normalize(song.title) === normalize(title)) ?? {
        title,
        sheetMusic: null,
        parts: [],
        lyrics: null,
      }
    )
  }

  return {
    currentPraise: praise('currentPraise'),
    nextPraise: praise('nextPraise'),
    orchestra: getOrchestra(sheet, today).find((week) => week.date >= today) ?? null,
    upcomingServices: {
      columns: services.columns,
      items: services.items.filter((item) => item.date >= today).slice(0, 4),
    },
    notices: getNotices(sheet).slice(0, 3),
    fetchedAt: sheet.fetchedAt,
  }
}
