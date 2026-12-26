import { useEffect, useRef, useState } from 'react'
import { apiPost } from '../lib/api'
import { useAuthSettings, useSignedIn, type GoogleSignIn, type SignupDraft } from '../lib/auth'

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

export function LoginPage({ onNeedsSignup }: { onNeedsSignup: (draft: SignupDraft) => void }) {
  const settings = useAuthSettings()
  const signedIn = useSignedIn()
  const buttonRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const clientId = settings.data?.googleClientId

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
      {pending && <p className="muted">Signing in…</p>}
      {error && <p className="error">{error}</p>}
    </section>
  )
}
