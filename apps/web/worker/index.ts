import { getHome, getNotices, getOrchestra, getPublicSpreadsheet, getServices, getSongs } from '../../api/src/choir.ts'
import type { WorkerEnv } from './auth.ts'
import { ProfileError, registerMember, type ProfileInput } from './members.ts'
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
        return json(getPublicSpreadsheet(await getSpreadsheet(env, { refresh })))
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
        // Anyone with the URL can reach this route, so saving stays off until
        // the app has a sign-in.
        if (env.PROFILE_SAVE_ENABLED !== 'true') {
          return json({ error: 'Saving a profile is turned off.' }, 403)
        }
        const body = (await request.json().catch(() => null)) as ProfileInput | null
        return json(await registerMember(env, body))
      }

      return json({ error: 'Not found' }, 404)
    } catch (error) {
      if (error instanceof ProfileError) return json({ error: error.message }, 400)
      const message = error instanceof Error ? error.message : 'Could not read the sheet'
      return json({ error: message }, 500)
    }
  },
}
