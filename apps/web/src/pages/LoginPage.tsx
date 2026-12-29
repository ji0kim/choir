import { useEffect, useRef, useState, type FormEvent } from 'react'
import { apiPost } from '../lib/api'
import { useAuthSettings, useSignedIn, type GoogleSignIn, type SignupDraft } from '../lib/auth'
import type { MemberProfile } from '../lib/member'

type GoogleIdentity = {
  accounts: {
    id: {
      initialize: (options: {
        client_id: string
        callback: (response: { credential: string }) => void
      }) => void
      renderButton: (element: HTMLElement, options: Record<string, unknown>) => void
    }
  }
}

declare global {
  interface Window {
    google?: GoogleIdentity
  }
}

let googleScript: Promise<GoogleIdentity> | undefined

function loadGoogle() {
  googleScript ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = () =>
      window.google ? resolve(window.google) : reject(new Error('Could not load Google sign-in.'))
    script.onerror = () => {
      googleScript = undefined
      reject(new Error('Could not load Google sign-in.'))
    }
    document.head.append(script)
  })
  return googleScript
}

const linkButton = {
  background: 'none',
  border: 'none',
  padding: 0,
  color: 'var(--accent)',
  font: 'inherit',
  fontWeight: 600,
  cursor: 'pointer',
}

export function LoginPage({
  onNeedsSignup,
  onPinSignup,
}: {
  onNeedsSignup: (draft: SignupDraft) => void
  onPinSignup: () => void
}) {
  const settings = useAuthSettings()
  const signedIn = useSignedIn()
  const buttonRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [pin, setPin] = useState('')
  const clientId = settings.data?.googleClientId

  async function onPinSubmit(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      const result = await apiPost<{ member: MemberProfile }>('/auth/pin', { firstName, lastName, pin })
      signedIn(result.member)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign you in.')
    } finally {
      setPending(false)
    }
  }

  useEffect(() => {
    if (!clientId) return
    let cancelled = false

    async function signIn(credential: string) {
      setPending(true)
      setError(null)
      try {
        const result = await apiPost<GoogleSignIn>('/auth/google', { credential })
        if ('member' in result) signedIn(result.member)
        else onNeedsSignup(result)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Google sign-in failed.')
      } finally {
        setPending(false)
      }
    }

    loadGoogle()
      .then((google) => {
        if (cancelled || !buttonRef.current) return
        google.accounts.id.initialize({
          client_id: clientId,
          callback: ({ credential }) => void signIn(credential),
        })
        google.accounts.id.renderButton(buttonRef.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: 300,
        })
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message)
      })

    return () => {
      cancelled = true
    }
  }, [clientId, signedIn, onNeedsSignup])

  return (
    <section className="welcome">
      <p className="eyebrow">The choir room</p>
      <h1>Welcome</h1>
      <p className="muted">Sign in to see this week's hymns and notices.</p>
      {settings.isPending && <p className="muted">Loading…</p>}
      {settings.error && <p className="error">{settings.error.message}</p>}
      {settings.data && !clientId && <p className="error">Google sign-in is not set up yet.</p>}
      <div ref={buttonRef} style={{ margin: '24px 0' }} />
      <p className="muted">No Google account? Sign in with your name and PIN.</p>
      <form onSubmit={onPinSubmit}>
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
          <span>PIN</span>
          <input
            type="password"
            inputMode="numeric"
            pattern="\d{4,6}"
            maxLength={6}
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="submit" type="submit" disabled={pending}>
          {pending ? 'Signing in…' : 'Sign in with PIN'}
        </button>
      </form>
      <p className="muted" style={{ marginTop: 16 }}>
        New and no Google account?{' '}
        <button type="button" onClick={onPinSignup} style={linkButton}>
          Sign up with a PIN
        </button>
      </p>
    </section>
  )
}
