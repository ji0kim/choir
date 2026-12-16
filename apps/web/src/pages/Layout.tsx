import { useState, type ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'
import { readMember, type SavedMember } from '../lib/member'
import { WelcomePage } from './WelcomePage'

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

const tabs = [
  {
    to: '/',
    label: 'Home',
    icon: <path d="M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5M10 20v-5h4v5" />,
  },
  {
    to: '/songs',
    label: 'Songs',
    icon: (
      <>
        <path d="M9 18V5l11-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="17" cy="16" r="3" />
      </>
    ),
  },
  {
    to: '/schedule',
    label: 'Schedule',
    icon: (
      <>
        <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
        <path d="M3.5 10h17M8 3v4M16 3v4" />
      </>
    ),
  },
  {
    to: '/updates',
    label: 'Updates',
    icon: <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16ZM10 21h4" />,
  },
]

export function Layout() {
  const [member, setMember] = useState<SavedMember | null>(() => readMember())

  return (
    <div className="layout">
      <header className="header">
        <span className="brand">London Baptist Choir</span>
        {member && (
          <span className="who">
            {member.firstName} {member.lastName}
          </span>
        )}
      </header>
      <main className="main">
        {member ? <Outlet /> : <WelcomePage onContinue={setMember} />}
      </main>
      {member && (
      <nav className="tabbar">
        {tabs.map((tab) => (
          <NavLink key={tab.to} to={tab.to} end={tab.to === '/'} className="tabbar-item">
            <Icon>{tab.icon}</Icon>
            <span>{tab.label}</span>
          </NavLink>
        ))}
      </nav>
      )}
    </div>
  )
}
