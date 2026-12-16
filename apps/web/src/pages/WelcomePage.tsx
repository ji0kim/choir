import { useState, type FormEvent } from 'react'
import { apiPost } from '../lib/api'
import { saveMember, type SavedMember } from '../lib/member'

export function WelcomePage({ onContinue }: { onContinue: (member: SavedMember) => void }) {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      const member = await apiPost<SavedMember>('/members', { firstName, lastName })
      saveMember(member)
      onContinue(member)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your name.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="welcome">
      <h1>Welcome</h1>
      <p className="muted">Enter your name to continue. You only need to do this once on this device.</p>
      <form onSubmit={onSubmit}>
        <label className="field">
          <span>First name</span>
          <input
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            autoComplete="given-name"
            required
          />
        </label>
        <label className="field">
          <span>Last name</span>
          <input
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
            autoComplete="family-name"
            required
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="submit" type="submit" disabled={pending}>
          {pending ? 'Saving…' : 'Continue'}
        </button>
      </form>
    </section>
  )
}