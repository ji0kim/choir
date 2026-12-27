import assert from 'node:assert/strict'
import { before, test } from 'node:test'
import { handleApi, type ApiConfig } from './handler.ts'
import { createSession } from './session.ts'
import type { SheetTab, Spreadsheet } from './sheets.ts'

const CLIENT_ID = 'choir.apps.googleusercontent.com'
const SECRET = 'a-test-secret-that-is-long-enough-to-use'
const ORIGIN = 'https://choir.example'

function tab(name: string, columns: string[], ...values: string[][]): SheetTab {
  return {
    name,
    hidden: false,
    columns,
    rows: values.map((row) => Object.fromEntries(columns.map((c, i) => [c, row[i] ?? '']))),
    links: values.map(() => ({})),
    rowNumbers: values.map((_, i) => i + 2),
  }
}

function roleTab(...rows: string[][]) {
  return tab('Role', ['member_id', 'email', 'fist_name', 'last_name', 'part', 'role', 'is_active'], ...rows)
}

const people = roleTab(
  ['M001', 'Admin@example.com', 'Ada', 'Lee', 'Alto', 'ADMIN', 'TRUE'],
  ['M002', 'member@example.com', 'Ben', 'Kim', 'Bass', 'MEMBER', 'TRUE'],
  ['M003', 'left@example.com', 'Cho', 'Park', 'Tenor', 'MEMBER', 'FALSE'],
  ['M004', 'unfinished@example.com', 'Dee', 'Yun', 'Alto', 'MEMBER', ''],
)

function config(...tabs: SheetTab[]): ApiConfig {
  const sheet: Spreadsheet = {
    title: 'Choir',
    tabs: tabs.length > 0 ? tabs : [people, tab('Songs', ['song'], ['Amazing Grace'])],
    fetchedAt: '2026-12-27T00:00:00.000Z',
  }
  return { googleClientId: CLIENT_ID, sessionSecret: SECRET, getSpreadsheet: async () => sheet }
}

type KeyPair = { publicKey: CryptoKey; privateKey: CryptoKey }

let googleKeys: KeyPair
let otherKeys: KeyPair

const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }

function encode(value: unknown) {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

async function googleToken(claims: Record<string, unknown> = {}, keys = googleKeys, alg = 'RS256') {
  const payload = {
    iss: 'https://accounts.google.com',
    aud: CLIENT_ID,
    exp: Math.floor(Date.now() / 1000) + 600,
    email: 'member@example.com',
    email_verified: true,
    ...claims,
  }
  const signed = `${encode({ alg, kid: 'k1' })}.${encode(payload)}`
  const signature = await crypto.subtle.sign(algorithm.name, keys.privateKey, Buffer.from(signed))
  return `${signed}.${Buffer.from(signature).toString('base64url')}`
}

function signIn(credential: string, api = config()) {
  return handleApi(
    new Request(`${ORIGIN}/api/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential }),
    }),
    api,
  )
}

function get(path: string, cookie = '', api = config()) {
  return handleApi(new Request(`${ORIGIN}${path}`, { headers: { Cookie: cookie } }), api)
}

async function cookieFor(email: string, secret = SECRET, now = Date.now()) {
  return `__Host-choir_session=${await createSession(email, secret, now)}`
}

before(async () => {
  const generate = () =>
    crypto.subtle.generateKey(
      { ...algorithm, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) },
      true,
      ['sign', 'verify'],
    )
  ;[googleKeys, otherKeys] = await Promise.all([generate(), generate()])
  const jwk = await crypto.subtle.exportKey('jwk', googleKeys.publicKey)
  globalThis.fetch = async () => Response.json({ keys: [{ ...jwk, kid: 'k1' }] })
})

test('AC-001-01: a listed member signs in and the session works', async () => {
  const response = await signIn(await googleToken())
  assert.equal(response.status, 200)
  const setCookie = response.headers.get('Set-Cookie') ?? ''
  assert.match(setCookie, /^__Host-choir_session=.+; Path=\/; HttpOnly; SameSite=Lax; .*Secure$/)

  const session = await get('/api/session', setCookie.split(';')[0])
  const { member } = (await session.json()) as { member: { firstName: string } }
  assert.equal(member.firstName, 'Ben')
})

test('AC-001-02: unlisted, inactive and unfinished rows are refused', async () => {
  for (const email of ['stranger@example.com', 'left@example.com', 'unfinished@example.com']) {
    const response = await signIn(await googleToken({ email }))
    assert.equal(response.status, 403, email)
    assert.equal(response.headers.get('Set-Cookie'), null)
  }
})

test('AC-001-03: a token that is not a valid Google token for this app is refused', async () => {
  const [header, , signature] = (await googleToken()).split('.')
  const swapped = encode({ iss: 'https://accounts.google.com', aud: CLIENT_ID, exp: 9e9, email: 'admin@example.com', email_verified: true })
  const tokens = {
    'another app': await googleToken({ aud: 'other' }),
    'another issuer': await googleToken({ iss: 'https://evil.example' }),
    expired: await googleToken({ exp: Math.floor(Date.now() / 1000) - 1 }),
    'unverified email': await googleToken({ email_verified: false }),
    'another key': await googleToken({}, otherKeys),
    'no algorithm': await googleToken({}, googleKeys, 'none'),
    'changed payload': `${header}.${swapped}.${signature}`,
    nonsense: 'a.b.c',
    empty: '',
  }
  for (const [name, token] of Object.entries(tokens)) {
    assert.equal((await signIn(token)).status, 401, name)
  }
})

test('AC-001-04: choir data needs a session', async () => {
  const forged = [
    '',
    '__Host-choir_session=nonsense',
    await cookieFor('member@example.com', 'another-secret-that-is-long-enough-too'),
    await cookieFor('member@example.com', SECRET, Date.now() - 31 * 24 * 60 * 60 * 1000),
  ]
  const paths = ['home', 'songs', 'orchestra', 'services', 'notices', 'spreadsheet', 'constructor']
  for (const cookie of forged) {
    for (const path of paths) {
      assert.equal((await get(`/api/${path}`, cookie)).status, 401, path)
    }
  }
  assert.equal((await get('/api/songs', await cookieFor('member@example.com'))).status, 200)
})

test('AC-001-05: a session ends when the member is switched off', async () => {
  const cookie = await cookieFor('left@example.com')
  assert.equal((await get('/api/songs', cookie)).status, 401)
})

test('AC-001-06: only an admin can open the sheet inspector', async () => {
  const path = '/api/spreadsheet'
  assert.equal((await get(path, await cookieFor('member@example.com'))).status, 403)
  const response = await get(path, await cookieFor('admin@example.com'))
  const { tabs } = (await response.json()) as { tabs: SheetTab[] }
  assert.deepEqual(
    tabs.map((item) => item.name),
    ['Songs'],
  )
})

test('a hidden Role tab still lets members in and is never shown', async () => {
  const api = config({ ...people, hidden: true }, tab('Songs', ['song']))
  assert.equal((await get('/api/songs', await cookieFor('member@example.com'), api)).status, 200)
})

test('setup problems are explained to an admin only', async () => {
  const api = config(people)
  const read = async (email: string) => {
    const response = await get('/api/songs', await cookieFor(email), api)
    return (await response.json()) as { error: string }
  }
  assert.match((await read('admin@example.com')).error, /songs/)
  assert.match((await read('member@example.com')).error, /Something went wrong/)
})

test('a missing or short secret lets nobody in', async () => {
  for (const sessionSecret of [undefined, '', 'short']) {
    const api = { ...config(), sessionSecret }
    assert.equal((await get('/api/songs', '', api)).status, 500)
    assert.equal((await signIn(await googleToken(), api)).status, 500)
  }
})

test('signing out clears the cookie', async () => {
  const response = await handleApi(new Request(`${ORIGIN}/api/session`, { method: 'DELETE' }), config())
  assert.match(response.headers.get('Set-Cookie') ?? '', /^__Host-choir_session=;.*Max-Age=0/)
})
