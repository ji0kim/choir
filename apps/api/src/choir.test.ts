import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getHome, getPublicSpreadsheet, parseDate } from './choir.ts'
import type { SheetTab, Spreadsheet } from './sheets.ts'

function tab(name: string, columns: string[], ...values: string[][]): SheetTab {
  return {
    name,
    hidden: false,
    columns,
    rows: values.map((row) => Object.fromEntries(columns.map((c, i) => [c, row[i] ?? '']))),
    links: values.map(() => ({})),
    rowNumbers: values.map((_, i) => i + 2),
  }
}

function sheet(...tabs: SheetTab[]): Spreadsheet {
  return { title: 'Choir', tabs, fetchedAt: '2026-12-22T00:00:00.000Z' }
}

test('AC-007-06: member, fines and unknown tabs never leave the server', () => {
  const result = getPublicSpreadsheet(
    sheet(
      tab('Choir', ['date']),
      tab('Songs', ['song']),
      tab('Role', ['member_id', 'auth_code'], ['M001', '1234']),
      tab('Fines', ['Name', 'Amount'], ['Someone', '£2']),
      tab('Budget', ['Amount']),
    ),
  )
  assert.deepEqual(
    result.tabs.map((t) => t.name),
    ['Choir', 'Songs'],
  )
})

test('home keeps a service up on its day and moves on the day after', () => {
  const data = sheet(
    tab('Choir', ['date', 'hymn_name'], ['2026-12-20', 'First'], ['2027-01-10', 'Second']),
  )
  assert.equal(getHome(data, '2026-12-20').choir?.name, 'First')
  assert.equal(getHome(data, '2026-12-21').choir?.name, 'Second')
})

test('a date with no year takes the nearest year across New Year', () => {
  assert.equal(parseDate('03-Jan', '2026-12-22'), '2027-01-03')
  assert.equal(parseDate('27 Dec', '2027-01-02'), '2026-12-27')
  assert.equal(parseDate('6/12/2026', '2026-12-01'), '2026-12-06')
})
