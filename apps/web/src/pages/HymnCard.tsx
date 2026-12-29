import { Link } from 'react-router'
import { formatLongDate, songPath } from '../lib/format'
import type { ChoirPraise, OrchestraHymn, OrchestraWeek } from '../lib/types'

function hymnLabel(hymn: OrchestraHymn) {
  return hymn.nameEng ?? hymn.nameKor ?? 'Hymn'
}

function HymnRows({ hymns }: { hymns: OrchestraHymn[] }) {
  return (
    <ul className="hymn-rows">
      {hymns.map((hymn, index) => (
        <li key={`${hymn.number}-${hymn.role}-${index}`} className="hymn-row">
          <span>{hymn.number}</span>
          <span>
            <span className="hymn-name">{hymnLabel(hymn)}</span>
            {hymn.nameEng && hymn.nameKor && <span className="muted">{hymn.nameKor}</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}

type Props = {
  choir: ChoirPraise | null
  orchestra: OrchestraWeek | null
}

export function HymnCard({ choir, orchestra }: Props) {
  const hymns = orchestra?.hymns ?? []
  const opening = hymns.filter((hymn) => hymn.role === 'Opening')
  const closing = hymns.filter((hymn) => hymn.role === 'Closing')
  const ungrouped = hymns.filter((hymn) => hymn.role === null)
  const song = choir?.song ?? null
  const hasSundayLinks = Boolean(song && (song.sheetMusic || song.lyrics || song.parts.length > 0))

  return (
    <div className="hymn-card">
      <div className="sunday-hymn">
        <div className="sunday-hymn-head">
          <h3 className="sunday-hymn-title">Sunday Hymn</h3>
          {choir?.singBy && <span className="hymn-card-pill">{choir.singBy}</span>}
        </div>
        {choir ? (
          <div>
            {choir.number && <p className="hymn-number-large">{choir.number}</p>}
            <h2 className="hymn-card-title">{choir.name}</h2>
          </div>
        ) : (
          <p className="muted">No choir praise scheduled.</p>
        )}
        {hasSundayLinks && song && (
          <div className="hymn-card-song">
            <div className="links">
              {song.sheetMusic && (
                <a className="button" href={song.sheetMusic} target="_blank" rel="noreferrer">
                  Sheet music
                </a>
              )}
              {song.lyrics && (
                <Link className="button" to={songPath(song.title)}>
                  Lyrics
                </Link>
              )}
              {song.parts.map((part) => (
                <a
                  key={part.name}
                  className="button subtle"
                  href={part.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {part.name}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="starting-hymn">
        <div className="starting-hymn-head">
          <h3 className="starting-hymn-title">Starting Hymn</h3>
          {orchestra?.leader && <span className="hymn-card-pill">{orchestra.leader}</span>}
        </div>
        {choir && orchestra && orchestra.date !== choir.date && (
          <p className="muted">{formatLongDate(orchestra.date)}</p>
        )}
        {hymns.length === 0 && <p className="muted">No orchestra hymns.</p>}
        {opening.length > 0 && (
          <div className="hymn-card-group">
            <p className="hymn-card-role">Opening</p>
            <HymnRows hymns={opening} />
          </div>
        )}
        {closing.length > 0 && (
          <div className="hymn-card-group">
            <p className="hymn-card-role">Closing</p>
            <HymnRows hymns={closing} />
          </div>
        )}
        {ungrouped.length > 0 && (
          <div className="hymn-card-group">
            <HymnRows hymns={ungrouped} />
          </div>
        )}
      </div>
    </div>
  )
}
