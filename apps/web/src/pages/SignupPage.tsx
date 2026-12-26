import { useState, type FormEvent } from 'react'
import { apiPost } from '../lib/api'
import { useSignedIn, type SignupDraft } from '../lib/auth'
import { GENDERS, PARTS, type MemberProfile } from '../lib/member'

export function SignupPage({ draft, onExit }: { draft: SignupDraft; onExit: () => void }) {
  const signedIn = useSignedIn()
  const [firstName, setFirstName] = useState(draft.firstName)
  const [lastName, setLastName] = useState(draft.lastName)
  const [preferredName, setPreferredName] = useState('')
  const [gender, setGender] = useState<(typeof GENDERS)[number] | ''>('')
  const [part, setPart] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const parts = gender ? PARTS[gender] : []

  function chooseGender(value: string) {
    const next = GENDERS.find((item) => item === value) ?? ''
    setGender(next)
    if (!next || !PARTS[next].includes(part)) setPart('')
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      const member = await apiPost<MemberProfile>('/auth/signup', {
        signupToken: draft.signupToken,
        firstName,
        lastName,
        preferredName,
        gender,
        part,
      })
      signedIn(member)
      onExit()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign you up.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="welcome">
      <p className="eyebrow">The choir room</p>
      <h1>Welcome</h1>
      <p className="muted">Tell us your name and part. This is saved to the choir sheet.</p>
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
        <label className="field">
          <span>Is there a name you'd like to be called? (optional)</span>
          <input
            value={preferredName}
            onChange={(event) => setPreferredName(event.target.value)}
            autoComplete="nickname"
            placeholder={firstName}
          />
        </label>
        <label className="field">
          <span>Gender</span>
          <select value={gender} onChange={(event) => chooseGender(event.target.value)} required>
            <option value="">Choose</option>
            {GENDERS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Part</span>
          <select
            value={part}
            onChange={(event) => setPart(event.target.value)}
            disabled={!gender}
            required
          >
            <option value="">{gender ? 'Choose' : 'Choose a gender first'}</option>
            {parts.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        {error && <p className="error">{error}</p>}
        <button className="submit" type="submit" disabled={pending}>
          {pending ? 'Saving…' : 'Continue'}
        </button>
        <button className="button" type="button" onClick={onExit} style={buttonReset}>
          Back to sign in
        </button>
      </form>
    </section>
  )
}

const buttonReset = { background: 'none', font: 'inherit', marginTop: 16, cursor: 'pointer' }
