import { HttpError } from './errors.ts'
import type { SheetTab, Spreadsheet } from './sheets.ts'

export const GENDERS = ['Sister', 'Brother'] as const
export const PARTS: Record<(typeof GENDERS)[number], string[]> = {
  Sister: ['Soprano', 'Alto'],
  Brother: ['Tenor', 'Bass'],
}

export const ROLES = ['ADMIN', 'PART_LEADER', 'ACCOUNTANT', 'MEMBER'] as const
export type Role = (typeof ROLES)[number]

export type Member = {
  memberId: string
  firstName: string
  lastName: string
  preferredName: string
  gender: string
  part: string
  roles: Role[]
}

export type Profile = {
  firstName: string
  lastName: string
  preferredName: string
  gender: (typeof GENDERS)[number]
  part: string
}

export type CellValue = string | boolean
export type CellUpdate = { sheetRow: number; columnIndex: number; value: CellValue }

const TAB_NAMES = ['role', 'roles', 'member', 'members']

const COLUMN_NAMES = {
  memberId: ['memberid', 'id'],
  firstName: ['firstname', 'fistname', 'givenname', '이름'],
  lastName: ['lastname', 'surname', 'familyname', '성'],
  preferredName: ['preferredname', 'nickname', 'displayname'],
  gender: ['gender', '성별'],
  part: ['part', '파트'],
  role: ['role', 'roles', '역할'],
  email: ['email', '이메일'],
  authCode: ['authcode', 'pin'],
  active: ['isactive', 'active', '활성'],
}

type ColumnKey = keyof typeof COLUMN_NAMES

const HEADERS: Record<ColumnKey, string> = {
  memberId: 'member_id',
  firstName: 'first_name',
  lastName: 'last_name',
  preferredName: 'preferred_name',
  gender: 'gender',
  part: 'part',
  role: 'role',
  email: 'email',
  authCode: 'auth_code',
  active: 'is_active',
}

function normalize(name: string) {
  return name.toLowerCase().replace(/[\s_-]+/g, '')
}

function sameText(a: string | undefined, b: string) {
  return (a ?? '').trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase()
}

function keyOf(columnName: string) {
  return (Object.keys(COLUMN_NAMES) as ColumnKey[]).find((key) =>
    COLUMN_NAMES[key].includes(normalize(columnName)),
  )
}

function column(tab: SheetTab, key: ColumnKey) {
  return tab.columns.find((name) => keyOf(name) === key)
}

export function cellAt(tab: SheetTab, index: number, key: ColumnKey) {
  const name = column(tab, key)
  return name ? (tab.rows[index][name] ?? '').trim() : ''
}

export function columnIndex(tab: SheetTab, key: ColumnKey) {
  const name = column(tab, key)
  if (!name) throw new Error(`The '${tab.name}' tab has no '${HEADERS[key]}' column.`)
  return tab.columns.indexOf(name)
}

export function rosterTab(sheet: Spreadsheet) {
  const tab = sheet.tabs.find((item) => TAB_NAMES.includes(normalize(item.name)))
  if (!tab) throw new Error("The sheet has no 'Role' tab.")
  return tab
}

export function parseRoles(value: string): Role[] {
  const named = value
    .split(/[,;/]/)
    .map((item) => item.trim().toUpperCase().replace(/[\s-]+/g, '_'))
    .filter((item): item is Role => (ROLES as readonly string[]).includes(item))
  return [...new Set<Role>([...named, 'MEMBER'])]
}

// Only TRUE lets someone in, so an empty cell counts as waiting for approval.
export function isActive(tab: SheetTab, index: number) {
  return cellAt(tab, index, 'active').toUpperCase() === 'TRUE'
}

export function memberAt(tab: SheetTab, index: number): Member {
  return {
    memberId: cellAt(tab, index, 'memberId'),
    firstName: cellAt(tab, index, 'firstName'),
    lastName: cellAt(tab, index, 'lastName'),
    preferredName: cellAt(tab, index, 'preferredName'),
    gender: cellAt(tab, index, 'gender'),
    part: cellAt(tab, index, 'part'),
    roles: parseRoles(cellAt(tab, index, 'role')),
  }
}

export function findByEmail(tab: SheetTab, email: string) {
  return tab.rows.findIndex((_, index) => sameText(cellAt(tab, index, 'email'), email))
}

export function findById(tab: SheetTab, memberId: string) {
  return tab.rows.findIndex((_, index) => cellAt(tab, index, 'memberId') === memberId)
}

export function findByName(tab: SheetTab, firstName: string, lastName: string) {
  return tab.rows.findIndex(
    (_, index) =>
      sameText(cellAt(tab, index, 'firstName'), firstName) &&
      sameText(cellAt(tab, index, 'lastName'), lastName),
  )
}

const MAX_NAME_LENGTH = 50

export function parseProfile(input: {
  firstName?: unknown
  lastName?: unknown
  preferredName?: unknown
  gender?: unknown
  part?: unknown
}): Profile {
  const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
  const firstName = text(input.firstName)
  const lastName = text(input.lastName)
  const gender = GENDERS.find((item) => item.toLowerCase() === text(input.gender).toLowerCase())
  if (!firstName || !lastName) throw new HttpError(400, 'Enter both a first name and a last name.')
  const preferredName = text(input.preferredName)
  if ([firstName, lastName, preferredName].some((name) => name.length > MAX_NAME_LENGTH)) {
    throw new HttpError(400, `Names can be up to ${MAX_NAME_LENGTH} characters.`)
  }
  if (!gender) throw new HttpError(400, 'Choose Sister or Brother.')
  const part = PARTS[gender].find((item) => item.toLowerCase() === text(input.part).toLowerCase())
  if (!part) throw new HttpError(400, `${gender} can sing ${PARTS[gender].join(' or ')}.`)
  return { firstName, lastName, preferredName, gender, part }
}

function nextMemberId(tab: SheetTab) {
  const used = tab.rows.map((_, index) => /^M(\d+)$/i.exec(cellAt(tab, index, 'memberId')))
  const next = Math.max(0, ...used.map((match) => (match ? Number(match[1]) : 0))) + 1
  return `M${String(next).padStart(3, '0')}`
}

// A new member waits with is_active FALSE until an admin sets it to TRUE.
// Missing columns are added to the header row before the new row is appended.
export function newMemberRow(tab: SheetTab, values: Partial<Record<ColumnKey, string>>) {
  const memberId = nextMemberId(tab)
  const all: Partial<Record<ColumnKey, CellValue>> = {
    ...values,
    memberId,
    role: 'MEMBER',
    active: false,
  }
  const columns = [...tab.columns]
  const headerUpdates: CellUpdate[] = []
  for (const key of Object.keys(all) as ColumnKey[]) {
    if (columns.some((name) => keyOf(name) === key)) continue
    headerUpdates.push({ sheetRow: 1, columnIndex: columns.length, value: HEADERS[key] })
    columns.push(HEADERS[key])
  }
  const row = columns.map((name) => {
    const key = keyOf(name)
    return key ? (all[key] ?? '') : ''
  })
  return { headerUpdates, row }
}
