export type MemberProfile = {
  memberId: string
  firstName: string
  lastName: string
  part: string
  role: 'ADMIN' | 'MEMBER'
}

export type Session = {
  member: MemberProfile | null
  googleClientId: string
}
