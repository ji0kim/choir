import assert from 'node:assert/strict'
import { before, beforeEach, test } from 'node:test'
import {
  currentMember,
  requireSession,
  signInWithGoogle,
  signInWithPin,
  signUp,
  type AuthConfig,
  type AuthResponse,
  type SheetStore,
} from './accounts.ts'
import { HttpError } from './errors.ts'
import type { SheetTab } from './sheets.ts'

const config: AuthConfig = {
  sessionSecret: 'a-test-secret-that-is-long-enough-to-use',
  googleClientId: 'choir.apps.googleusercontent.com',
  pinPepper: 'a-test-pepper',
  secureCookies: true,
}

const columns = ['member_id', 'fist_name', 'last_name', 'preferred_name', 'gender', 'part', 'role', 'email', 'auth_code', 'is_active']

const profile = { firstName: 'Ben', lastName: 'Kim', gender: 'Brother', part: 'Bass' }
const ada = ['M001', 'Ada', 'Lee', '', 'Sister', 'Alto', 'ADMIN', 'ada@example.com', '', 'TRUE']

let role: SheetTab
let store: SheetStore

function toRow(values: (string | boolean)[]) {
  return Object.fromEntries(columns.map((name, i) => [name, String(values[i] ?? '').replace(/^(true|false)$/, (v) => v.toUpperCase())]))
}

beforeEach(() => {
  role = { name: 'Role', hidden: true, columns, rows: [toRow(ada)], links: [{}], rowNumbers: [2] }
  store = {
    getSpreadsheet: async () => ({ title: 'Choir', tabs: [role], fetchedAt: '' }),
    appendRow: async (_, values) => {
      role.rows.push(toRow(values))
      role.links.push({})
      role.rowNumbers.push(role.rows.length + 1)
    },
    updateCells: async (_, updates) => {
      for (const { sheetRow, columnIndex, value } of updates) {
        if (sheetRow > 1) role.rows[sheetRow - 2][columns[columnIndex]] = String(value)
      }
    },
  }
})

let keys: { publicKey: CryptoKey; privateKey: CryptoKey }
const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }

before(async () => {
  keys = await crypto.subtle.generateKey(
    { ...algorithm, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) },
    true,
    ['sign', 'verify'],
  )
  const jwk = await crypto.subtle.exportKey('jwk', keys.publicKey)
  globalThis.fetch = async () => Response.json({ keys: [{ ...jwk, kid: 'k1' }] })
})

async function googleToken(claims: Record<string, unknown> = {}) {
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const signed = `${encode({ alg: 'RS256', kid: 'k1' })}.${encode({
    iss: 'https://accounts.google.com',
    aud: config.googleClientId,
    exp: Math.floor(Date.now() / 1000) + 600,
    email: 'ben@example.com',
    email_verified: true,
    ...claims,
  })}`
  const signature = await crypto.subtle.sign(algorithm.name, keys.privateKey, Buffer.from(signed))
  return `${signed}.${Buffer.from(signature).toString('base64url')}`
}

const cookieOf = (response: AuthResponse) => response.cookie?.split(';')[0]
const refused = (status: number) => (error: unknown) =>
  error instanceof HttpError && error.status === status

test('AC-013-14: a PIN sign-up sees nothing until an admin approves it', async () => {
  const response = await signUp(store, config, { ...profile, pin: '4821' })
  assert.deepEqual(response, { status: 202, body: { pending: true } })
  assert.equal(role.rows[1].is_active, 'FALSE')
  assert.equal(role.rows[1].role, 'MEMBER')
  assert.match(role.rows[1].auth_code, /^pbkdf2\$/)

  const pin = { firstName: 'Ben', lastName: 'Kim', pin: '4821' }
  await assert.rejects(signInWithPin(store, config, pin), refused(403))

  role.rows[1].is_active = 'TRUE'
  const cookie = cookieOf(await signInWithPin(store, config, pin))
  assert.equal((await requireSession(store, config, cookie)).firstName, 'Ben')
})

test('AC-013-14: a Google sign-up sees nothing until an admin approves it', async () => {
  const first = await signInWithGoogle(store, config, await googleToken())
  const { signupToken } = first.body as { signupToken: string }
  assert.equal(first.cookie, undefined)

  const response = await signUp(store, config, { ...profile, signupToken })
  assert.deepEqual(response, { status: 202, body: { pending: true } })
  assert.equal(role.rows[1].email, 'ben@example.com')
  await assert.rejects(signInWithGoogle(store, config, await googleToken()), refused(403))

  role.rows[1].is_active = 'TRUE'
  assert.ok(cookieOf(await signInWithGoogle(store, config, await googleToken())))
})

test('a sign-up token is not a session', async () => {
  const { body } = await signInWithGoogle(store, config, await googleToken())
  const { signupToken } = body as { signupToken: string }
  await assert.rejects(requireSession(store, config, `choir_session=${signupToken}`), refused(401))
})

test('an empty is_active cell does not let anyone in', async () => {
  role.rows[0].is_active = ''
  await assert.rejects(
    signInWithGoogle(store, config, await googleToken({ email: 'ada@example.com' })),
    refused(403),
  )
})

test('AC-013-11 and AC-013-12: role and is_active changes apply to an open session', async () => {
  const cookie = cookieOf(
    await signInWithGoogle(store, config, await googleToken({ email: 'ada@example.com' })),
  )
  await requireSession(store, config, cookie, 'ADMIN')

  role.rows[0].role = 'MEMBER'
  await assert.rejects(requireSession(store, config, cookie, 'ADMIN'), refused(403))

  role.rows[0].is_active = 'FALSE'
  await assert.rejects(requireSession(store, config, cookie), refused(401))
  assert.equal((await currentMember(store, config, cookie)).status, 401)
})

test('Google tokens for another app, expired or unverified are refused', async () => {
  const wrong = [{ aud: 'other' }, { iss: 'https://evil.example' }, { exp: 1 }, { email_verified: false }]
  for (const claims of wrong) {
    await assert.rejects(signInWithGoogle(store, config, await googleToken(claims)), refused(401))
  }
})

test('AC-013-08: a taken name, a long name and a wrong part are refused', async () => {
  const pin = '4821'
  await assert.rejects(signUp(store, config, { ...profile, firstName: 'ada', lastName: 'LEE', pin }), refused(409))
  await assert.rejects(signUp(store, config, { ...profile, firstName: 'x'.repeat(51), pin }), refused(400))
  await assert.rejects(signUp(store, config, { ...profile, part: 'Alto', pin }), refused(400))
  assert.equal(role.rows.length, 1)
})

test('AC-011-05: five wrong PINs lock the name', async () => {
  await signUp(store, config, { ...profile, firstName: 'Cho', pin: '4821' })
  role.rows[1].is_active = 'TRUE'
  const attempt = (pin: string) => signInWithPin(store, config, { firstName: 'Cho', lastName: 'Kim', pin })
  for (let i = 0; i < 5; i++) await assert.rejects(attempt('0000'), refused(401))
  await assert.rejects(attempt('4821'), refused(429))
})
