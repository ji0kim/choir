import { useQuery } from '@tanstack/react-query'
import { apiGet } from './api'
import type { Home, Notice, ServiceSchedule, Song, Spreadsheet } from './types'

export function useHome() {
  return useQuery({
    queryKey: ['home'],
    queryFn: () => apiGet<Home>('/home'),
  })
}

export function useSongs() {
  return useQuery({
    queryKey: ['songs'],
    queryFn: () => apiGet<Song[]>('/songs'),
  })
}

export function useServices() {
  return useQuery({
    queryKey: ['services'],
    queryFn: () => apiGet<ServiceSchedule>('/services'),
  })
}

export function useNotices() {
  return useQuery({
    queryKey: ['notices'],
    queryFn: () => apiGet<Notice[]>('/notices'),
  })
}

export function useSpreadsheet() {
  return useQuery({
    queryKey: ['spreadsheet'],
    queryFn: () => apiGet<Spreadsheet>('/spreadsheet'),
  })
}
