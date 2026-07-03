import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createUser, deleteUser, getUser, getUsers, updateUser, updateUserStatus } from '../api/users-api'
import type { CreateUserPayload, UpdateUserPayload, UpdateUserStatusPayload, UsersListParams } from '../types/user-types'

export const usersQueryKeys = {
  all: ['users'] as const,
  lists: () => [...usersQueryKeys.all, 'list'] as const,
  list: (params: UsersListParams) => [...usersQueryKeys.lists(), params] as const,
  details: () => [...usersQueryKeys.all, 'detail'] as const,
  detail: (id: string) => [...usersQueryKeys.details(), id] as const,
}

export function useUsers(params: UsersListParams) {
  return useQuery({
    queryKey: usersQueryKeys.list(params),
    queryFn: () => getUsers(params),
    placeholderData: keepPreviousData,
  })
}

export function useAllUsers() {
  return useQuery({
    queryKey: [...usersQueryKeys.lists(), 'all'],
    queryFn: () =>
      getUsers({
        page: 1,
        pageSize: 100,
        sortBy: 'createdAt',
        sortDirection: 'desc',
      }),
  })
}

export function useUserDetails(id: string | null) {
  return useQuery({
    queryKey: id ? usersQueryKeys.detail(id) : [...usersQueryKeys.details(), 'empty'],
    queryFn: () => getUser(id ?? ''),
    enabled: Boolean(id),
  })
}

export function useCreateUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: CreateUserPayload) => createUser(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersQueryKeys.all }),
  })
}

export function useUpdateUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateUserPayload }) => updateUser(id, payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(usersQueryKeys.detail(variables.id), data)
      void queryClient.invalidateQueries({ queryKey: usersQueryKeys.all })
      void queryClient.invalidateQueries({ queryKey: usersQueryKeys.detail(variables.id) })
    },
  })
}

export function useUpdateUserStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateUserStatusPayload }) => updateUserStatus(id, payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(usersQueryKeys.detail(variables.id), data)
      void queryClient.invalidateQueries({ queryKey: usersQueryKeys.all })
      void queryClient.invalidateQueries({ queryKey: usersQueryKeys.detail(variables.id) })
    },
  })
}

export function useDeleteUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteUser(id),
    onSuccess: (_data, id) => {
      void queryClient.invalidateQueries({ queryKey: usersQueryKeys.lists() })
      queryClient.removeQueries({ queryKey: usersQueryKeys.detail(id) })
    },
  })
}
