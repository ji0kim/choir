import { serve } from '@hono/node-server'
import { Hono, type Context } from 'hono'
import {
  authSettings,
  currentMember,
  requireSession,
  signInWithGoogle,
  signInWithPin,
  signOut,
  signUp,
  type AuthConfig,
  type AuthResponse,
  type SheetStore,
} from './accounts.ts'
import { getHome, getNotices, getOrchestra, getServices, getSongs } from './choir.ts'
import { HttpError } from './errors.ts'
import { appendRow, getSpreadsheet, updateCells } from './sheets.ts'

const app = new Hono().basePath('/api')

const store: SheetStore = { getSpreadsheet, appendRow, updateCells }

function config(c: Context): AuthConfig {
  return {
    sessionSecret: process.env.SESSION_SECRET,
    googleClientId: process.env.GOOGLE_CLIENT_ID,
    pinPepper: process.env.PIN_PEPPER,
    secureCookies: new URL(c.req.url).protocol === 'https:',
  }
}

function send(c: Context, result: AuthResponse) {
  if (result.cookie) c.header('Set-Cookie', result.cookie)
  return c.json(result.body as object, result.status as 200)
}

async function body(c: Context) {
  return ((await c.req.json().catch(() => null)) ?? {}) as Record<string, unknown>
}

app.get('/health', (c) => c.json({ ok: true }))

app.get('/auth/settings', (c) => c.json(authSettings(config(c))))
app.post('/auth/google', async (c) =>
  send(c, await signInWithGoogle(store, config(c), (await body(c)).credential)),
)
app.post('/auth/pin', async (c) => send(c, await signInWithPin(store, config(c), await body(c))))
app.post('/auth/signup', async (c) => send(c, await signUp(store, config(c), await body(c))))
app.post('/auth/logout', (c) => send(c, signOut(config(c))))
app.get('/me', async (c) => send(c, await currentMember(store, config(c), c.req.header('cookie'))))

// Routes registered above answer before this runs; everything below needs a session.
app.use('*', async (c, next) => {
  const role = c.req.path === '/api/spreadsheet' ? 'ADMIN' : undefined
  await requireSession(config(c), c.req.header('cookie'), role)
  await next()
})

app.get('/spreadsheet', async (c) => {
  const refresh = c.req.query('refresh') === '1'
  return c.json(await getSpreadsheet({ refresh }))
})

app.get('/home', async (c) => c.json(getHome(await getSpreadsheet())))
app.get('/songs', async (c) => c.json(getSongs(await getSpreadsheet())))
app.get('/orchestra', async (c) => c.json(getOrchestra(await getSpreadsheet())))
app.get('/services', async (c) => c.json(getServices(await getSpreadsheet())))
app.get('/notices', async (c) => c.json(getNotices(await getSpreadsheet())))

app.onError((err, c) => {
  if (err instanceof HttpError) return c.json({ error: err.message }, err.status as 400)
  console.error(err)
  return c.json({ error: err.message }, 500)
})

const port = Number(process.env.PORT ?? 8787)

serve({ fetch: app.fetch, port }, () => {
  console.log(`API listening on http://localhost:${port}/api`)
})
