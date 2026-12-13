import { formatLongDate } from '../lib/format'
import type { Notice } from '../lib/types'

export function NoticeList({ notices }: { notices: Notice[] }) {
  return (
    <ul className="list">
      {notices.map((notice, i) => (
        <li key={i} className="card">
          <div className="title">{notice.title}</div>
          {notice.content && <p className="body">{notice.content}</p>}
          {notice.date && <div className="muted">{formatLongDate(notice.date)}</div>}
        </li>
      ))}
    </ul>
  )
}
