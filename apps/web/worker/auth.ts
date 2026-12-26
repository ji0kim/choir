type ServiceAccount = {
  client_email: string
  private_key: string
  token_uri?: string
}

export type WorkerEnv = {
  ASSETS: { fetch: (request: Request) => Response | Promise<Response> }
  GOOGLE_SERVICE_ACCOUNT_JSON?: string
  SPREADSHEET_ID?: string
  CACHE_TTL_SECONDS?: string
  SESSION_SECRET?: string
  GOOGLE_CLIENT_ID?: string
  PIN_PEPPER?: string
}

let cachedToken: { value: string; expiresAt: number } | undefined

function base64Url(data: ArrayBuffer | string) {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

function pemToPkcs8(pem: string) {
  const b64 = pem
    .replace(/-----BEGIN [^-]+-----/, '')
    .replace(/-----END [^-]+-----/, '')
    .replace(/\s+/g, '')
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes.buffer
}

function parseServiceAccount(raw: string | undefined): ServiceAccount {
  if (!raw) {
    throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON is not set on the Worker.')
  }
  const parsed = JSON.parse(raw) as ServiceAccount
  if (!parsed.client_email || !parsed.private_key) {
    throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON is missing client_email or private_key.')
  }
  return parsed
}

async function signJwt(account: ServiceAccount) {
  const now = Math.floor(Date.now() / 1000)
  const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const payload = base64Url(
    JSON.stringify({
      iss: account.client_email,
      scope: 'https://www.googleapis.com/auth/spreadsheets',
      aud: account.token_uri ?? 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    }),
  )
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToPkcs8(account.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(`${header}.${payload}`),
  )
  return `${header}.${payload}.${base64Url(signature)}`
}

export async function getAccessToken(env: WorkerEnv) {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value

  const account = parseServiceAccount(env.GOOGLE_SERVICE_ACCOUNT_JSON)
  const assertion = await signJwt(account)
  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion,
  })
  const response = await fetch(account.token_uri ?? 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  const result = (await response.json()) as { access_token?: string; expires_in?: number; error?: string }
  if (!response.ok || !result.access_token) {
    throw new Error(result.error ?? `Google token request failed (${response.status})`)
  }
  cachedToken = {
    value: result.access_token,
    expiresAt: Date.now() + (result.expires_in ?? 3600) * 1000,
  }
  return cachedToken.value
}
