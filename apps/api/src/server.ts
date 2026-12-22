import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { getHome, getNotices, getOrchestra, getPublicSpreadsheet, getServices, getSongs } from './choir.ts'
import { ProfileError, registerMember, type ProfileInput } from './members.ts'
import { getSpreadsheet } from './sheets.ts'

const app = new Hono().basePath('/api')

app.get('/health', (c) => c.json({ ok: true }))

app.get('/spreadsheet', async (c) => {
  const refresh = c.req.query('refresh') === '1'
  return c.json(getPublicSpreadsheet(await getSpreadsheet({ refresh })))
})

app.get('/home', async (c) => c.json(getHome(await getSpreadsheet())))
app.get('/songs', async (c) => c.json(getSongs(await getSpreadsheet())))
app.get('/orchestra', async (c) => c.json(getOrchestra(await getSpreadsheet())))
app.get('/services', async (c) => c.json(getServices(await getSpreadsheet())))
app.get('/notices', async (c) => c.json(getNotices(await getSpreadsheet())))

app.post('/members', async (c) => {
  const body = (await c.req.json().catch(() => null)) as ProfileInput | null
  return c.json(await registerMember(body))
})

app.onError((err, c) => {
  if (err instanceof ProfileError) return c.json({ error: err.message }, 400)
  console.error(err)
  return c.json({ error: err.message }, 500)
})

const port = Number(process.env.PORT ?? 8787)

serve({ fetch: app.fetch, port }, () => {
  console.log(`API listening on http://localhost:${port}/api`)
})
