import { HttpError } from './errors.ts'
import { base64UrlDecode, base64UrlEncode } from './session.ts'

// Cloudflare Workers refuse PBKDF2 above 100,000 iterations.
const ITERATIONS = 100_000
const PREFIX = 'pbkdf2'

const encoder = new TextEncoder()

export function checkPinFormat(pin: unknown): string {
  if (typeof pin !== 'string' || !/^\d{4,6}$/.test(pin)) {
    throw new HttpError(400, 'Your PIN must be 4 to 6 digits.')
  }
  return pin
}

export function isHashedPin(stored: string) {
  return stored.startsWith(`${PREFIX}$`)
}

// The pepper lives only in the server, so a copy of the sheet alone cannot test guesses.
async function derive(pin: string, salt: Uint8Array<ArrayBuffer>, iterations: number, pepper: string) {
  const hmac = await crypto.subtle.importKey(
    'raw',
    encoder.encode(pepper),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const peppered = await crypto.subtle.sign('HMAC', hmac, encoder.encode(pin))
  const material = await crypto.subtle.importKey('raw', peppered, 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    material,
    256,
  )
  return new Uint8Array(bits)
}

export async function hashPin(pin: string, pepper: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await derive(pin, salt, ITERATIONS, pepper)
  return [PREFIX, ITERATIONS, base64UrlEncode(salt), base64UrlEncode(hash)].join('$')
}

function sameBytes(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

// A stored value that is not a hash is a temporary PIN an admin typed into the sheet.
export async function verifyPin(pin: string, stored: string, pepper: string) {
  if (!isHashedPin(stored)) return stored.length > 0 && stored === pin
  const [, iterations, salt, hash] = stored.split('$')
  if (!iterations || !salt || !hash) return false
  const derived = await derive(pin, base64UrlDecode(salt), Number(iterations), pepper)
  return sameBytes(derived, base64UrlDecode(hash))
}
