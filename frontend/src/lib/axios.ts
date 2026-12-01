import axios, { AxiosError } from "axios";

export interface ApiErrorBody {
  success?: boolean;
  message?: string;
  errors?: Record<string, string[]>;
}

export const apiClient = axios.create({
  baseURL: "/api",
  timeout: 15000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export function getApiErrorMessage(
  error: unknown,
  fallback = "Terjadi kesalahan saat menghubungi server."
): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as ApiErrorBody | undefined;
    if (data?.message) return data.message;
    if (error.code === "ECONNABORTED") {
      return "Koneksi ke server melebihi batas waktu.";
    }
    if (!error.response) {
      return "Tidak dapat terhubung ke server backend. Pastikan service backend berjalan.";
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
