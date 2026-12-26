import { useState, type ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useMe, type SignupDraft } from '../lib/auth'
import { LoginPage } from './LoginPage'
import { SignupPage } from './SignupPage'

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

function SignedOut() {
  const [signup, setSignup] = useState<SignupDraft | 'pin' | null>(null)
  if (!signup) {
    return <LoginPage onNeedsSignup={setSignup} onPinSignup={() => setSignup('pin')} />
  }
  return <SignupPage draft={signup === 'pin' ? null : signup} onExit={() => setSignup(null)} />
}

export function Layout() {
  const { data: member, isPending, error } = useMe()

  return (
    <div className="layout">
      <main className="main">
        {isPending ? (
          <p className="muted">Loading…</p>
        ) : error ? (
          <p className="error">{error.message}</p>
        ) : member ? (
          <Outlet context={member} />
        ) : (
          <SignedOut />
        )}
      </main>
      {member && (
        <nav className="tabbar">
          <NavLink to="/" end className="tabbar-item">
            <Icon>
              <path d="M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5M10 20v-5h4v5" />
            </Icon>
            <span>Home</span>
          </NavLink>
        </nav>
      )}
    </div>
  )
}
