import type { SheetTab, Spreadsheet } from './sheets.ts'

export type Member = {
  memberId: string
  firstName: string
  lastName: string
  part: string
  role: 'ADMIN' | 'MEMBER'
}

const TAB_NAMES = ['role', 'roles', 'member', 'members']

const COLUMN_NAMES = {
  memberId: ['memberid', 'id'],
  email: ['email', 'emailaddress', 'googleemail', '이메일'],
  firstName: ['firstname', 'fistname', 'givenname', '이름'],
  lastName: ['lastname', 'surname', 'familyname', '성'],
  part: ['part', '파트'],
  role: ['role', '역할'],
  active: ['isactive', 'active', '활성'],
}

function normalize(name: string) {
  return name.toLowerCase().replace(/[\s_-]+/g, '')
}

function column(tab: SheetTab, key: keyof typeof COLUMN_NAMES) {
  return tab.columns.find((name) => COLUMN_NAMES[key].includes(normalize(name)))
}

function requiredColumn(tab: SheetTab, key: keyof typeof COLUMN_NAMES) {
  const found = column(tab, key)
  if (!found) {
    throw new Error(`The '${tab.name}' tab has no '${COLUMN_NAMES[key][0]}' column.`)
  }
  return found
}

function sameEmail(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}

// The Role tab decides who may use the app. Only a row whose is_active is TRUE
// lets someone in, so an unfinished row stays locked out.
export function findMember(sheet: Spreadsheet, email: string): Member | null {
  if (!email.trim()) return null
  const tab = sheet.tabs.find((item) => TAB_NAMES.includes(normalize(item.name)))
  if (!tab) throw new Error("The sheet has no 'Role' tab.")

  const emailColumn = requiredColumn(tab, 'email')
  const activeColumn = requiredColumn(tab, 'active')
  const row = tab.rows.find(
    (item) =>
      sameEmail(item[emailColumn], email) && item[activeColumn].trim().toUpperCase() === 'TRUE',
  )
  if (!row) return null

  const value = (key: keyof typeof COLUMN_NAMES) => {
    const name = column(tab, key)
    return name ? row[name].trim() : ''
  }
  return {
    memberId: value('memberId'),
    firstName: value('firstName'),
    lastName: value('lastName'),
    part: value('part'),
    role: value('role').toUpperCase() === 'ADMIN' ? 'ADMIN' : 'MEMBER',
  }
}
