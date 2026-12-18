import { toTab, type Cell, type Spreadsheet } from './sheets.ts'

const tabs: Record<string, Cell[][]> = {
  Choir: [
    ['Date', 'song_id', 'HymnNumber', 'HymnName', 'sing_by'],
    ['2026-12-13', 'S001', '405', 'Amazing Grace', 'Nathan'],
    ['2026-12-20', 'S002', '193', 'Have you been to Jesus', 'John'],
  ],
  Songs: [
    ['song_id', 'Song', 'SheetMusic', 'Soprano', 'Alto', 'Tenor', 'Bass', 'Piano', 'Lyrics'],
    [
      'S003',
      'Crown Him',
      '',
      '',
      '',
      '',
      '',
      '',
      'Crown Him with many crowns, the Lamb upon His throne.\nHark! How the heav\'nly anthem drowns all music but its own.',
    ],
    ['S002', 'So be it', '', '', '', '', '', '', ''],
    ['S001', 'Amazing Grace', '', '', '', '', '', '', ''],
  ],
  Orchestra: [
    [
      'Date',
      'Lead_by',
      '1_opening_hymn_number',
      '1_opening_hymn_title_eng',
      '1_opening_hymn_title_kor',
      '2_opening_hymn_number',
      '2_opening_hymn_title_eng',
      '2_opening_hymn_title_kor',
      'closing_hymn_number',
      'closing_hymn_title',
    ],
    [
      '20 Dec 2026',
      'Manjae',
      '204',
      'Blessed assurance Jesus is mine',
      '예수로 나의 구주삼고',
      '208',
      'What a wonderful Change',
      '주 예수 내 맘에 들어와',
      '',
      '',
    ],
    [
      '27 Dec 2026',
      'John',
      '172',
      'There shall be showers of blessing',
      '빈 들에 마른 풀같이',
      '182',
      'Down at the cross where my saviour died',
      '구주의 십자가 보혈로',
      '',
      '',
    ],
  ],
  Schedule: [
    ['Date', 'Leader', 'Opening Hymn 1', 'Opening Hymn 2', 'Closing Hymn'],
    ['2026-12-13', 'David Kim', 'Hymn 10', 'Hymn 20', 'Hymn 50'],
    ['2026-12-20', 'John Kim', 'Hymn 31', 'Hymn 79', 'Hymn 109'],
  ],
  Notices: [
    ['Date', 'Notice'],
  ],
}

export function fixtureSpreadsheet(): Spreadsheet {
  return {
    title: 'LBC Choir Data',
    tabs: Object.entries(tabs).map(([name, cells]) => toTab(name, cells)),
    fetchedAt: new Date().toISOString(),
  }
}
