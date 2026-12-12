import { z } from "zod";

export const QUESTION_TYPES = [
  "likert",
  "multiple_choice",
  "checkbox",
  "dropdown",
  "short_text",
  "long_text",
] as const;

export type SurveyQuestionType = (typeof QUESTION_TYPES)[number];

export const SURVEY_SEMESTERS = ["Ganjil", "Genap"] as const;
export type SurveySemester = (typeof SURVEY_SEMESTERS)[number];

export const surveyFormSchema = z.object({
  title: z
    .string({ error: "Judul survey wajib diisi." })
    .trim()
    .min(3, "Judul survey minimal 3 karakter.")
    .max(160, "Judul survey maksimal 160 karakter."),
  description: z
    .string()
    .trim()
    .max(5000, "Deskripsi survey maksimal 5.000 karakter.")
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  periodLabel: z
    .string()
    .trim()
    .max(80, "Label periode maksimal 80 karakter.")
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  semester: z
    .union([
      z.enum(SURVEY_SEMESTERS, { error: "Semester harus Ganjil atau Genap." }),
      z.literal(""),
    ])
    .optional()
    .nullable()
    .transform((val): SurveySemester | null =>
      val === "Ganjil" || val === "Genap" ? val : null
    ),
  campusSkemaKrsId: z
    .number()
    .int()
    .positive("ID Skema KRS tidak valid.")
    .nullable()
    .optional()
    .default(null),
  campusSkemaKrsLabel: z
    .string()
    .trim()
    .max(160, "Label Skema KRS maksimal 160 karakter.")
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null))
    .default(null),
  sectionIds: z
    .array(z.number().int().positive("ID section tidak valid."))
    .max(100, "Maksimal 100 section per survey.")
    .optional()
    .default([]),
  targetRoles: z
    .array(
      z
        .string()
        .trim()
        .toLowerCase()
        .min(2, "Kode role minimal 2 karakter.")
        .max(50, "Kode role maksimal 50 karakter.")
        .regex(
          /^[a-z0-9_-]+$/,
          "Kode role hanya boleh huruf, angka, strip, atau garis bawah."
        )
    )
    .min(1, "Pilih minimal 1 target role penerima survey."),
});

export type SurveyFormInput = z.infer<typeof surveyFormSchema>;

export const publishSurveySchema = z.object({
  isPublished: z.boolean(),
});

export const surveyCategorySchema = z.object({
  name: z
    .string({ error: "Nama section / kategori wajib diisi." })
    .trim()
    .min(2, "Nama section minimal 2 karakter.")
    .max(120, "Nama section maksimal 120 karakter."),
  description: z
    .string()
    .trim()
    .max(5000, "Keterangan section maksimal 5.000 karakter.")
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  sortOrder: z.number().int().min(0).max(9999).optional().default(0),
  isKrsLoop: z.boolean().optional().default(false),
});

export type SurveyCategoryInput = z.infer<typeof surveyCategorySchema>;

const questionOptionSchema = z.object({
  label: z
    .string({ error: "Label opsi jawaban wajib diisi." })
    .trim()
    .min(1, "Label opsi tidak boleh kosong.")
    .max(200, "Label opsi maksimal 200 karakter."),
  value: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export const surveyQuestionSchema = z
  .object({
    categoryId: z
      .number({ error: "Section / kategori pertanyaan wajib dipilih." })
      .int()
      .positive("ID section tidak valid."),
    questionText: z
      .string({ error: "Teks pertanyaan wajib diisi." })
      .trim()
      .min(3, "Pertanyaan minimal 3 karakter.")
      .max(5000, "Pertanyaan maksimal 5.000 karakter."),
    helperText: z
      .string()
      .trim()
      .max(5000, "Teks petunjuk maksimal 5.000 karakter.")
      .optional()
      .nullable()
      .transform((val) => (val && val.length > 0 ? val : null)),
    questionType: z.enum(QUESTION_TYPES),
    scaleMin: z.number().int().min(1).max(2).optional().default(1),
    scaleMax: z.number().int().min(3).max(10).optional().default(5),
    scaleMinLabel: z
      .string()
      .trim()
      .max(80)
      .optional()
      .nullable()
      .transform((val) => (val && val.length > 0 ? val : "Sangat Tidak Puas")),
    scaleMaxLabel: z
      .string()
      .trim()
      .max(80)
      .optional()
      .nullable()
      .transform((val) => (val && val.length > 0 ? val : "Sangat Puas")),
    isRequired: z.boolean().optional().default(true),
    sortOrder: z.number().int().min(0).max(9999).optional().default(0),
    isActive: z.boolean().optional().default(true),
    parentQuestionId: z
      .number()
      .int()
      .positive("ID pertanyaan pemicu tidak valid.")
      .nullable()
      .optional()
      .default(null),
    triggerAnswerValue: z
      .string()
      .trim()
      .max(255, "Nilai jawaban pemicu maksimal 255 karakter.")
      .nullable()
      .optional()
      .transform((val) => (val && val.length > 0 ? val : null))
      .default(null),
    targetRoles: z
      .array(
        z
          .string()
          .trim()
          .toLowerCase()
          .min(2, "Kode role minimal 2 karakter.")
          .max(50, "Kode role maksimal 50 karakter.")
          .regex(
            /^[a-z0-9_-]+$/,
            "Kode role hanya boleh huruf, angka, strip, atau garis bawah."
          )
      )
      .min(1, "Pilih minimal 1 target role untuk pertanyaan ini."),
    options: z.array(questionOptionSchema).optional().default([]),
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
        message: "Minimal 2 opsi jawaban diperlukan untuk tipe pilihan ini.",
      });
    }

    if (data.questionType === "likert" && data.scaleMax <= data.scaleMin) {
      ctx.addIssue({
        code: "custom",
        path: ["scaleMax"],
        message: "Nilai skala maksimum harus lebih besar dari skala minimum.",
      });
    }

    if (data.parentQuestionId !== null && !data.triggerAnswerValue) {
      ctx.addIssue({
        code: "custom",
        path: ["triggerAnswerValue"],
        message:
          "Pilih atau tuliskan jawaban pemicu agar pertanyaan lanjutan dapat tampil.",
      });
    }
  });

export type SurveyQuestionInput = z.infer<typeof surveyQuestionSchema>;

export const submitSurveySchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.number().int().positive(),
        targetSkedulId: z.number().int().min(0).optional().default(0),
        answerText: z
          .string()
          .trim()
          .max(5000, "Jawaban teks maksimal 5.000 karakter.")
          .optional()
          .nullable(),
        answerNumeric: z.number().finite().optional().nullable(),
        answerChoices: z
          .array(z.string().trim().min(1).max(200))
          .max(50)
          .optional()
          .nullable(),
      })
    )
    .min(1, "Minimal 1 jawaban harus dikirim."),
});

export type SubmitSurveyInput = z.infer<typeof submitSurveySchema>;
