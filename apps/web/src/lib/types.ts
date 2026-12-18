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

export type SheetTab = {
  name: string
  columns: string[]
  rows: Record<string, string>[]
  links: Record<string, string>[]
}

export type Spreadsheet = {
  title: string
  tabs: SheetTab[]
  fetchedAt: string
}
