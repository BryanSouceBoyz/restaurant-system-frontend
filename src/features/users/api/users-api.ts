import { apiClient } from '../../../services/api/client'
import { USERS_ENDPOINTS } from '../../../services/contracts/users'
import type {
  CreateUserPayload,
  PaginatedUsersResponse,
  UpdateUserPayload,
  UpdateUserStatusPayload,
  User,
  UsersListParams,
} from '../types/user-types'

export const getUsers = async (params: UsersListParams) => {
  const response = await apiClient.get<PaginatedUsersResponse>(USERS_ENDPOINTS.list, { params })
  return response.data
}

export const getUser = async (id: string) => {
  const response = await apiClient.get<User>(USERS_ENDPOINTS.detail(id))
  return response.data
}

export const createUser = async (payload: CreateUserPayload) => {
  const response = await apiClient.post<User>(USERS_ENDPOINTS.create, payload)
  return response.data
}

export const updateUser = async (id: string, payload: UpdateUserPayload) => {
  const response = await apiClient.put<User>(USERS_ENDPOINTS.update(id), payload)
  return response.data
}

export const updateUserStatus = async (id: string, payload: UpdateUserStatusPayload) => {
  const response = await apiClient.patch<User>(USERS_ENDPOINTS.updateStatus(id), payload)
  return response.data
}

export const deleteUser = async (id: string) => {
  await apiClient.delete(USERS_ENDPOINTS.delete(id))
}
