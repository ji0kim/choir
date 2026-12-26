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
} from '../../api/src/accounts.ts'
import { getHome, getNotices, getOrchestra, getServices, getSongs } from '../../api/src/choir.ts'
import { HttpError } from '../../api/src/errors.ts'
import type { WorkerEnv } from './auth.ts'
import { appendRow, getSpreadsheet, updateCells } from './sheets.ts'

function json(body: unknown, status = 200) {
  return Response.json(body, { status })
}

function send(result: AuthResponse) {
  const response = json(result.body, result.status)
  if (result.cookie) response.headers.append('Set-Cookie', result.cookie)
  return response
}

async function readBody(request: Request) {
  return ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>
}

export default {
  async fetch(request: Request, env: WorkerEnv) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/api')) return env.ASSETS.fetch(request)

    const store: SheetStore = {
      getSpreadsheet: (options) => getSpreadsheet(env, options),
      appendRow: (tabName, values) => appendRow(env, tabName, values),
      updateCells: (tabName, updates) => updateCells(env, tabName, updates),
    }
    const config: AuthConfig = {
      sessionSecret: env.SESSION_SECRET,
      googleClientId: env.GOOGLE_CLIENT_ID,
      pinPepper: env.PIN_PEPPER,
      secureCookies: url.protocol === 'https:',
    }
    const cookie = request.headers.get('Cookie')
    const route = `${request.method} ${url.pathname}`

    try {
      switch (route) {
        case 'GET /api/health':
          return json({ ok: true })
        case 'GET /api/auth/settings':
          return json(authSettings(config))
        case 'POST /api/auth/google':
          return send(await signInWithGoogle(store, config, (await readBody(request)).credential))
        case 'POST /api/auth/pin':
          return send(await signInWithPin(store, config, await readBody(request)))
        case 'POST /api/auth/signup':
          return send(await signUp(store, config, await readBody(request)))
        case 'POST /api/auth/logout':
          return send(signOut(config))
        case 'GET /api/me':
          return send(await currentMember(store, config, cookie))
      }

      await requireSession(config, cookie, url.pathname === '/api/spreadsheet' ? 'ADMIN' : undefined)
      const refresh = url.searchParams.get('refresh') === '1'

      switch (route) {
        case 'GET /api/spreadsheet':
          return json(await getSpreadsheet(env, { refresh }))
        case 'GET /api/home':
          return json(getHome(await getSpreadsheet(env)))
        case 'GET /api/songs':
          return json(getSongs(await getSpreadsheet(env)))
        case 'GET /api/orchestra':
          return json(getOrchestra(await getSpreadsheet(env)))
        case 'GET /api/services':
          return json(getServices(await getSpreadsheet(env)))
        case 'GET /api/notices':
          return json(getNotices(await getSpreadsheet(env)))
      }

      return json({ error: 'Not found' }, 404)
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, error.status)
      const message = error instanceof Error ? error.message : 'Could not read the sheet'
      return json({ error: message }, 500)
    }
  },
}
