import { useSearchParams } from 'react-router'
import { useSpreadsheet } from '../lib/queries'
import { QueryState } from './QueryState'

export function SheetPage() {
  const { data, isPending, error } = useSpreadsheet()
  const [params, setParams] = useSearchParams()

  const tabs = data?.tabs ?? []
  const current = tabs.find((tab) => tab.name === params.get('tab')) ?? tabs[0]

  return (
    <section>
      <h1>{data?.title || 'Sheet'}</h1>
      <QueryState
        isPending={isPending}
        error={error}
        isEmpty={tabs.length === 0}
        emptyText="The spreadsheet has no tabs."
      />
      {data && current && (
        <>
          <div className="tabs" role="tablist">
            {tabs.map((tab) => (
              <button
                key={tab.name}
                type="button"
                role="tab"
                aria-selected={tab === current}
                className={tab === current ? 'tab active' : 'tab'}
                onClick={() => setParams({ tab: tab.name })}
              >
                {tab.name}
              </button>
            ))}
          </div>
          {current.rows.length === 0 ? (
            <p className="muted">This tab is empty.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    {current.columns.map((column) => (
                      <th key={column}>{column}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {current.rows.map((row, i) => (
                    <tr key={i}>
                      {current.columns.map((column) => (
                        <td key={column}>{row[column]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="muted">
            Fetched {new Date(data.fetchedAt).toLocaleString('en-GB')}
          </p>
        </>
      )}
    </section>
  )
}
