import { getHome, getNotices, getOrchestra, getPublicSpreadsheet, getServices, getSongs } from './choir.ts'
import { findMember, type Member } from './members.ts'
import {
  SignInError,
  createSession,
  readSession,
  sessionCookie,
  sessionFromRequest,
  verifyGoogleToken,
} from './session.ts'
import type { Spreadsheet } from './sheets.ts'

export type ApiConfig = {
  googleClientId: string | undefined
  sessionSecret: string | undefined
  getSpreadsheet: (options?: { refresh?: boolean }) => Promise<Spreadsheet>
}

const MEMBER_ROUTES: Record<string, (sheet: Spreadsheet) => unknown> = {
  '/api/home': (sheet) => getHome(sheet),
  '/api/songs': getSongs,
  '/api/orchestra': (sheet) => getOrchestra(sheet),
  '/api/services': getServices,
  '/api/notices': getNotices,
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } })
}

function required(value: string | undefined, name: string) {
  if (!value) throw new Error(`${name} is not set.`)
  return value
}

async function signIn(request: Request, config: ApiConfig) {
  // A form on another site cannot send JSON, so it cannot sign someone in.
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) {
    return json({ error: 'Send the sign-in as JSON.' }, 415)
  }
  const clientId = required(config.googleClientId, 'GOOGLE_CLIENT_ID')
  const secret = required(config.sessionSecret, 'SESSION_SECRET')
  const body = (await request.json().catch(() => null)) as { credential?: unknown } | null
  if (typeof body?.credential !== 'string') return json({ error: 'Sign in with Google.' }, 400)

  const email = await verifyGoogleToken(body.credential, clientId)
  const member = findMember(await config.getSpreadsheet(), email)
  if (!member) {
    return json({ error: `${email} is not on the choir list. Ask the choir admin to add you.` }, 403)
  }
  return json({ member }, 200, {
    'Set-Cookie': sessionCookie(request, await createSession(email, secret)),
  })
}

// The sheet is read again for every request, so a member who is switched off
// loses access when the cached sheet expires, not when the session does.
async function currentMember(request: Request, config: ApiConfig) {
  const secret = required(config.sessionSecret, 'SESSION_SECRET')
  const email = await readSession(sessionFromRequest(request), secret)
  return email ? findMember(await config.getSpreadsheet(), email) : null
}

async function route(
  request: Request,
  config: ApiConfig,
  onMember: (member: Member | null) => void,
) {
  const url = new URL(request.url)
  const { method } = request

  if (method === 'GET' && url.pathname === '/api/health') return json({ ok: true })
  if (method === 'POST' && url.pathname === '/api/session') return signIn(request, config)
  if (method === 'DELETE' && url.pathname === '/api/session') {
    return json({ member: null }, 200, { 'Set-Cookie': sessionCookie(request, null) })
  }

  const member = await currentMember(request, config)
  onMember(member)
  if (method === 'GET' && url.pathname === '/api/session') {
    return json({ member, googleClientId: required(config.googleClientId, 'GOOGLE_CLIENT_ID') })
  }
  // Every route from here on needs a member.
  if (!member) return json({ error: 'Sign in to see this.' }, 401)

  if (method === 'GET' && url.pathname === '/api/spreadsheet') {
    if (member.role !== 'ADMIN') return json({ error: 'Only an admin can see this.' }, 403)
    const refresh = url.searchParams.get('refresh') === '1'
    return json(getPublicSpreadsheet(await config.getSpreadsheet({ refresh })))
  }
  if (method === 'GET' && Object.hasOwn(MEMBER_ROUTES, url.pathname)) {
    return json(MEMBER_ROUTES[url.pathname](await config.getSpreadsheet()))
  }
  return json({ error: 'Not found' }, 404)
}

export async function handleApi(request: Request, config: ApiConfig): Promise<Response> {
  let member: Member | null = null
  try {
    return await route(request, config, (found) => {
      member = found
    })
  } catch (error) {
    if (error instanceof SignInError) return json({ error: error.message }, 401)
    console.error(error)
    // Setup details help the admin fix the sheet. Everyone else gets a plain message.
    const isAdmin = (member as Member | null)?.role === 'ADMIN'
    const message = isAdmin && error instanceof Error ? error.message : 'Something went wrong. Please try again later.'
    return json({ error: message }, 500)
  }
}
