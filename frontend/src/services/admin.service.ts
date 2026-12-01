import { apiClient } from "@/lib/axios";
import type {
  ChangePasswordFormValues,
  CreateUserFormValues,
  EditUserFormValues,
  GroupFormValues,
} from "@/schemas/admin.schema";

export interface AdminGroup {
  id: number;
  code: string;
  name: string;
  defaultRoute: string;
  description: string | null;
  isActive: boolean;
  userCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserGroup {
  id: number;
  code: string;
  name: string;
  defaultRoute: string;
  isPrimary: boolean;
}

export interface AdminUser {
  id: number;
  nidn: string | null;
  username: string;
  fullName: string;
  email: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  groups: AdminUserGroup[];
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

// --- GROUPS ---

export async function listGroupsRequest(params?: {
  search?: string;
  onlyActive?: boolean;
}): Promise<AdminGroup[]> {
  const response = await apiClient.get<ApiResponse<AdminGroup[]>>(
    "/admin/groups",
    { params }
  );
  return response.data.data;
}

export async function createGroupRequest(
  payload: GroupFormValues
): Promise<AdminGroup> {
  const response = await apiClient.post<ApiResponse<AdminGroup>>(
    "/admin/groups",
    payload
  );
  return response.data.data;
}

export async function updateGroupRequest(
  id: number,
  payload: GroupFormValues
): Promise<AdminGroup> {
  const response = await apiClient.put<ApiResponse<AdminGroup>>(
    `/admin/groups/${id}`,
    payload
  );
  return response.data.data;
}

export async function deleteGroupRequest(id: number): Promise<void> {
  await apiClient.delete(`/admin/groups/${id}`);
}

// --- USERS ---

export async function listUsersRequest(params?: {
  status?: "active" | "inactive" | "all";
  search?: string;
}): Promise<AdminUser[]> {
  const response = await apiClient.get<ApiResponse<AdminUser[]>>(
    "/admin/users",
    { params }
  );
  return response.data.data;
}

export async function createUserRequest(
  payload: CreateUserFormValues
): Promise<AdminUser> {
  const response = await apiClient.post<ApiResponse<AdminUser>>(
    "/admin/users",
    payload
  );
  return response.data.data;
}

export async function updateUserRequest(
  id: number,
  payload: EditUserFormValues
): Promise<AdminUser> {
  const response = await apiClient.put<ApiResponse<AdminUser>>(
    `/admin/users/${id}`,
    payload
  );
  return response.data.data;
}

export async function changeUserPasswordRequest(
  id: number,
  payload: ChangePasswordFormValues
): Promise<void> {
  await apiClient.patch(`/admin/users/${id}/password`, payload);
}

export async function deleteUserRequest(id: number): Promise<void> {
  await apiClient.delete(`/admin/users/${id}`);
}
