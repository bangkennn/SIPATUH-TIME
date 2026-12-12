import { z } from "zod";

export const QUESTION_TYPE_OPTIONS = [
  { value: "likert", label: "Skala Likert (1–5)" },
  { value: "multiple_choice", label: "Pilihan Ganda (Radio)" },
  { value: "checkbox", label: "Kotak Centang (Multi Pilih)" },
  { value: "dropdown", label: "Dropdown" },
  { value: "short_text", label: "Jawaban Singkat" },
  { value: "long_text", label: "Paragraf / Uraian" },
] as const;

export type SurveyQuestionType = (typeof QUESTION_TYPE_OPTIONS)[number]["value"];

export const DEFAULT_SURVEY_ROLES = [
  { code: "mahasiswa", label: "Mahasiswa" },
  { code: "dosen", label: "Dosen" },
  { code: "prodi", label: "Prodi" },
  { code: "keuangan", label: "Keuangan" },
  { code: "marketing", label: "Marketing" },
  { code: "administrator", label: "Administrator" },
] as const;

export const SURVEY_SEMESTER_OPTIONS = [
  { value: "Ganjil", label: "Ganjil" },
  { value: "Genap", label: "Genap" },
] as const;

export type SurveySemester = (typeof SURVEY_SEMESTER_OPTIONS)[number]["value"];

export const surveyFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Judul survey minimal 3 karakter.")
    .max(160, "Judul survey maksimal 160 karakter."),
  description: z
    .string()
    .trim()
    .max(5000, "Deskripsi maksimal 5.000 karakter."),
  periodLabel: z.string().trim().max(80, "Periode maksimal 80 karakter."),
  semester: z.enum(["", "Ganjil", "Genap"]),
  campusSkemaKrsId: z.number().int().positive().nullable(),
  campusSkemaKrsLabel: z.string().trim().max(160),
  sectionIds: z.array(z.number().int().positive()),
  targetRoles: z
    .array(
      z
        .string()
        .trim()
        .toLowerCase()
        .min(2)
        .max(50)
        .regex(/^[a-z0-9_-]+$/)
    )
    .min(1, "Pilih minimal 1 target role penerima survey."),
});

export type SurveyFormValues = z.infer<typeof surveyFormSchema>;

export const surveyCategoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama section/kategori minimal 2 karakter.")
    .max(120, "Nama section/kategori maksimal 120 karakter."),
  description: z
    .string()
    .trim()
    .max(5000, "Keterangan section maksimal 5.000 karakter."),
  sortOrder: z.number().int().min(0).max(9999),
  isKrsLoop: z.boolean(),
});

export type SurveyCategoryFormValues = z.infer<typeof surveyCategoryFormSchema>;

export const surveyQuestionFormSchema = z
  .object({
    categoryId: z.number().int().positive("Pilih section/kategori pertanyaan."),
    questionText: z
      .string()
      .trim()
      .min(3, "Teks pertanyaan minimal 3 karakter.")
      .max(5000, "Teks pertanyaan maksimal 5.000 karakter."),
    helperText: z
      .string()
      .trim()
      .max(5000, "Petunjuk maksimal 5.000 karakter."),
    questionType: z.enum([
      "likert",
      "multiple_choice",
      "checkbox",
      "dropdown",
      "short_text",
      "long_text",
    ]),
    scaleMin: z.number().int().min(1).max(2),
    scaleMax: z.number().int().min(3).max(10),
    scaleMinLabel: z.string().trim().max(80),
    scaleMaxLabel: z.string().trim().max(80),
    isRequired: z.boolean(),
    sortOrder: z.number().int().min(0).max(9999),
    isActive: z.boolean(),
    parentQuestionId: z.number().int().positive().nullable(),
    triggerAnswerValue: z
      .string()
      .trim()
      .max(255, "Nilai jawaban pemicu maksimal 255 karakter."),
    targetRoles: z
      .array(
        z
          .string()
          .trim()
          .toLowerCase()
          .min(2)
          .max(50)
          .regex(/^[a-z0-9_-]+$/)
      )
      .min(1, "Pilih minimal 1 target role untuk pertanyaan ini."),
    options: z.array(
      z.object({
        label: z.string().trim().min(1, "Label opsi tidak boleh kosong.").max(200),
      })
    ),
  })
  .superRefine((data, ctx) => {
    const needsOptions =
      data.questionType === "multiple_choice" ||
      data.questionType === "checkbox" ||
      data.questionType === "dropdown";
    if (needsOptions && data.options.length < 2) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message: "Tambahkan minimal 2 opsi jawaban.",
      });
    }
    if (data.questionType === "likert" && data.scaleMax <= data.scaleMin) {
      ctx.addIssue({
        code: "custom",
        path: ["scaleMax"],
        message: "Skala maksimum harus lebih besar dari skala minimum.",
      });
    }
    if (data.parentQuestionId !== null && !data.triggerAnswerValue) {
      ctx.addIssue({
        code: "custom",
        path: ["triggerAnswerValue"],
        message:
          "Pilih atau tuliskan jawaban pemicu untuk pertanyaan lanjutan ini.",
      });
    }
  });

export type SurveyQuestionFormValues = z.infer<typeof surveyQuestionFormSchema>;
