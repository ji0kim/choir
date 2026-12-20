import { getHome, getNotices, getOrchestra, getServices, getSongs } from '../../api/src/choir.ts'
import type { WorkerEnv } from './auth.ts'
import { registerMember } from './members.ts'
import { getSpreadsheet } from './sheets.ts'

function json(body: unknown, status = 200) {
  return Response.json(body, { status })
}

export default {
  async fetch(request: Request, env: WorkerEnv) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/api')) return env.ASSETS.fetch(request)

    try {
      if (url.pathname === '/api/health' && request.method === 'GET') {
        return json({ ok: true })
      }

      const refresh = url.searchParams.get('refresh') === '1'

      if (request.method === 'GET' && url.pathname === '/api/spreadsheet') {
        return json(await getSpreadsheet(env, { refresh }))
      }
      if (request.method === 'GET' && url.pathname === '/api/home') {
        return json(getHome(await getSpreadsheet(env)))
      }
      if (request.method === 'GET' && url.pathname === '/api/songs') {
        return json(getSongs(await getSpreadsheet(env)))
      }
      if (request.method === 'GET' && url.pathname === '/api/orchestra') {
        return json(getOrchestra(await getSpreadsheet(env)))
      }
      if (request.method === 'GET' && url.pathname === '/api/services') {
        return json(getServices(await getSpreadsheet(env)))
      }
      if (request.method === 'GET' && url.pathname === '/api/notices') {
        return json(getNotices(await getSpreadsheet(env)))
      }

      if (request.method === 'POST' && url.pathname === '/api/members') {
        const body = (await request.json().catch(() => null)) as {
          firstName?: string
          lastName?: string
          gender?: string
          part?: string
        } | null
        return json(
          await registerMember(
            env,
            body?.firstName ?? '',
            body?.lastName ?? '',
            body?.gender ?? '',
            body?.part ?? '',
          ),
        )
      }

      return json({ error: 'Not found' }, 404)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not read the sheet'
      return json({ error: message }, 500)
    }
  },
}
