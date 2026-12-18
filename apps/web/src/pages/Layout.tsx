import { useState, type ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'
import type { MemberProfile } from '../lib/member'
import { WelcomePage } from './WelcomePage'

// The welcome form stays in the app. Turn this off once the service account
// can edit the Role tab, so a visit starts on the form again.
const SKIP_PROFILE = true

const guest: MemberProfile = {
  memberId: '',
  firstName: 'there',
  lastName: '',
  gender: 'Sister',
  part: 'Soprano',
}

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

export function Layout() {
  const [member, setMember] = useState<MemberProfile | null>(SKIP_PROFILE ? guest : null)

  return (
    <div className="layout">
      <main className="main">
        {member ? <Outlet context={member} /> : <WelcomePage onContinue={setMember} />}
      </main>
      {member && (
        <nav className="tabbar">
          <NavLink to="/" end className="tabbar-item">
            <Icon>
              <path d="M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5M10 20v-5h4v5" />
            </Icon>
            <span>Overview</span>
          </NavLink>
        </nav>
      )}
    </div>
  )
}
