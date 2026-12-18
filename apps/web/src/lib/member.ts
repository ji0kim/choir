export type MemberProfile = {
  memberId: string
  firstName: string
  lastName: string
  gender: 'Sister' | 'Brother'
  part: string
}

export const GENDERS = ['Sister', 'Brother'] as const

export const PARTS: Record<(typeof GENDERS)[number], string[]> = {
  Sister: ['Soprano', 'Alto'],
  Brother: ['Bass', 'Tenor'],
}
