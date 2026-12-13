import { useServices } from '../lib/queries'
import { QueryState } from './QueryState'
import { ServiceTable } from './ServiceTable'

export function SchedulePage() {
  const { data, isPending, error } = useServices()

  return (
    <section>
      <h1>Schedule</h1>
      <QueryState
        isPending={isPending}
        error={error}
        isEmpty={data?.items.length === 0}
        emptyText="No services scheduled."
      />
      {data && data.items.length > 0 && <ServiceTable schedule={data} />}
    </section>
  )
}
