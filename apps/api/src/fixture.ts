import { toTab, type Cell, type Spreadsheet } from './sheets.ts'

const tabs: Record<string, Cell[][]> = {
  Home: [
    ['Section', 'Value'],
    ['CurrentPraise', 'Crown Him'],
    ['NextPraise', 'So be it'],
  ],
  Songs: [
    ['Song', 'SheetMusic', 'Soprano', 'Alto', 'Tenor', 'Bass', 'Piano', 'Lyrics'],
    [
      'Crown Him',
      '',
      '',
      '',
      '',
      '',
      '',
      'Crown Him with many crowns, the Lamb upon His throne.\nHark! How the heav\'nly anthem drowns all music but its own.',
    ],
    ['So be it', '', '', '', '', '', '', ''],
  ],
  Orchestra: [
    ['Date', 'HymnNumber', 'HymnName_eng', 'HymnName_kor', 'Leader'],
    ['06-Dec', '189', 'I can sing now the song', '마음에 가득한 의심을 깨치고', 'B.Junhee'],
    ['06-Dec', '193', 'Have you been to Jesus', '예수 십자가에 흘린 피로써', 'B.Junhee'],
    ['13-Dec', '194', 'Glory to Jesus who died', '우리를 죄에서 구하시려', 'B.Nathan'],
    ['13-Dec', '202', 'Would you be free from your burden of sin', '죄에서 자유를 얻게함은', 'B.Nathan'],
  ],
  Schedule: [
    ['Date', 'Leader', 'Opening Hymn 1', 'Opening Hymn 2', 'Closing Hymn'],
    ['2026-12-13', 'David Kim', 'Hymn 10', 'Hymn 20', 'Hymn 50'],
    ['2026-12-20', 'John Kim', 'Hymn 31', 'Hymn 79', 'Hymn 109'],
  ],
  Notices: [
    ['Date', 'Notice'],
    ['2026-11-29', '성탄 칸타타 연습: 12월 매주 토요일 오후 2시'],
    ['2026-11-22', '12월 찬양 악보를 성가대실에서 받아 가세요.'],
  ],
}

export function fixtureSpreadsheet(): Spreadsheet {
  return {
    title: 'LBC Choir Data',
    tabs: Object.entries(tabs).map(([name, cells]) => toTab(name, cells)),
    fetchedAt: new Date().toISOString(),
  }
}
