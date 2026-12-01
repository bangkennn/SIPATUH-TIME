import { apiClient } from "@/lib/axios";
import type { LoginFormValues } from "@/schemas/auth.schema";

export interface RoleGroup {
  id: number;
  code: string;
  name: string;
  defaultRoute: string;
  isPrimary: boolean;
}

export interface AuthUser {
  id: number;
  nidn: string | null;
  username: string;
  fullName: string;
  email: string | null;
}

export interface LoginResponseData {
  expiresInSeconds: number;
  user: AuthUser;
  groups: string[];
  roles: RoleGroup[];
  activeRole: string;
  redirectTo: string;
}

export interface SessionResponseData {
  user: AuthUser;
  groups: string[];
  roles: RoleGroup[];
  activeRole: string;
  redirectTo: string;
}

interface ApiSuccessResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export async function loginRequest(
  payload: LoginFormValues
): Promise<LoginResponseData> {
  const response = await apiClient.post<ApiSuccessResponse<LoginResponseData>>(
    "/auth/login",
    payload
  );
  return response.data.data;
}

export async function loginSurveyRequest(
  payload: LoginFormValues
): Promise<LoginResponseData> {
  const response = await apiClient.post<ApiSuccessResponse<LoginResponseData>>(
    "/auth/login/survey",
    payload
  );
  return response.data.data;
}

export async function getMeRequest(): Promise<SessionResponseData> {
  const response = await apiClient.get<ApiSuccessResponse<SessionResponseData>>(
    "/auth/me"
  );
  return response.data.data;
}

export async function logoutRequest(): Promise<void> {
  await apiClient.post("/auth/logout");
}
