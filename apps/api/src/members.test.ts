import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ProfileError, registerMember } from './members.ts'

const valid = { firstName: 'Ada', lastName: 'Lee', gender: 'Sister', part: 'Alto' }

test('an invalid profile is rejected before the sheet is read', async () => {
  const invalid = [
    null,
    { ...valid, firstName: '  ' },
    { ...valid, firstName: 7 },
    { ...valid, lastName: 'x'.repeat(51) },
    { ...valid, part: 'Bass' },
  ]
  for (const profile of invalid) {
    await assert.rejects(registerMember(profile), ProfileError)
  }
})
