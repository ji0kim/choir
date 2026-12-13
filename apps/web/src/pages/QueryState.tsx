type Props = {
  isPending: boolean
  error: Error | null
  isEmpty: boolean
  emptyText: string
}

export function QueryState({ isPending, error, isEmpty, emptyText }: Props) {
  if (isPending) return <p className="muted">Loading…</p>
  if (error) {
    return <p className="error">Couldn't load data. ({error.message})</p>
  }
  if (isEmpty) return <p className="muted">{emptyText}</p>
  return null
}
