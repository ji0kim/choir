import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiDelete, apiGet, apiPost } from './api'
import type { MemberProfile, Session } from './member'
import type { Home, Notice, ServiceSchedule, Song, Spreadsheet } from './types'

export function useSession() {
  return useQuery({
    queryKey: ['session'],
    queryFn: () => apiGet<Session>('/session'),
  })
}

export function useSignIn() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (credential: string) =>
      apiPost<{ member: MemberProfile }>('/session', { credential }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['session'] }),
  })
}

export function useSignOut() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => apiDelete<{ member: null }>('/session'),
    // Drops the choir data too, so the next person on this device cannot see it.
    onSuccess: () => {
      window.google?.accounts.id.disableAutoSelect()
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'session' })
      return queryClient.invalidateQueries({ queryKey: ['session'] })
    },
  })
}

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
