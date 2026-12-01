import { z } from "zod";

export const groupFormSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "Kode group minimal 2 karakter.")
    .max(50, "Kode group maksimal 50 karakter.")
    .regex(
      /^[A-Z0-9_]+$/,
      "Gunakan huruf kapital, angka, dan garis bawah (_) saja."
    ),
  name: z
    .string()
    .trim()
    .min(2, "Nama group minimal 2 karakter.")
    .max(100, "Nama group maksimal 100 karakter."),
  defaultRoute: z
    .string()
    .trim()
    .min(1, "Default route wajib diisi.")
    .max(150, "Default route maksimal 150 karakter.")
    .refine(
      (val) => val.startsWith("/") && !val.startsWith("//"),
      "Default route harus diawali '/' (contoh: /audit/dekan/dashboard)."
    ),
  description: z.string().trim().max(255, "Deskripsi maksimal 255 karakter."),
  isActive: z.boolean(),
});

export type GroupFormValues = z.infer<typeof groupFormSchema>;

const baseUserFormSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username minimal 3 karakter.")
    .max(60, "Username maksimal 60 karakter.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Username hanya boleh huruf, angka, titik, garis bawah, atau strip."
    ),
  fullName: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(120, "Nama lengkap maksimal 120 karakter."),
  nidn: z.string().trim().max(30, "NIDN maksimal 30 karakter."),
  email: z
    .string()
    .trim()
    .max(120, "Email maksimal 120 karakter.")
    .refine(
      (val) => val === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      "Format email tidak valid."
    ),
  groupIds: z
    .array(z.number().int().positive())
    .min(1, "Pilih minimal 1 group untuk akun ini."),
  primaryGroupId: z.number().int().positive().nullable(),
  isActive: z.boolean(),
});

export const createUserFormSchema = baseUserFormSchema.extend({
  password: z
    .string()
    .min(6, "Kata sandi minimal 6 karakter.")
    .max(128, "Kata sandi maksimal 128 karakter."),
});

export type CreateUserFormValues = z.infer<typeof createUserFormSchema>;

export const editUserFormSchema = baseUserFormSchema;
export type EditUserFormValues = z.infer<typeof editUserFormSchema>;

export const changePasswordFormSchema = z
  .object({
    newPassword: z
      .string()
      .min(6, "Kata sandi baru minimal 6 karakter.")
      .max(128, "Kata sandi baru maksimal 128 karakter."),
    confirmPassword: z
      .string()
      .min(6, "Konfirmasi kata sandi minimal 6 karakter."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["confirmPassword"],
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordFormSchema>;
