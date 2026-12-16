import { appendRow, getSpreadsheet, type SheetTab } from './sheets.ts'

export type Member = {
  memberId: string
  firstName: string
  lastName: string
  created: boolean
}

const TAB_NAMES = ['role', 'roles', 'member', 'members']

const COLUMN_NAMES = {
  memberId: ['memberid', 'id'],
  firstName: ['firstname', 'fistname', 'givenname', '이름'],
  lastName: ['lastname', 'surname', 'familyname', '성'],
  role: ['role', '역할'],
  active: ['isactive', 'active', '활성'],
}

function normalize(name: string) {
  return name.toLowerCase().replace(/[\s_-]+/g, '')
}

function sameName(a: string, b: string) {
  return a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase()
}

function column(tab: SheetTab, key: keyof typeof COLUMN_NAMES, required: true): string
function column(tab: SheetTab, key: keyof typeof COLUMN_NAMES, required: false): string | undefined
function column(tab: SheetTab, key: keyof typeof COLUMN_NAMES, required: boolean) {
  const found = tab.columns.find((name) => COLUMN_NAMES[key].includes(normalize(name)))
  if (!found && required) {
    throw new Error(`'${tab.name}' 탭에 '${COLUMN_NAMES[key].join("' 또는 '")}' 컬럼이 없습니다.`)
  }
  return found
}

function nextMemberId(ids: string[]) {
  const used = ids.map((id) => /^M(\d+)$/i.exec(id.trim())).map((m) => (m ? Number(m[1]) : 0))
  const next = Math.max(0, ...used) + 1
  return `M${String(next).padStart(3, '0')}`
}

export async function registerMember(firstName: string, lastName: string): Promise<Member> {
  const first = firstName.trim()
  const last = lastName.trim()
  if (!first || !last) throw new Error('Enter both a first name and a last name.')

  const sheet = await getSpreadsheet({ refresh: true })
  const tab = sheet.tabs.find((item) => TAB_NAMES.includes(normalize(item.name)))
  if (!tab) throw new Error("시트에 'Role' 탭이 없습니다.")

  const idColumn = column(tab, 'memberId', true)
  const firstColumn = column(tab, 'firstName', true)
  const lastColumn = column(tab, 'lastName', true)
  const roleColumn = column(tab, 'role', false)
  const activeColumn = column(tab, 'active', false)

  const existing = tab.rows.find(
    (row) => sameName(row[firstColumn], first) && sameName(row[lastColumn], last),
  )
  if (existing) {
    return {
      memberId: existing[idColumn],
      firstName: existing[firstColumn] || first,
      lastName: existing[lastColumn] || last,
      created: false,
    }
  }

  const memberId = nextMemberId(tab.rows.map((row) => row[idColumn]))
  const row = tab.columns.map((name) => {
    if (name === idColumn) return memberId
    if (name === firstColumn) return first
    if (name === lastColumn) return last
    if (name === roleColumn) return 'MEMBER'
    if (name === activeColumn) return 'TRUE'
    return ''
  })
  await appendRow(tab.name, row)

  return { memberId, firstName: first, lastName: last, created: true }
}
