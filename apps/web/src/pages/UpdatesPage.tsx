import { useNotices } from '../lib/queries'
import { NoticeList } from './NoticeList'
import { QueryState } from './QueryState'

export function UpdatesPage() {
  const { data, isPending, error } = useNotices()

  return (
    <section>
      <h1>Updates</h1>
      <QueryState
        isPending={isPending}
        error={error}
        isEmpty={data?.length === 0}
        emptyText="No notices."
      />
      {data && data.length > 0 && <NoticeList notices={data} />}
    </section>
  )
}
