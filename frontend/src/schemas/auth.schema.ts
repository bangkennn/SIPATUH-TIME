import { z } from "zod";

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "NIDN / Nama Pengguna minimal 3 karakter.")
    .max(100, "NIDN / Nama Pengguna maksimal 100 karakter."),
  password: z
    .string()
    .min(6, "Kata sandi minimal 6 karakter.")
    .max(128, "Kata sandi maksimal 128 karakter."),
  rememberMe: z.boolean(),
});

export const surveyLoginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Akun portal kampus wajib diisi.")
    .max(100, "Akun portal kampus maksimal 100 karakter."),
  password: z
    .string()
    .min(1, "Kata sandi wajib diisi.")
    .max(128, "Kata sandi maksimal 128 karakter."),
  rememberMe: z.boolean(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
