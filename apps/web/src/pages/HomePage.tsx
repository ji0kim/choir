import { Link } from 'react-router'
import { formatLongDate, songPath } from '../lib/format'
import { useHome } from '../lib/queries'
import type { OrchestraWeek, Song } from '../lib/types'
import { NoticeList } from './NoticeList'
import { QueryState } from './QueryState'
import { ServiceTable } from './ServiceTable'
import { SongLinks } from './SongLinks'

function PraiseCard({ label, song }: { label: string; song: Song | null }) {
  return (
    <div className="card">
      <div className="eyebrow">{label}</div>
      {song ? (
        <>
          <Link to={songPath(song.title)} className="praise-title">
            {song.title}
          </Link>
          <SongLinks song={song} />
          {song.lyrics && (
            <Link to={songPath(song.title)} className="more">
              Lyrics
            </Link>
          )}
        </>
      ) : (
        <div className="muted">Not set yet</div>
      )}
    </div>
  )
}

function OrchestraCard({ week }: { week: OrchestraWeek }) {
  return (
    <div className="card">
      <div className="eyebrow">This week's orchestra</div>
      <div className="muted">
        {formatLongDate(week.date)}
        {week.leader && ` · Leader ${week.leader}`}
      </div>
      <ol className="hymns">
        {week.hymns.map((hymn, i) => (
          <li key={i} className="hymn">
            {hymn.number && <span className="hymn-number">{hymn.number}장</span>}
            <div>
              <div className="hymn-name">{hymn.nameKor ?? hymn.nameEng}</div>
              {hymn.nameKor && hymn.nameEng && <div className="muted">{hymn.nameEng}</div>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function HomePage() {
  const { data, isPending, error } = useHome()

  return (
    <>
      <QueryState isPending={isPending} error={error} isEmpty={false} emptyText="" />
      {data && (
        <>
          <section className="stack">
            <PraiseCard label="This week's choir praise" song={data.currentPraise} />
            <PraiseCard label="Next week's choir praise" song={data.nextPraise} />
            {data.orchestra && <OrchestraCard week={data.orchestra} />}
          </section>

          {data.upcomingServices.items.length > 0 && (
            <section>
              <h2>Sunday Service Information</h2>
              <div className="section-head">
                <Link to="/schedule">Full schedule</Link>
              </div>
              <ServiceTable schedule={data.upcomingServices} />
            </section>
          )}

          {data.notices.length > 0 && (
            <section>
              <div className="section-head spread">
                <h2>Notices</h2>
                <Link to="/updates">All updates</Link>
              </div>
              <NoticeList notices={data.notices} />
            </section>
          )}
        </>
      )}
    </>
  )
}
