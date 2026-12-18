import type { ChoirPraise, OrchestraHymn, OrchestraWeek } from '../lib/types'
import { SongLinks } from './SongLinks'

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
  const hasMaterials = Boolean(song && (song.sheetMusic || song.parts.length > 0 || song.lyrics))

  return (
    <div className="hymn-card">
      <div className="hymn-card-head">
        {choir ? (
          <div>
            {choir.number && <p className="hymn-number-large">{choir.number}</p>}
            <h2 className="hymn-card-title">{choir.name}</h2>
          </div>
        ) : (
          <p className="muted">No choir praise scheduled.</p>
        )}
        {choir?.singBy && <span className="hymn-card-pill">{choir.singBy}</span>}
      </div>
      {hasMaterials && song && (
        <div className="hymn-card-song">
          <SongLinks song={song} />
          {song.lyrics && <div className="hymn-card-lyrics">{song.lyrics}</div>}
        </div>
      )}
      <div className="hymn-card-start">
        <div className="hymn-card-start-head">
          <h3 className="hymn-card-start-title">Starting Hymn</h3>
          {orchestra?.leader && <span className="hymn-card-pill">{orchestra.leader}</span>}
        </div>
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
