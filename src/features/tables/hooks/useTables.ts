import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getUsers } from '../../users/api/users-api'
import {
  assignTableWaiter,
  cancelTableReservation,
  createTable,
  createTableArea,
  deleteTable,
  deleteTableArea,
  finishTableCleaning,
  getTable,
  getTableActivity,
  getTableAreas,
  getTables,
  getTableStats,
  occupyTable,
  reorderTableAreas,
  reserveTable,
  startTableCleaning,
  updateTable,
  updateTableArea,
  updateTableAreaStatus,
  updateTableStatus,
} from '../api/tables-api'
import type {
  AssignWaiterPayload,
  CreateTableAreaPayload,
  CreateTablePayload,
  OccupyTablePayload,
  ReorderTableAreasPayload,
  ReserveTablePayload,
  TablesListParams,
  UpdateTableAreaPayload,
  UpdateTableAreaStatusPayload,
  UpdateTablePayload,
  UpdateTableStatusPayload,
} from '../types/table-types'

export const tablesQueryKeys = {
  all: ['tables'] as const,
  lists: () => [...tablesQueryKeys.all, 'list'] as const,
  list: (params: TablesListParams) => [...tablesQueryKeys.lists(), params] as const,
  details: () => [...tablesQueryKeys.all, 'detail'] as const,
  detail: (id: string) => [...tablesQueryKeys.details(), id] as const,
  areas: () => [...tablesQueryKeys.all, 'areas'] as const,
  stats: () => [...tablesQueryKeys.all, 'stats'] as const,
  activity: (id: string) => [...tablesQueryKeys.all, 'activity', id] as const,
  waiters: () => [...tablesQueryKeys.all, 'waiters'] as const,
}

const invalidateTablesCollections = (queryClient: ReturnType<typeof useQueryClient>) => {
  void queryClient.invalidateQueries({ queryKey: tablesQueryKeys.lists() })
  void queryClient.invalidateQueries({ queryKey: tablesQueryKeys.areas() })
  void queryClient.invalidateQueries({ queryKey: tablesQueryKeys.stats() })
}

const invalidateTableDetail = (queryClient: ReturnType<typeof useQueryClient>, id: string) => {
  void queryClient.invalidateQueries({ queryKey: tablesQueryKeys.detail(id) })
  void queryClient.invalidateQueries({ queryKey: tablesQueryKeys.activity(id) })
}

export function useTables(params: TablesListParams) {
  return useQuery({
    queryKey: tablesQueryKeys.list(params),
    queryFn: () => getTables(params),
    placeholderData: keepPreviousData,
  })
}

export function useAllTables() {
  return useQuery({
    queryKey: [...tablesQueryKeys.lists(), 'all'],
    queryFn: () => getTables({ sortBy: 'displayOrder', sortDirection: 'asc' }),
  })
}

export function useTableDetails(id: string | null) {
  return useQuery({
    queryKey: id ? tablesQueryKeys.detail(id) : [...tablesQueryKeys.details(), 'empty'],
    queryFn: () => getTable(id ?? ''),
    enabled: Boolean(id),
  })
}

export function useTableAreas() {
  return useQuery({
    queryKey: tablesQueryKeys.areas(),
    queryFn: getTableAreas,
  })
}

export function useTableStats() {
  return useQuery({
    queryKey: tablesQueryKeys.stats(),
    queryFn: getTableStats,
  })
}

export function useTableActivity(id: string | null) {
  return useQuery({
    queryKey: id ? tablesQueryKeys.activity(id) : [...tablesQueryKeys.all, 'activity', 'empty'],
    queryFn: () => getTableActivity(id ?? ''),
    enabled: Boolean(id),
  })
}

export function useActiveWaiters() {
  return useQuery({
    queryKey: tablesQueryKeys.waiters(),
    queryFn: () =>
      getUsers({
        page: 1,
        pageSize: 200,
        role: 'waiter',
        status: 'active',
        sortBy: 'name',
        sortDirection: 'asc',
      }),
  })
}

export function useCreateTable() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateTablePayload) => createTable(payload),
    onSuccess: () => invalidateTablesCollections(queryClient),
  })
}

export function useUpdateTable() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTablePayload }) => updateTable(id, payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(tablesQueryKeys.detail(variables.id), data)
      invalidateTablesCollections(queryClient)
      invalidateTableDetail(queryClient, variables.id)
    },
  })
}

export function useUpdateTableStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTableStatusPayload }) => updateTableStatus(id, payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(tablesQueryKeys.detail(variables.id), data)
      invalidateTablesCollections(queryClient)
      invalidateTableDetail(queryClient, variables.id)
    },
  })
}

export function useAssignTableWaiter() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AssignWaiterPayload }) => assignTableWaiter(id, payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(tablesQueryKeys.detail(variables.id), data)
      invalidateTablesCollections(queryClient)
      invalidateTableDetail(queryClient, variables.id)
    },
  })
}

export function useOccupyTable() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: OccupyTablePayload }) => occupyTable(id, payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(tablesQueryKeys.detail(variables.id), data)
      invalidateTablesCollections(queryClient)
      invalidateTableDetail(queryClient, variables.id)
    },
  })
}

export function useReserveTable() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ReserveTablePayload }) => reserveTable(id, payload),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(tablesQueryKeys.detail(variables.id), data)
      invalidateTablesCollections(queryClient)
      invalidateTableDetail(queryClient, variables.id)
    },
  })
}

export function useCancelTableReservation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => cancelTableReservation(id),
    onSuccess: (data, id) => {
      queryClient.setQueryData(tablesQueryKeys.detail(id), data)
      invalidateTablesCollections(queryClient)
      invalidateTableDetail(queryClient, id)
    },
  })
}

export function useStartTableCleaning() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => startTableCleaning(id),
    onSuccess: (data, id) => {
      queryClient.setQueryData(tablesQueryKeys.detail(id), data)
      invalidateTablesCollections(queryClient)
      invalidateTableDetail(queryClient, id)
    },
  })
}

export function useFinishTableCleaning() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => finishTableCleaning(id),
    onSuccess: (data, id) => {
      queryClient.setQueryData(tablesQueryKeys.detail(id), data)
      invalidateTablesCollections(queryClient)
      invalidateTableDetail(queryClient, id)
    },
  })
}

export function useDeleteTable() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteTable(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: tablesQueryKeys.detail(id) })
      invalidateTablesCollections(queryClient)
    },
  })
}

export function useCreateTableArea() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateTableAreaPayload) => createTableArea(payload),
    onSuccess: () => invalidateTablesCollections(queryClient),
  })
}

export function useUpdateTableArea() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTableAreaPayload }) => updateTableArea(id, payload),
    onSuccess: () => invalidateTablesCollections(queryClient),
  })
}

export function useUpdateTableAreaStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTableAreaStatusPayload }) => updateTableAreaStatus(id, payload),
    onSuccess: () => invalidateTablesCollections(queryClient),
  })
}

export function useReorderTableAreas() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: ReorderTableAreasPayload) => reorderTableAreas(payload),
    onSuccess: () => invalidateTablesCollections(queryClient),
  })
}

export function useDeleteTableArea() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteTableArea(id),
    onSuccess: () => invalidateTablesCollections(queryClient),
  })
}
