import { useEffect, useRef, useState } from 'react'
import { loadGoogleIdentity } from '../lib/google'
import { useSignIn } from '../lib/queries'

export function SignInPage({ clientId }: { clientId: string }) {
  const button = useRef<HTMLDivElement>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const { mutate, isPending, error } = useSignIn()

  useEffect(() => {
    let cancelled = false
    loadGoogleIdentity()
      .then((google) => {
        if (cancelled || !button.current) return
        google.initialize({
          client_id: clientId,
          callback: ({ credential }) => mutate(credential),
        })
        google.renderButton(button.current, { theme: 'outline', size: 'large', shape: 'pill' })
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [clientId, mutate])

  return (
    <section className="welcome">
      <p className="eyebrow">The choir room</p>
      <h1>Welcome</h1>
      <p className="muted">Sign in with the Google account your choir admin added.</p>
      <div ref={button} className="sign-in" />
      <div role="status">
        {isPending && <p className="muted">Signing in…</p>}
        {error && <p className="error">{error.message}</p>}
        {loadFailed && (
          <p className="error">Google sign-in didn't load. Check your connection and reload.</p>
        )}
      </div>
    </section>
  )
}
