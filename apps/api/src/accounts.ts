import { HttpError } from './errors.ts'
import { verifyGoogleCredential } from './google.ts'
import {
  findByEmail,
  findById,
  findByName,
  isActive,
  memberAt,
  newMemberRow,
  parseProfile,
  rosterTab,
  type CellUpdate,
  type Member,
  type Role,
} from './roster.ts'
import {
  clearSessionCookie,
  readCookie,
  SESSION_COOKIE,
  sessionCookie,
  signToken,
  verifyToken,
} from './session.ts'
import type { Spreadsheet } from './sheets.ts'

// The Node API and the Worker each pass their own sheet access and settings.
export type SheetStore = {
  getSpreadsheet: (options?: { refresh?: boolean }) => Promise<Spreadsheet>
  appendRow: (tabName: string, values: string[]) => Promise<void>
  updateCells: (tabName: string, updates: CellUpdate[]) => Promise<void>
}

export type AuthConfig = {
  sessionSecret?: string
  googleClientId?: string
  secureCookies: boolean
}

export type AuthResponse = { status: number; body: unknown; cookie?: string }

type SessionClaims = { typ: 'session'; sub: string; roles: Role[] }
type SignupClaims = { typ: 'signup'; email: string }

const SESSION_SECONDS = 90 * 24 * 60 * 60
const SIGNUP_SECONDS = 10 * 60

function sessionSecret(config: AuthConfig) {
  if (!config.sessionSecret) throw new Error('SESSION_SECRET is not set.')
  return config.sessionSecret
}

function googleClientId(config: AuthConfig) {
  if (!config.googleClientId) throw new Error('GOOGLE_CLIENT_ID is not set.')
  return config.googleClientId
}

async function startSession(
  config: AuthConfig,
  member: Member,
  body: unknown = member,
): Promise<AuthResponse> {
  const claims: SessionClaims = { typ: 'session', sub: member.memberId, roles: member.roles }
  const token = await signToken(claims, sessionSecret(config), SESSION_SECONDS)
  return { status: 200, body, cookie: sessionCookie(token, SESSION_SECONDS, config.secureCookies) }
}

function signedOut(config: AuthConfig, message = 'Not signed in.'): AuthResponse {
  return { status: 401, body: { error: message }, cookie: clearSessionCookie(config.secureCookies) }
}

async function readSession(config: AuthConfig, cookieHeader: string | null | undefined) {
  const token = readCookie(cookieHeader, SESSION_COOKIE)
  if (!token) return null
  const claims = await verifyToken<SessionClaims>(token, sessionSecret(config))
  return claims?.typ === 'session' ? claims : null
}

export function authSettings(config: AuthConfig) {
  return { googleClientId: config.googleClientId ?? null }
}

export async function requireSession(
  config: AuthConfig,
  cookieHeader: string | null | undefined,
  role?: Role,
) {
  const session = await readSession(config, cookieHeader)
  if (!session) throw new HttpError(401, 'Not signed in.')
  if (role && !session.roles.includes(role)) throw new HttpError(403, 'You do not have access to this.')
  return session
}

export async function signInWithGoogle(
  store: SheetStore,
  config: AuthConfig,
  credential: unknown,
): Promise<AuthResponse> {
  const profile = await verifyGoogleCredential(
    typeof credential === 'string' ? credential : '',
    googleClientId(config),
  )
  const tab = rosterTab(await store.getSpreadsheet({ refresh: true }))
  const index = findByEmail(tab, profile.email)
  if (index >= 0) {
    if (!isActive(tab, index)) throw new HttpError(403, 'This account is inactive. Ask an admin.')
    const member = memberAt(tab, index)
    return startSession(config, member, { member })
  }

  const claims: SignupClaims = { typ: 'signup', email: profile.email }
  const signupToken = await signToken(claims, sessionSecret(config), SIGNUP_SECONDS)
  return {
    status: 200,
    body: { needsSignup: true, signupToken, firstName: profile.firstName, lastName: profile.lastName },
  }
}

export async function signUp(
  store: SheetStore,
  config: AuthConfig,
  input: Record<string, unknown>,
): Promise<AuthResponse> {
  const token = typeof input.signupToken === 'string' ? input.signupToken : ''
  const claims = token ? await verifyToken<SignupClaims>(token, sessionSecret(config)) : null
  if (claims?.typ !== 'signup') {
    throw new HttpError(401, 'Sign-up expired. Sign in with Google again.')
  }
  const profile = parseProfile(input)

  const tab = rosterTab(await store.getSpreadsheet({ refresh: true }))
  const existing = findByEmail(tab, claims.email)
  if (existing >= 0) {
    if (!isActive(tab, existing)) throw new HttpError(403, 'This account is inactive. Ask an admin.')
    return startSession(config, memberAt(tab, existing))
  }
  if (findByName(tab, profile.firstName, profile.lastName) >= 0) {
    throw new HttpError(
      409,
      `${profile.firstName} ${profile.lastName} is already signed up. Ask an admin if this is you.`,
    )
  }

  const { memberId, headerUpdates, row } = newMemberRow(tab, {
    firstName: profile.firstName,
    lastName: profile.lastName,
    preferredName: profile.preferredName,
    gender: profile.gender,
    part: profile.part,
    email: claims.email,
  })
  await store.updateCells(tab.name, headerUpdates)
  await store.appendRow(tab.name, row)

  return startSession(config, {
    memberId,
    firstName: profile.firstName,
    lastName: profile.lastName,
    preferredName: profile.preferredName,
    gender: profile.gender,
    part: profile.part,
    roles: ['MEMBER'],
  })
}

// Reads the Role tab again so a role or is_active change in the sheet takes effect.
export async function currentMember(
  store: SheetStore,
  config: AuthConfig,
  cookieHeader: string | null | undefined,
): Promise<AuthResponse> {
  const session = await readSession(config, cookieHeader)
  if (!session) return signedOut(config)
  const tab = rosterTab(await store.getSpreadsheet())
  const index = findById(tab, session.sub)
  if (index < 0) return signedOut(config)
  if (!isActive(tab, index)) return signedOut(config, 'This account is inactive. Ask an admin.')
  return startSession(config, memberAt(tab, index))
}

export function signOut(config: AuthConfig): AuthResponse {
  return { status: 200, body: { ok: true }, cookie: clearSessionCookie(config.secureCookies) }
}
