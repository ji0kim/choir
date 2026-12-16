export type SavedMember = {
  memberId: string
  firstName: string
  lastName: string
}

const KEY = 'choir-member'

export function readMember(): SavedMember | null {
  const raw = localStorage.getItem(KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as SavedMember
    if (!parsed.firstName || !parsed.lastName) return null
    return parsed
  } catch {
    return null
  }
}

export function saveMember(member: SavedMember) {
  localStorage.setItem(KEY, JSON.stringify(member))
}