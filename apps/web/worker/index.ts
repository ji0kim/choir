// Paste the published CSV URL here. In Google Sheets use
// File → Share → Publish to web, choose one tab (not the whole file),
// select Comma-separated values, then copy the link.
const SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSk0uUAaYX4TPSgoJCyhlHbmjP4Y3GVuA9WtQwBTLG2iRCjlv_Z6NvgbVccJwXWvPBjc-bJkGfrY3pi/pub?output=csv"

type Row = Record<string, string>

type Song = {
  title: string
  sheetMusic: string | null
  parts: { name: string; url: string }[]
  lyrics: string | null
}

const TITLE_COLUMNS = ["song", "title", "hymnname", "곡명", "제목"]
const SCORE_COLUMNS = ["sheetmusic", "score", "악보"]
const LYRICS_COLUMNS = ["lyrics", "가사"]

function normalize(name: string) {
  return name.toLowerCase().replace(/[\s_-]+/g, "")
}

function parseCsv(text: string) {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false

  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"'
          i++
        } else {
          quoted = false
        }
      } else {
        cell += char
      }
      continue
    }
    if (char === '"') quoted = true
    else if (char === ",") {
      row.push(cell)
      cell = ""
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++
      row.push(cell)
      cell = ""
      if (row.some((value) => value.trim())) rows.push(row)
      row = []
    } else cell += char
  }
  row.push(cell)
  if (row.some((value) => value.trim())) rows.push(row)
  return rows
}

function value(row: Row, names: string[]) {
  const found = Object.keys(row).find((key) => names.includes(normalize(key)))
  const text = found ? row[found].trim() : ""
  return text || null
}

async function readSongs(): Promise<Song[]> {
  if (!SHEET_CSV_URL) {
    throw new Error("SHEET_CSV_URL is empty in apps/web/worker/index.ts")
  }
  const response = await fetch(SHEET_CSV_URL)
  if (!response.ok) {
    throw new Error(`Could not read the published sheet (${response.status})`)
  }
  const [header = [], ...body] = parseCsv(await response.text())
  return body
    .map((cells) => {
      const row = Object.fromEntries(header.map((name, index) => [name.trim(), cells[index]?.trim() ?? ""]))
      return {
        title: value(row, TITLE_COLUMNS) ?? "",
        sheetMusic: value(row, SCORE_COLUMNS),
        parts: [],
        lyrics: value(row, LYRICS_COLUMNS),
      }
    })
    .filter((song) => song.title)
}

function json(body: unknown, status = 200) {
  return Response.json(body, { status })
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith("/api")) return env.ASSETS.fetch(request)

    try {
      if (request.method === "POST" && url.pathname === "/api/members") {
        const body = (await request.json().catch(() => null)) as {
          firstName?: string
          lastName?: string
        } | null
        const firstName = body?.firstName?.trim() ?? ""
        const lastName = body?.lastName?.trim() ?? ""
        if (!firstName || !lastName) return json({ error: "Enter both a first name and a last name." }, 400)
        return json({ memberId: "LOCAL", firstName, lastName })
      }

      if (request.method !== "GET") return json({ error: "Not found" }, 404)

      const songs = await readSongs()
      if (url.pathname === "/api/songs") return json(songs)
      if (url.pathname === "/api/services") return json({ columns: [], items: [] })
      if (url.pathname === "/api/notices" || url.pathname === "/api/orchestra") return json([])
      if (url.pathname === "/api/home") {
        return json({
          currentPraise: songs[0] ?? null,
          nextPraise: songs[1] ?? null,
          orchestra: null,
          upcomingServices: { columns: [], items: [] },
          notices: [],
          fetchedAt: new Date().toISOString(),
        })
      }
      return json({ error: "Not found" }, 404)
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not read the sheet"
      return json({ error: message }, 500)
    }
  },
} satisfies ExportedHandler<{ ASSETS: Fetcher }>
