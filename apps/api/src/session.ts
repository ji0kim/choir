// Uses Web Crypto only, so the Node API and the Worker share this file.

export const SESSION_COOKIE = 'choir_session'

const encoder = new TextEncoder()
const decoder = new TextDecoder()

export function base64UrlEncode(bytes: Uint8Array) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

export function base64UrlDecode(text: string) {
  const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export function decodeJson<T>(text: string): T | null {
  try {
    return JSON.parse(decoder.decode(base64UrlDecode(text))) as T
  } catch {
    return null
  }
}

function hmacKey(secret: string) {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  )
}

export async function signToken(payload: object, secret: string, ttlSeconds: number) {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds
  const body = base64UrlEncode(encoder.encode(JSON.stringify({ ...payload, exp })))
  const signature = await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(body))
  return `${body}.${base64UrlEncode(new Uint8Array(signature))}`
}

export async function verifyToken<T extends object>(token: string, secret: string) {
  const [body, signature, extra] = token.split('.')
  if (!body || !signature || extra !== undefined) return null
  let valid = false
  try {
    valid = await crypto.subtle.verify(
      'HMAC',
      await hmacKey(secret),
      base64UrlDecode(signature),
      encoder.encode(body),
    )
  } catch {
    return null
  }
  if (!valid) return null
  const payload = decodeJson<T & { exp?: number }>(body)
  if (!payload || typeof payload.exp !== 'number' || payload.exp < Date.now() / 1000) return null
  return payload
}

export function readCookie(header: string | null | undefined, name: string) {
  for (const part of (header ?? '').split(';')) {
    const [key, ...value] = part.trim().split('=')
    if (key === name) return decodeURIComponent(value.join('='))
  }
  return null
}

export function sessionCookie(token: string, maxAgeSeconds: number, secure: boolean) {
  return [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAgeSeconds}`,
    'HttpOnly',
    'SameSite=Lax',
    ...(secure ? ['Secure'] : []),
  ].join('; ')
}

export function clearSessionCookie(secure: boolean) {
  return sessionCookie('', 0, secure)
}
