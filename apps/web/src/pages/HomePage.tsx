import { Link, useOutletContext } from 'react-router'
import { formatServiceLabel, formatSundayLabel } from '../lib/format'
import type { MemberProfile } from '../lib/member'
import { useHome, useSignOut } from '../lib/queries'
import { HymnCard } from './HymnCard'
import { QueryState } from './QueryState'

export function HomePage() {
  const member = useOutletContext<MemberProfile>()
  const { data, isPending, error } = useHome()
  const signOut = useSignOut()
  const serviceDate = data?.choir?.date ?? data?.orchestra?.date

  return (
    <section className="room">
      <div className="room-head">
        <p className="eyebrow">The choir room</p>
        <button
          type="button"
          className="sign-out"
          disabled={signOut.isPending}
          onClick={() => signOut.mutate()}
        >
          Sign out
        </button>
      </div>
      {signOut.error && <p className="error">Couldn't sign out. Please try again.</p>}
      <h1 className="greeting">
        Hi <span>{member.firstName || 'there'}</span>
      </h1>
      <div className="room-top">
        <p className="today">{serviceDate ? formatServiceLabel(serviceDate) : formatSundayLabel()}</p>
        <Link to="/songs" className="library">
          Music library →
        </Link>
      </div>
      <QueryState isPending={isPending} error={error} isEmpty={false} emptyText="" />
      {data && <HymnCard choir={data.choir} orchestra={data.orchestra} />}
    </section>
  )
}
