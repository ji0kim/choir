import type { Song } from '../lib/types'

export function SongLinks({ song }: { song: Song }) {
  if (!song.sheetMusic && song.parts.length === 0) return null

  return (
    <div className="links">
      {song.sheetMusic && (
        <a className="button" href={song.sheetMusic} target="_blank" rel="noreferrer">
          Sheet music
        </a>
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
  )
}
