import { HttpError } from './errors.ts'
import { verifyGoogleCredential } from './google.ts'
import { checkPinFormat, hashPin, isHashedPin, verifyPin } from './pin.ts'
import {
  cellAt,
  columnIndex,
  findByEmail,
  findById,
  findByName,
  isActive,
  memberAt,
  newMemberRow,
  parseProfile,
  rosterTab,
  type CellUpdate,
  type CellValue,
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
  appendRow: (tabName: string, values: CellValue[]) => Promise<void>
  updateCells: (tabName: string, updates: CellUpdate[]) => Promise<void>
}

export type AuthConfig = {
  sessionSecret?: string
  googleClientId?: string
  pinPepper?: string
  secureCookies: boolean
}

export type AuthResponse = { status: number; body: unknown; cookie?: string }

type SessionClaims = { typ: 'session'; sub: string }
type SignupClaims = { typ: 'signup'; email: string }

const WAITING = 'Your account is not active yet. Ask the choir admin to approve it.'

const SESSION_SECONDS = 90 * 24 * 60 * 60
const SIGNUP_SECONDS = 10 * 60

function sessionSecret(config: AuthConfig) {
  if (!config.sessionSecret) throw new Error('SESSION_SECRET is not set.')
  return config.sessionSecret
}

function pinPepper(config: AuthConfig) {
  if (!config.pinPepper) throw new Error('PIN_PEPPER is not set.')
  return config.pinPepper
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
  const claims: SessionClaims = { typ: 'session', sub: member.memberId }
  const token = await signToken(claims, sessionSecret(config), SESSION_SECONDS)
  return { status: 200, body, cookie: sessionCookie(token, SESSION_SECONDS, config.secureCookies) }
}

function signedOut(config: AuthConfig): AuthResponse {
  return { status: 401, body: { error: 'Not signed in.' }, cookie: clearSessionCookie(config.secureCookies) }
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

async function signedInMember(
  store: SheetStore,
  config: AuthConfig,
  cookieHeader: string | null | undefined,
) {
  const session = await readSession(config, cookieHeader)
  if (!session) return null
  const tab = rosterTab(await store.getSpreadsheet())
  const index = findById(tab, session.sub)
  return index >= 0 && isActive(tab, index) ? memberAt(tab, index) : null
}

// The cookie only says who is asking. The Role tab decides on every request
// whether they are still active and which roles they hold.
export async function requireSession(
  store: SheetStore,
  config: AuthConfig,
  cookieHeader: string | null | undefined,
  role?: Role,
) {
  const member = await signedInMember(store, config, cookieHeader)
  if (!member) throw new HttpError(401, 'Not signed in.')
  if (role && !member.roles.includes(role)) throw new HttpError(403, 'You do not have access to this.')
  return member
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
    if (!isActive(tab, index)) throw new HttpError(403, WAITING)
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

// With a sign-up token the member came from Google; without one they chose a PIN.
export async function signUp(
  store: SheetStore,
  config: AuthConfig,
  input: Record<string, unknown>,
): Promise<AuthResponse> {
  const token = typeof input.signupToken === 'string' ? input.signupToken : ''
  let email = ''
  if (token) {
    const claims = await verifyToken<SignupClaims>(token, sessionSecret(config))
    if (claims?.typ !== 'signup') {
      throw new HttpError(401, 'Sign-up expired. Sign in with Google again.')
    }
    email = claims.email
  }
  const profile = parseProfile(input)
  const authCode = email ? '' : await hashPin(checkPinFormat(input.pin), pinPepper(config))

  const tab = rosterTab(await store.getSpreadsheet({ refresh: true }))
  const existing = email ? findByEmail(tab, email) : -1
  if (existing >= 0) {
    if (!isActive(tab, existing)) throw new HttpError(403, WAITING)
    return startSession(config, memberAt(tab, existing))
  }
  if (findByName(tab, profile.firstName, profile.lastName) >= 0) {
    throw new HttpError(
      409,
      `${profile.firstName} ${profile.lastName} is already signed up. Ask an admin if this is you.`,
    )
  }

  const { headerUpdates, row } = newMemberRow(tab, {
    firstName: profile.firstName,
    lastName: profile.lastName,
    preferredName: profile.preferredName,
    gender: profile.gender,
    part: profile.part,
    email,
    authCode,
  })
  await store.updateCells(tab.name, headerUpdates)
  await store.appendRow(tab.name, row)

  return { status: 202, body: { pending: true } }
}

// Counted per running instance, so a Worker spread over several isolates may allow a few more tries.
const pinFailures = new Map<string, { count: number; lockedUntil: number }>()
const MAX_PIN_FAILURES = 5
const PIN_LOCK_MS = 15 * 60 * 1000

export async function signInWithPin(
  store: SheetStore,
  config: AuthConfig,
  input: Record<string, unknown>,
): Promise<AuthResponse> {
  const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
  const firstName = text(input.firstName)
  const lastName = text(input.lastName)
  if (!firstName || !lastName) throw new HttpError(400, 'Enter both a first name and a last name.')
  const pin = checkPinFormat(input.pin)
  const pepper = pinPepper(config)

  const key = `${firstName} ${lastName}`.toLocaleLowerCase()
  const failure = pinFailures.get(key)
  if (failure && failure.lockedUntil > Date.now()) {
    throw new HttpError(429, 'Too many wrong PINs. Try again in 15 minutes.')
  }

  const tab = rosterTab(await store.getSpreadsheet({ refresh: true }))
  const index = findByName(tab, firstName, lastName)
  const stored = index >= 0 ? cellAt(tab, index, 'authCode') : ''
  if (index >= 0 && !stored) {
    throw new HttpError(
      401,
      cellAt(tab, index, 'email')
        ? 'This account signs in with Google.'
        : 'No PIN is set for this name. Ask an admin to set a temporary PIN.',
    )
  }
  if (index < 0 || !(await verifyPin(pin, stored, pepper))) {
    const count = (failure?.count ?? 0) + 1
    pinFailures.set(key, {
      count: count >= MAX_PIN_FAILURES ? 0 : count,
      lockedUntil: count >= MAX_PIN_FAILURES ? Date.now() + PIN_LOCK_MS : 0,
    })
    throw new HttpError(401, 'The name or PIN is wrong.')
  }
  pinFailures.delete(key)
  if (!isActive(tab, index)) throw new HttpError(403, WAITING)

  if (!isHashedPin(stored)) {
    await store.updateCells(tab.name, [
      {
        sheetRow: tab.rowNumbers[index],
        columnIndex: columnIndex(tab, 'authCode'),
        value: await hashPin(pin, pepper),
      },
    ])
  }
  const member = memberAt(tab, index)
  return startSession(config, member, { member })
}

// Reads the Role tab again so a role or is_active change in the sheet takes effect.
export async function currentMember(
  store: SheetStore,
  config: AuthConfig,
  cookieHeader: string | null | undefined,
): Promise<AuthResponse> {
  const member = await signedInMember(store, config, cookieHeader)
  return member ? startSession(config, member) : signedOut(config)
}

export function signOut(config: AuthConfig): AuthResponse {
  return { status: 200, body: { ok: true }, cookie: clearSessionCookie(config.secureCookies) }
}
