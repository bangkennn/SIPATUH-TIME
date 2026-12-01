import { z } from "zod";

export const loginRequestSchema = z.object({
  identifier: z
    .string({ error: "NIDN / Nama Pengguna wajib diisi." })
    .trim()
    .min(3, "NIDN / Nama Pengguna minimal 3 karakter.")
    .max(100, "NIDN / Nama Pengguna maksimal 100 karakter."),
  password: z
    .string({ error: "Kata sandi wajib diisi." })
    .min(6, "Kata sandi minimal 6 karakter.")
    .max(128, "Kata sandi maksimal 128 karakter."),
  rememberMe: z.boolean().optional().default(false),
});

export const surveyLoginRequestSchema = z.object({
  identifier: z
    .string({ error: "Akun portal kampus wajib diisi." })
    .trim()
    .min(1, "Akun portal kampus wajib diisi.")
    .max(100, "Akun portal kampus maksimal 100 karakter."),
  password: z
    .string({ error: "Kata sandi wajib diisi." })
    .min(1, "Kata sandi wajib diisi.")
    .max(128, "Kata sandi maksimal 128 karakter."),
  rememberMe: z.boolean().optional().default(false),
});

export type LoginRequestInput = z.infer<typeof loginRequestSchema>;
