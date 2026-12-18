import { auth, sheets, type sheets_v4 } from '@googleapis/sheets'
import { fixtureSpreadsheet } from './fixture.ts'

export type SheetTab = {
  name: string
  columns: string[]
  rows: Record<string, string>[]
  // Same shape as rows, holding the URL behind a cell when it has one.
  links: Record<string, string>[]
  // 1-based spreadsheet row for each entry in rows.
  rowNumbers: number[]
}

export type Spreadsheet = {
  title: string
  tabs: SheetTab[]
  fetchedAt: string
}

export type Cell = string | { text: string; link: string | null }

const ttlMs = Number(process.env.CACHE_TTL_SECONDS ?? 60) * 1000

// Links can live in a HYPERLINK formula, an inserted link, or a smart chip.
const fields = [
  'properties.title,',
  'sheets(properties(title,hidden),data(rowData(values(',
  'formattedValue,hyperlink,textFormatRuns(format(link(uri))),chipRuns(chip(richLinkProperties(uri)))',
  '))))',
].join('')

let client: sheets_v4.Sheets | undefined
let cached: { value: Spreadsheet; expiresAt: number } | undefined
let inFlight: Promise<Spreadsheet> | undefined

function quoteSheetName(name: string) {
  return `'${name.replaceAll("'", "''")}'`
}

function getClient() {
  if (!client) {
    const apiKey = process.env.GOOGLE_API_KEY
    // Without an API key, GoogleAuth uses GOOGLE_APPLICATION_CREDENTIALS locally
    // or the attached service account on Cloud Run.
    client = sheets({
      version: 'v4',
      auth: apiKey
        ? apiKey
        : new auth.GoogleAuth({
            scopes: ['https://www.googleapis.com/auth/spreadsheets'],
          }),
    })
  }
  return client
}

function cellText(cell: Cell | undefined) {
  return (typeof cell === 'string' ? cell : cell?.text)?.trim() ?? ''
}

function cellLink(cell: Cell | undefined) {
  const link = typeof cell === 'object' ? cell.link : cellText(cell)
  return link && /^https?:\/\//i.test(link) ? link : null
}

export function toTab(name: string, cells: Cell[][]): SheetTab {
  const [header = [], ...body] = cells
  const width = Math.max(header.length, ...body.map((row) => row.length))

  const seen = new Map<string, number>()
  const columns = Array.from({ length: width }, (_, i) => {
    const base = cellText(header[i]) || `열 ${i + 1}`
    const count = (seen.get(base) ?? 0) + 1
    seen.set(base, count)
    return count === 1 ? base : `${base} (${count})`
  })

  const filled = body.flatMap((row, index) =>
    row.some((cell) => cellText(cell)) ? [{ row, sheetRow: index + 2 }] : [],
  )
  const rows = filled.map(({ row }) =>
    Object.fromEntries(columns.map((column, i) => [column, cellText(row[i])])),
  )
  const links = filled.map(({ row }) =>
    Object.fromEntries(
      columns.flatMap((column, i) => {
        const link = cellLink(row[i])
        return link ? [[column, link]] : []
      }),
    ),
  )

  return { name, columns, rows, links, rowNumbers: filled.map(({ sheetRow }) => sheetRow) }
}

function toCell(value: sheets_v4.Schema$CellData): Cell {
  const link =
    value.hyperlink ??
    value.chipRuns?.find((run) => run.chip?.richLinkProperties?.uri)?.chip?.richLinkProperties
      ?.uri ??
    value.textFormatRuns?.find((run) => run.format?.link?.uri)?.format?.link?.uri ??
    null
  return { text: value.formattedValue ?? '', link }
}

async function fetchSpreadsheet(spreadsheetId: string): Promise<Spreadsheet> {
  const res = await getClient().spreadsheets.get({
    spreadsheetId,
    includeGridData: true,
    fields,
  })

  const tabs = (res.data.sheets ?? [])
    .filter((sheet) => !sheet.properties?.hidden && sheet.properties?.title)
    .map((sheet) => {
      const rowData = sheet.data?.[0]?.rowData ?? []
      return toTab(
        sheet.properties!.title!,
        rowData.map((row) => (row.values ?? []).map(toCell)),
      )
    })

  return {
    title: res.data.properties?.title ?? '',
    tabs,
    fetchedAt: new Date().toISOString(),
  }
}

export async function getSpreadsheet({ refresh = false } = {}) {
  if (process.env.USE_FIXTURES === 'true') return fixtureSpreadsheet()

  const spreadsheetId = process.env.SPREADSHEET_ID
  if (!spreadsheetId) throw new Error('SPREADSHEET_ID is not set in apps/api/.env')

  if (!refresh && cached && cached.expiresAt > Date.now()) return cached.value

  inFlight ??= fetchSpreadsheet(spreadsheetId)
    .then((value) => {
      cached = { value, expiresAt: Date.now() + ttlMs }
      return value
    })
    .finally(() => {
      inFlight = undefined
    })

  return inFlight
}

export function clearSpreadsheetCache() {
  cached = undefined
}

function columnLetter(index: number) {
  let n = index + 1
  let letter = ''
  while (n > 0) {
    const remainder = (n - 1) % 26
    letter = String.fromCharCode(65 + remainder) + letter
    n = Math.floor((n - 1) / 26)
  }
  return letter
}

function writeError(err: unknown): never {
  const error = err as { status?: number; response?: { status?: number } }
  const status = error.status ?? error.response?.status
  if (status === 403) {
    throw new Error(
      'The service account cannot edit the sheet. Share it with the service account as an Editor.',
    )
  }
  throw err
}

export async function updateCells(
  tabName: string,
  updates: { sheetRow: number; columnIndex: number; value: string }[],
) {
  if (updates.length === 0) return
  if (process.env.USE_FIXTURES === 'true') {
    throw new Error('USE_FIXTURES is on, so names are not written to the sheet.')
  }
  const spreadsheetId = process.env.SPREADSHEET_ID
  if (!spreadsheetId) throw new Error('SPREADSHEET_ID is not set in apps/api/.env')

  try {
    await getClient().spreadsheets.values.batchUpdate({
      spreadsheetId,
      requestBody: {
        valueInputOption: 'USER_ENTERED',
        data: updates.map((update) => ({
          range: `${quoteSheetName(tabName)}!${columnLetter(update.columnIndex)}${update.sheetRow}`,
          values: [[update.value]],
        })),
      },
    })
  } catch (err) {
    writeError(err)
  }

  clearSpreadsheetCache()
}

export async function appendRow(tabName: string, values: string[]) {
  if (process.env.USE_FIXTURES === 'true') {
    throw new Error('USE_FIXTURES is on, so names are not written to the sheet.')
  }
  const spreadsheetId = process.env.SPREADSHEET_ID
  if (!spreadsheetId) throw new Error('SPREADSHEET_ID is not set in apps/api/.env')

  try {
    await getClient().spreadsheets.values.append({
      spreadsheetId,
      range: `${quoteSheetName(tabName)}!A1`,
      valueInputOption: 'USER_ENTERED',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values: [values] },
    })
  } catch (err) {
    writeError(err)
  }

  clearSpreadsheetCache()
}
