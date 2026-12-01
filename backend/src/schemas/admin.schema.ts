import { z } from "zod";

export const groupPayloadSchema = z.object({
  code: z
    .string({ error: "Kode group wajib diisi." })
    .trim()
    .toUpperCase()
    .min(2, "Kode group minimal 2 karakter.")
    .max(50, "Kode group maksimal 50 karakter.")
    .regex(
      /^[A-Z0-9_]+$/,
      "Kode group hanya boleh huruf kapital, angka, dan garis bawah (_)."
    ),
  name: z
    .string({ error: "Nama group wajib diisi." })
    .trim()
    .min(2, "Nama group minimal 2 karakter.")
    .max(100, "Nama group maksimal 100 karakter."),
  defaultRoute: z
    .string({ error: "Default route wajib diisi." })
    .trim()
    .min(1, "Default route wajib diisi.")
    .max(150, "Default route maksimal 150 karakter.")
    .refine(
      (val) => val.startsWith("/") && !val.startsWith("//"),
      "Default route harus diawali '/' dan berupa path internal."
    ),
  description: z
    .string()
    .trim()
    .max(255, "Deskripsi maksimal 255 karakter.")
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  isActive: z.boolean().optional().default(true),
});

export type GroupPayloadInput = z.infer<typeof groupPayloadSchema>;

const optionalTrimmedString = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} maksimal ${max} karakter.`)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null));

const baseUserFields = {
  username: z
    .string({ error: "Username wajib diisi." })
    .trim()
    .min(3, "Username minimal 3 karakter.")
    .max(60, "Username maksimal 60 karakter.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Username hanya boleh huruf, angka, titik, garis bawah, atau strip."
    ),
  fullName: z
    .string({ error: "Nama lengkap wajib diisi." })
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(120, "Nama lengkap maksimal 120 karakter."),
  nidn: optionalTrimmedString(30, "NIDN"),
  email: z
    .string()
    .trim()
    .max(120, "Email maksimal 120 karakter.")
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null))
    .refine(
      (val) => val === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      "Format email tidak valid."
    ),
  groupIds: z
    .array(z.number().int().positive("ID group tidak valid."))
    .min(1, "Pilih minimal 1 group untuk akun ini."),
  primaryGroupId: z.number().int().positive().optional().nullable(),
  isActive: z.boolean().optional().default(true),
};

export const createUserSchema = z.object({
  ...baseUserFields,
  password: z
    .string({ error: "Kata sandi wajib diisi." })
    .min(6, "Kata sandi minimal 6 karakter.")
    .max(128, "Kata sandi maksimal 128 karakter."),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object({
  ...baseUserFields,
});

export type UpdateUserInput = z.infer<typeof updateUserSchema>;

export const changePasswordSchema = z
  .object({
    newPassword: z
      .string({ error: "Kata sandi baru wajib diisi." })
      .min(6, "Kata sandi baru minimal 6 karakter.")
      .max(128, "Kata sandi baru maksimal 128 karakter."),
    confirmPassword: z
      .string({ error: "Konfirmasi kata sandi wajib diisi." })
      .min(6, "Konfirmasi kata sandi minimal 6 karakter."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["confirmPassword"],
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
