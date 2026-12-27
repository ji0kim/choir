import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useSession } from '../lib/queries'
import { QueryState } from './QueryState'
import { SignInPage } from './SignInPage'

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
  const { data, isPending, error } = useSession()
  const member = data?.member

  return (
    <div className="layout">
      <main className="main">
        {member && <Outlet context={member} />}
        {data && !member && <SignInPage clientId={data.googleClientId} />}
        {!data && <QueryState isPending={isPending} error={error} isEmpty={false} emptyText="" />}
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
