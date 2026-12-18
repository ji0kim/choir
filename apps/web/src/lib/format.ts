const longDate = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

const shortDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

// Dates from the API are calendar days (YYYY-MM-DD), so format them in UTC
// to avoid shifting the day in the viewer's time zone.
export function formatLongDate(isoDate: string) {
  return longDate.format(new Date(`${isoDate}T00:00:00Z`)).replace(',', '')
}

const homeDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Europe/London',
})

export function formatToday() {
  return homeDate.format(new Date())
}

const londonWeekday = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  timeZone: 'Europe/London',
})

export function formatSundayLabel(now = new Date()) {
  const weekday = londonWeekday.format(now)
  if (weekday === 'Sun') return 'Today'
  if (weekday === 'Sat') return 'Tomorrow'
  return 'This Sunday'
}

export function formatShortDate(isoDate: string) {
  return shortDate.format(new Date(`${isoDate}T00:00:00Z`))
}

export function songPath(title: string) {
  return `/songs/${encodeURIComponent(title)}`
}
