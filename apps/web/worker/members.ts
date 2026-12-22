import type { SheetTab } from '../../api/src/sheets.ts'
import { appendRow, getSpreadsheet, updateCells, type WorkerEnv } from './sheets.ts'

export type Member = {
  memberId: string
  firstName: string
  lastName: string
  gender: 'Sister' | 'Brother'
  part: string
  created: boolean
}

export type ProfileInput = {
  firstName?: unknown
  lastName?: unknown
  gender?: unknown
  part?: unknown
}

const TAB_NAMES = ['role', 'roles', 'member', 'members']

const GENDERS = ['Sister', 'Brother'] as const
const PARTS: Record<(typeof GENDERS)[number], string[]> = {
  Sister: ['Soprano', 'Alto'],
  Brother: ['Bass', 'Tenor'],
}

const COLUMN_NAMES = {
  memberId: ['memberid', 'id'],
  firstName: ['firstname', 'fistname', 'givenname', '이름'],
  lastName: ['lastname', 'surname', 'familyname', '성'],
  gender: ['gender', '성별'],
  part: ['part', '파트'],
  role: ['role', '역할'],
  active: ['isactive', 'active', '활성'],
}

function normalize(name: string) {
  return name.toLowerCase().replace(/[\s_-]+/g, '')
}

function sameName(a: string, b: string) {
  return a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase()
}

function column(tab: SheetTab, key: keyof typeof COLUMN_NAMES) {
  return tab.columns.find((name) => COLUMN_NAMES[key].includes(normalize(name)))
}

function requiredColumn(tab: SheetTab, key: keyof typeof COLUMN_NAMES) {
  const found = column(tab, key)
  if (!found) {
    throw new Error(`'${tab.name}' 탭에 '${COLUMN_NAMES[key].join("' 또는 '")}' 컬럼이 없습니다.`)
  }
  return found
}

function nextMemberId(ids: string[]) {
  const used = ids.map((id) => /^M(\d+)$/i.exec(id.trim())).map((m) => (m ? Number(m[1]) : 0))
  const next = Math.max(0, ...used) + 1
  return `M${String(next).padStart(3, '0')}`
}

const MAX_NAME_LENGTH = 50

export class ProfileError extends Error {}

function text(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

function parseProfile(input: ProfileInput | null) {
  const first = text(input?.firstName)
  const last = text(input?.lastName)
  const gender = text(input?.gender)
  const part = text(input?.part)
  const chosenGender = GENDERS.find((item) => item.toLowerCase() === gender.toLowerCase())
  if (!first || !last) throw new ProfileError('Enter both a first name and a last name.')
  if (first.length > MAX_NAME_LENGTH || last.length > MAX_NAME_LENGTH) {
    throw new ProfileError(`Names can be up to ${MAX_NAME_LENGTH} characters.`)
  }
  if (!chosenGender) throw new ProfileError('Choose Sister or Brother.')
  const chosenPart = PARTS[chosenGender].find((item) => item.toLowerCase() === part.toLowerCase())
  if (!chosenPart) throw new ProfileError(`${chosenGender} can sing ${PARTS[chosenGender].join(' or ')}.`)
  return { first, last, gender: chosenGender, part: chosenPart }
}

export async function registerMember(
  env: WorkerEnv,
  input: ProfileInput | null,
): Promise<Member> {
  const profile = parseProfile(input)
  const sheet = await getSpreadsheet(env, { refresh: true })
  const tab = sheet.tabs.find((item) => TAB_NAMES.includes(normalize(item.name)))
  if (!tab) throw new Error("시트에 'Role' 탭이 없습니다.")

  const idColumn = requiredColumn(tab, 'memberId')
  const firstColumn = requiredColumn(tab, 'firstName')
  const lastColumn = requiredColumn(tab, 'lastName')
  const partColumn = requiredColumn(tab, 'part')
  let genderColumn = column(tab, 'gender')
  const roleColumn = column(tab, 'role')
  const activeColumn = column(tab, 'active')

  const existingIndex = tab.rows.findIndex(
    (row) => sameName(row[firstColumn], profile.first) && sameName(row[lastColumn], profile.last),
  )

  if (existingIndex >= 0) {
    const sheetRow = tab.rowNumbers[existingIndex]
    const genderIndex = genderColumn ? tab.columns.indexOf(genderColumn) : tab.columns.length
    const updates = [
      { sheetRow, columnIndex: tab.columns.indexOf(partColumn), value: profile.part },
      { sheetRow, columnIndex: genderIndex, value: profile.gender },
    ]
    if (!genderColumn) updates.push({ sheetRow: 1, columnIndex: genderIndex, value: 'gender' })
    await updateCells(env, tab.name, updates)
    return {
      memberId: tab.rows[existingIndex][idColumn],
      firstName: profile.first,
      lastName: profile.last,
      gender: profile.gender,
      part: profile.part,
      created: false,
    }
  }

  const memberId = nextMemberId(tab.rows.map((row) => row[idColumn]))
  const columns = genderColumn ? tab.columns : [...tab.columns, 'gender']
  if (!genderColumn) {
    await updateCells(env, tab.name, [{ sheetRow: 1, columnIndex: tab.columns.length, value: 'gender' }])
    genderColumn = 'gender'
  }
  const row = columns.map((name) => {
    if (name === idColumn) return memberId
    if (name === firstColumn) return profile.first
    if (name === lastColumn) return profile.last
    if (name === genderColumn) return profile.gender
    if (name === partColumn) return profile.part
    if (name === roleColumn) return 'MEMBER'
    if (name === activeColumn) return true
    return ''
  })
  await appendRow(env, tab.name, row)

  return {
    memberId,
    firstName: profile.first,
    lastName: profile.last,
    gender: profile.gender,
    part: profile.part,
    created: true,
  }
}
