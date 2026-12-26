export type Role = 'ADMIN' | 'PART_LEADER' | 'ACCOUNTANT' | 'MEMBER'

export type MemberProfile = {
  memberId: string
  firstName: string
  lastName: string
  preferredName: string
  gender: string
  part: string
  roles: Role[]
}

export const GENDERS = ['Sister', 'Brother'] as const

export const PARTS: Record<(typeof GENDERS)[number], string[]> = {
  Sister: ['Soprano', 'Alto'],
  Brother: ['Tenor', 'Bass'],
}

export function displayName(member: MemberProfile) {
  return member.preferredName || member.firstName
}

export function hasRole(member: MemberProfile, role: Role) {
  return member.roles.includes(role)
}
