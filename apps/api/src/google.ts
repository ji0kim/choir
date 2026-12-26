import { HttpError } from './errors.ts'
import { base64UrlDecode, decodeJson } from './session.ts'

const CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs'
const ISSUERS = ['accounts.google.com', 'https://accounts.google.com']

type GoogleKey = { kid?: string; kty?: string; alg?: string; use?: string; n?: string; e?: string }

type GoogleClaims = {
  iss?: string
  aud?: string
  exp?: number
  email?: string
  email_verified?: boolean | string
  given_name?: string
  family_name?: string
}

export type GoogleProfile = {
  email: string
  firstName: string
  lastName: string
}

let cachedKeys: { value: GoogleKey[]; expiresAt: number } | undefined

async function googleKeys(refresh: boolean) {
  if (!refresh && cachedKeys && cachedKeys.expiresAt > Date.now()) return cachedKeys.value
  const response = await fetch(CERTS_URL)
  if (!response.ok) throw new Error(`Could not load Google sign-in keys (${response.status})`)
  const body = (await response.json()) as { keys?: GoogleKey[] }
  const maxAge = /max-age=(\d+)/.exec(response.headers.get('cache-control') ?? '')
  cachedKeys = {
    value: body.keys ?? [],
    expiresAt: Date.now() + (maxAge ? Number(maxAge[1]) : 3600) * 1000,
  }
  return cachedKeys.value
}

async function findKey(kid: string) {
  return (
    (await googleKeys(false)).find((key) => key.kid === kid) ??
    (await googleKeys(true)).find((key) => key.kid === kid)
  )
}

export async function verifyGoogleCredential(credential: string, clientId: string): Promise<GoogleProfile> {
  const failed = new HttpError(401, 'Google sign-in failed. Try again.')
  const [header, payload, signature] = credential.split('.')
  if (!header || !payload || !signature) throw failed

  const { alg, kid } = decodeJson<{ alg?: string; kid?: string }>(header) ?? {}
  if (alg !== 'RS256' || !kid) throw failed
  const jwk = await findKey(kid)
  if (!jwk) throw failed

  const key = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  )
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    base64UrlDecode(signature),
    new TextEncoder().encode(`${header}.${payload}`),
  )
  if (!valid) throw failed

  const claims = decodeJson<GoogleClaims>(payload)
  if (
    !claims ||
    !ISSUERS.includes(claims.iss ?? '') ||
    claims.aud !== clientId ||
    typeof claims.exp !== 'number' ||
    claims.exp < Date.now() / 1000
  ) {
    throw failed
  }
  if (!claims.email || String(claims.email_verified) !== 'true') {
    throw new HttpError(401, 'Your Google email is not verified.')
  }

  return {
    email: claims.email.toLowerCase(),
    firstName: claims.given_name ?? '',
    lastName: claims.family_name ?? '',
  }
}
