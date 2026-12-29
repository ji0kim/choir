import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { ApiError, apiGet, apiPost } from './api'
import type { MemberProfile } from './member'

export type SignupDraft = {
  signupToken: string
  firstName: string
  lastName: string
}

export type GoogleSignIn = { member: MemberProfile } | ({ needsSignup: true } & SignupDraft)

export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        return await apiGet<MemberProfile>('/me')
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null
        throw error
      }
    },
    retry: false,
    staleTime: Infinity,
  })
}

export function useAuthSettings() {
  return useQuery({
    queryKey: ['auth-settings'],
    queryFn: () => apiGet<{ googleClientId: string | null }>('/auth/settings'),
    staleTime: Infinity,
  })
}

export function useSignedIn() {
  const queryClient = useQueryClient()
  return useCallback(
    (member: MemberProfile) => {
      queryClient.setQueryData(['me'], member)
    },
    [queryClient],
  )
}

export function useSignOut() {
  const queryClient = useQueryClient()
  return async () => {
    await apiPost('/auth/logout', {})
    queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'me' })
    queryClient.setQueryData(['me'], null)
  }
}
