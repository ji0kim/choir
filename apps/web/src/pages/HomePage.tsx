import { Link, useOutletContext } from 'react-router'
import { useSignOut } from '../lib/auth'
import { formatServiceLabel, formatSundayLabel } from '../lib/format'
import { displayName, type MemberProfile } from '../lib/member'
import { useHome } from '../lib/queries'
import { HymnCard } from './HymnCard'
import { QueryState } from './QueryState'

export function HomePage() {
  const member = useOutletContext<MemberProfile>()
  const signOut = useSignOut()
  const { data, isPending, error } = useHome()
  const serviceDate = data?.choir?.date ?? data?.orchestra?.date

  return (
    <section className="room">
      <p className="eyebrow">The choir room</p>
      <h1 className="greeting">
        Hi <span>{displayName(member)}</span>
      </h1>
      <div className="room-top">
        <p className="today">{serviceDate ? formatServiceLabel(serviceDate) : formatSundayLabel()}</p>
        <Link to="/songs" className="library">
          Music library →
        </Link>
      </div>
      <QueryState isPending={isPending} error={error} isEmpty={false} emptyText="" />
      {data && <HymnCard choir={data.choir} orchestra={data.orchestra} />}
      <button
        className="button"
        type="button"
        onClick={() => void signOut()}
        style={{ background: 'none', font: 'inherit', marginTop: 24, cursor: 'pointer' }}
      >
        Log out
      </button>
    </section>
  )
}
