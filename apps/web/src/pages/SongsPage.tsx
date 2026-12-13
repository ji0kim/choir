import { Link } from 'react-router'
import { songPath } from '../lib/format'
import { useSongs } from '../lib/queries'
import { QueryState } from './QueryState'

export function SongsPage() {
  const { data, isPending, error } = useSongs()

  return (
    <section>
      <h1>Songs</h1>
      <QueryState
        isPending={isPending}
        error={error}
        isEmpty={data?.length === 0}
        emptyText="No songs yet."
      />
      {data && data.length > 0 && (
        <ul className="list">
          {data.map((song) => (
            <li key={song.title}>
              <Link to={songPath(song.title)} className="card row link-card">
                <div>
                  <div className="title">{song.title}</div>
                  <div className="muted">
                    {[
                      song.sheetMusic && 'Sheet music',
                      song.parts.length > 0 && `${song.parts.length} parts`,
                      song.lyrics && 'Lyrics',
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'No materials yet'}
                  </div>
                </div>
                <span className="chevron" aria-hidden="true">
                  ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
