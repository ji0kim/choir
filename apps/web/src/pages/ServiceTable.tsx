import { formatShortDate } from '../lib/format'
import type { ServiceSchedule } from '../lib/types'

export function ServiceTable({ schedule }: { schedule: ServiceSchedule }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Date</th>
            {schedule.columns.map((column) => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {schedule.items.map((item) => (
            <tr key={item.date}>
              <td>{formatShortDate(item.date)}</td>
              {schedule.columns.map((column) => (
                <td key={column}>{item.values[column]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
