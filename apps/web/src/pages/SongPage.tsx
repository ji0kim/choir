import { Link, useParams } from 'react-router'
import { useSongs } from '../lib/queries'
import { QueryState } from './QueryState'
import { SongLinks } from './SongLinks'

export function SongPage() {
  const { title = '' } = useParams()
  const { data, isPending, error } = useSongs()
  const song = data?.find((s) => s.title === title)

  return (
    <section>
      <Link to="/songs" className="back">
        ‹ Songs
      </Link>
      <QueryState
        isPending={isPending}
        error={error}
        isEmpty={!!data && !song}
        emptyText="This song isn't in the Songs tab."
      />
      {song && (
        <>
          <h1>{song.title}</h1>
          <SongLinks song={song} />
          {song.lyrics ? (
            <div className="card lyrics">{song.lyrics}</div>
          ) : (
            <p className="muted">No lyrics yet.</p>
          )}
        </>
      )}
    </section>
  )
}
