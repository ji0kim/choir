import type { Cell, SheetTab, Spreadsheet } from '../../api/src/sheets.ts'
import { getAccessToken, type WorkerEnv } from './auth.ts'

export type { WorkerEnv }

type GridCell = {
  formattedValue?: string
  hyperlink?: string
  textFormatRuns?: { format?: { link?: { uri?: string } } }[]
  chipRuns?: { chip?: { richLinkProperties?: { uri?: string } } }[]
}

const fields = [
  'properties.title,',
  'sheets(properties(title,hidden),data(rowData(values(',
  'formattedValue,hyperlink,textFormatRuns(format(link(uri))),chipRuns(chip(richLinkProperties(uri)))',
  '))))',
].join('')

let cached: { value: Spreadsheet; expiresAt: number } | undefined
let inFlight: Promise<Spreadsheet> | undefined

function quoteSheetName(name: string) {
  return `'${name.replaceAll("'", "''")}'`
}

function cellText(cell: Cell | undefined) {
  return (typeof cell === 'string' ? cell : cell?.text)?.trim() ?? ''
}

function cellLink(cell: Cell | undefined) {
  const link = typeof cell === 'object' ? cell.link : cellText(cell)
  return link && /^https?:\/\//i.test(link) ? link : null
}

function toTab(name: string, hidden: boolean, cells: Cell[][]): SheetTab {
  const [header = [], ...body] = cells
  const width = Math.max(header.length, ...body.map((row) => row.length), 0)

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

  return { name, hidden, columns, rows, links, rowNumbers: filled.map(({ sheetRow }) => sheetRow) }
}

function toCell(value: GridCell): Cell {
  const link =
    value.hyperlink ??
    value.chipRuns?.find((run) => run.chip?.richLinkProperties?.uri)?.chip?.richLinkProperties
      ?.uri ??
    value.textFormatRuns?.find((run) => run.format?.link?.uri)?.format?.link?.uri ??
    null
  return { text: value.formattedValue ?? '', link }
}

function spreadsheetId(env: WorkerEnv) {
  if (!env.SPREADSHEET_ID) throw new Error('SPREADSHEET_ID is not set on the Worker.')
  return env.SPREADSHEET_ID
}

async function sheetsFetch(env: WorkerEnv, path: string, init: RequestInit = {}) {
  const token = await getAccessToken(env)
  const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  })
  const body = (await response.json().catch(() => null)) as { error?: { message?: string } } | null
  if (!response.ok) {
    if (response.status === 403) {
      throw new Error(
        init.method && init.method !== 'GET'
          ? 'The service account cannot edit the sheet. Share it with the service account as an Editor.'
          : 'The service account cannot read the sheet. Share the sheet with the service account email.',
      )
    }
    throw new Error(body?.error?.message ?? `Google Sheets request failed (${response.status})`)
  }
  return body
}

async function fetchSpreadsheet(env: WorkerEnv): Promise<Spreadsheet> {
  const id = spreadsheetId(env)
  const data = (await sheetsFetch(
    env,
    `${encodeURIComponent(id)}?includeGridData=true&fields=${encodeURIComponent(fields)}`,
  )) as {
    properties?: { title?: string }
    sheets?: {
      properties?: { title?: string; hidden?: boolean }
      data?: { rowData?: { values?: GridCell[] }[] }[]
    }[]
  }

  const tabs = (data.sheets ?? [])
    .filter((sheet) => sheet.properties?.title)
    .map((sheet) => {
      const rowData = sheet.data?.[0]?.rowData ?? []
      return toTab(
        sheet.properties!.title!,
        sheet.properties!.hidden ?? false,
        rowData.map((row) => (row.values ?? []).map(toCell)),
      )
    })

  return {
    title: data.properties?.title ?? '',
    tabs,
    fetchedAt: new Date().toISOString(),
  }
}

export async function getSpreadsheet(env: WorkerEnv, { refresh = false } = {}) {
  spreadsheetId(env)
  if (!env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON is not set on the Worker.')
  }
  const ttlMs = Number(env.CACHE_TTL_SECONDS ?? 60) * 1000
  if (!refresh && cached && cached.expiresAt > Date.now()) return cached.value

  inFlight ??= fetchSpreadsheet(env)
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

// Writes use RAW, so a name such as '=IMPORTRANGE(...)' is stored as text and
// never runs as a formula.
export async function updateCells(
  env: WorkerEnv,
  tabName: string,
  updates: { sheetRow: number; columnIndex: number; value: string | boolean }[],
) {
  if (updates.length === 0) return
  const id = spreadsheetId(env)
  await sheetsFetch(env, `${encodeURIComponent(id)}/values:batchUpdate`, {
    method: 'POST',
    body: JSON.stringify({
      valueInputOption: 'RAW',
      data: updates.map((update) => ({
        range: `${quoteSheetName(tabName)}!${columnLetter(update.columnIndex)}${update.sheetRow}`,
        values: [[update.value]],
      })),
    }),
  })
  clearSpreadsheetCache()
}

export async function appendRow(env: WorkerEnv, tabName: string, values: (string | boolean)[]) {
  const id = spreadsheetId(env)
  const range = encodeURIComponent(`${quoteSheetName(tabName)}!A1`)
  await sheetsFetch(
    env,
    `${encodeURIComponent(id)}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      body: JSON.stringify({ values: [values] }),
    },
  )
  clearSpreadsheetCache()
}
