// Web Crypto only, so the same code runs in Node and in the Worker.
const GOOGLE_KEYS_URL = 'https://www.googleapis.com/oauth2/v3/certs'
const GOOGLE_ISSUERS = ['https://accounts.google.com', 'accounts.google.com']
const KEYS_TTL_MS = 60 * 60 * 1000
const KEYS_RETRY_MS = 60 * 1000
const SESSION_SECONDS = 30 * 24 * 60 * 60
const MIN_SECRET_LENGTH = 32

type GoogleKey = { kid?: string; kty?: string; n?: string; e?: string }

let keys: { values: GoogleKey[]; fetchedAt: number } | undefined

export class SignInError extends Error {}

function decodeBase64Url(text: string) {
  const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'))
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

function encodeBase64Url(bytes: Uint8Array) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

function decodeJson(text: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(decodeBase64Url(text)))
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null
  } catch {
    return null
  }
}

function decodeSignature(text: string) {
  try {
    return decodeBase64Url(text)
  } catch {
    return null
  }
}

async function googleKey(kid: unknown) {
  const find = () => keys?.values.find((key) => key.kid === kid)
  const age = keys ? Date.now() - keys.fetchedAt : Infinity
  // Google rotates its keys. An unknown id refetches, at most once a minute.
  if (age > KEYS_TTL_MS || (!find() && age > KEYS_RETRY_MS)) {
    const response = await fetch(GOOGLE_KEYS_URL)
    if (!response.ok) throw new Error(`Google keys request failed (${response.status})`)
    const body = (await response.json()) as { keys: GoogleKey[] }
    keys = { values: body.keys, fetchedAt: Date.now() }
  }
  return find()
}

// Returns the verified email of a Google ID token, or throws SignInError.
export async function verifyGoogleToken(token: string, clientId: string, now = Date.now()) {
  const failed = new SignInError('Google sign-in could not be checked. Please try again.')
  const [headerText, payloadText, signatureText, ...rest] = token.split('.')
  if (!headerText || !payloadText || !signatureText || rest.length > 0) throw failed

  const header = decodeJson(headerText)
  const payload = decodeJson(payloadText)
  const signature = decodeSignature(signatureText)
  if (!header || !payload || !signature || header.alg !== 'RS256') throw failed

  const jwk = await googleKey(header.kid)
  if (!jwk) throw failed
  const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }
  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: jwk.kty, n: jwk.n, e: jwk.e },
    algorithm,
    false,
    ['verify'],
  )
  const signed = new TextEncoder().encode(`${headerText}.${payloadText}`)
  if (!(await crypto.subtle.verify(algorithm.name, key, signature, signed))) throw failed

  if (payload.aud !== clientId) throw failed
  if (!GOOGLE_ISSUERS.includes(String(payload.iss))) throw failed
  if (typeof payload.exp !== 'number' || payload.exp * 1000 <= now) throw failed
  if (payload.email_verified !== true || typeof payload.email !== 'string') {
    throw new SignInError('This Google account has no verified email.')
  }
  return payload.email
}

async function sessionKey(secret: string) {
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(`SESSION_SECRET must be at least ${MIN_SECRET_LENGTH} characters.`)
  }
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  )
}

export async function createSession(email: string, secret: string, now = Date.now()) {
  const exp = Math.floor(now / 1000) + SESSION_SECONDS
  const payload = encodeBase64Url(new TextEncoder().encode(JSON.stringify({ email, exp })))
  const signature = await crypto.subtle.sign(
    'HMAC',
    await sessionKey(secret),
    new TextEncoder().encode(payload),
  )
  return `${payload}.${encodeBase64Url(new Uint8Array(signature))}`
}

// Returns the signed-in email, or null when the session is missing, changed or expired.
export async function readSession(value: string | null, secret: string, now = Date.now()) {
  const key = await sessionKey(secret)
  const [payloadText, signatureText, ...rest] = value?.split('.') ?? []
  if (!payloadText || !signatureText || rest.length > 0) return null
  const signature = decodeSignature(signatureText)
  if (!signature) return null
  const signed = new TextEncoder().encode(payloadText)
  if (!(await crypto.subtle.verify('HMAC', key, signature, signed))) return null

  const payload = decodeJson(payloadText)
  if (typeof payload?.email !== 'string' || typeof payload.exp !== 'number') return null
  return payload.exp * 1000 > now ? payload.email : null
}

// The __Host- prefix needs https, which local development does not have.
function cookieName(url: URL) {
  return url.protocol === 'https:' ? '__Host-choir_session' : 'choir_session'
}

export function sessionFromRequest(request: Request) {
  const name = cookieName(new URL(request.url))
  const pair = (request.headers.get('Cookie') ?? '')
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`))
  return pair ? pair.slice(name.length + 1) : null
}

export function sessionCookie(request: Request, value: string | null) {
  const url = new URL(request.url)
  const parts = [
    `${cookieName(url)}=${value ?? ''}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${value ? SESSION_SECONDS : 0}`,
  ]
  if (url.protocol === 'https:') parts.push('Secure')
  return parts.join('; ')
}
