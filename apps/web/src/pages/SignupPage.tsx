import { useState, type FormEvent } from 'react'
import { apiPost } from '../lib/api'
import type { SignupDraft } from '../lib/auth'
import { GENDERS, PARTS } from '../lib/member'

// A null draft means the member has no Google account and signs up with a PIN.
export function SignupPage({ draft, onExit }: { draft: SignupDraft | null; onExit: () => void }) {
  const [firstName, setFirstName] = useState(draft?.firstName ?? '')
  const [lastName, setLastName] = useState(draft?.lastName ?? '')
  const [preferredName, setPreferredName] = useState('')
  const [pin, setPin] = useState('')
  const [pinConfirm, setPinConfirm] = useState('')
  const [gender, setGender] = useState<(typeof GENDERS)[number] | ''>('')
  const [part, setPart] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)
  const parts = gender ? PARTS[gender] : []

  function chooseGender(value: string) {
    const next = GENDERS.find((item) => item === value) ?? ''
    setGender(next)
    if (!next || !PARTS[next].includes(part)) setPart('')
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!draft && pin !== pinConfirm) {
      setError('The two PINs do not match.')
      return
    }
    setPending(true)
    setError(null)
    try {
      await apiPost<{ pending: true }>('/auth/signup', {
        ...(draft ? { signupToken: draft.signupToken, preferredName } : { pin }),
        firstName,
        lastName,
        gender,
        part,
      })
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign you up.')
    } finally {
      setPending(false)
    }
  }

  if (sent) {
    return (
      <section className="welcome" role="status">
        <p className="eyebrow">The choir room</p>
        <h1>Thank you, {preferredName.trim() || firstName.trim()}</h1>
        <p className="muted">
          The choir admin needs to approve you first. Once they have, sign in again to see the
          hymns.
        </p>
        <button type="button" className="submit" onClick={onExit}>
          Back to sign in
        </button>
      </section>
    )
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
        {draft && (
          <label className="field">
            <span>Is there a name you'd like to be called? (optional)</span>
            <input
              value={preferredName}
              onChange={(event) => setPreferredName(event.target.value)}
              autoComplete="nickname"
              placeholder={firstName}
            />
          </label>
        )}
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
        {!draft && (
          <>
            <label className="field">
              <span>Choose a PIN (4 to 6 digits)</span>
              <input
                type="password"
                inputMode="numeric"
                pattern="\d{4,6}"
                maxLength={6}
                value={pin}
                onChange={(event) => setPin(event.target.value)}
                autoComplete="new-password"
                required
              />
            </label>
            <label className="field">
              <span>Enter the PIN again</span>
              <input
                type="password"
                inputMode="numeric"
                pattern="\d{4,6}"
                maxLength={6}
                value={pinConfirm}
                onChange={(event) => setPinConfirm(event.target.value)}
                autoComplete="new-password"
                required
              />
            </label>
            <p className="muted">You will sign in with your first name, last name, and this PIN.</p>
          </>
        )}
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
