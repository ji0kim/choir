import { createBrowserRouter } from 'react-router'
import { HomePage } from './pages/HomePage'
import { Layout } from './pages/Layout'
import { SchedulePage } from './pages/SchedulePage'
import { SheetPage } from './pages/SheetPage'
import { SongPage } from './pages/SongPage'
import { SongsPage } from './pages/SongsPage'
import { UpdatesPage } from './pages/UpdatesPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'songs', element: <SongsPage /> },
      { path: 'songs/:title', element: <SongPage /> },
      { path: 'schedule', element: <SchedulePage /> },
      { path: 'updates', element: <UpdatesPage /> },
      { path: 'sheet', element: <SheetPage /> },
    ],
  },
])
