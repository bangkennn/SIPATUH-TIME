import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { dbPool } from "@/lib/db";
import type {
  SurveyCategoryInput,
  SurveyFormInput,
  SurveyQuestionInput,
  SurveyQuestionType,
  SurveySemester,
} from "@/schemas/survey.schema";

export interface SurveyFormSectionRefDto {
  categoryId: number;
  name: string;
  sortOrder: number;
  questionCount: number;
  isKrsLoop: boolean;
}

export interface SurveyFormDto {
  id: number;
  title: string;
  description: string | null;
  periodLabel: string | null;
  semester: SurveySemester | null;
  campusSkemaKrsId: number | null;
  campusSkemaKrsLabel: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  sectionCount: number;
  questionCount: number;
  responseCount: number;
  targetRoles: string[];
  sections: SurveyFormSectionRefDto[];
  createdAt: string;
}

export interface SurveyCategoryDto {
  id: number;
  name: string;
  description: string | null;
  sortOrder: number;
  isKrsLoop: boolean;
  questionCount: number;
  usageCount: number;
  createdAt: string;
}

export interface SurveyOptionDto {
  id: number;
  label: string;
  value: string;
  sortOrder: number;
}

export class SurveyQuestionValidationError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "SurveyQuestionValidationError";
    this.statusCode = statusCode;
  }
}

export interface SurveyQuestionDto {
  id: number;
  categoryId: number;
  categoryName: string;
  questionText: string;
  helperText: string | null;
  questionType: SurveyQuestionType;
  scaleMin: number;
  scaleMax: number;
  scaleMinLabel: string;
  scaleMaxLabel: string;
  isRequired: boolean;
  sortOrder: number;
  isActive: boolean;
  parentQuestionId: number | null;
  parentQuestionText: string | null;
  triggerAnswerValue: string | null;
  targetRoles: string[];
  options: SurveyOptionDto[];
  createdAt: string;
}

export interface SurveyResponseRecordDto {
  id: number;
  surveyId: number;
  surveyTitle: string;
  respondentUsername: string;
  respondentName: string;
  respondentRole: string;
  submittedAt: string;
  answerCount: number;
}

export interface SurveyResponseDetailAnswerDto {
  questionId: number;
  categoryId: number;
  categoryName: string;
  questionText: string;
  questionType: SurveyQuestionType;
  targetSkedulId: number;
  targetDosenId: number | null;
  targetDosenName: string | null;
  targetMataKuliahId: number | null;
  targetMataKuliahName: string | null;
  targetKelas: string | null;
  answerText: string | null;
  answerNumeric: number | null;
  answerChoices: string[];
  answerDisplay: string;
}

export interface SurveyResponseDetailDto extends SurveyResponseRecordDto {
  answers: SurveyResponseDetailAnswerDto[];
}

export interface QuestionChartPoint {
  label: string;
  count: number;
}

export interface QuestionAnalyticsDto {
  questionId: number;
  surveyId: number;
  surveyTitle: string;
  categoryId: number;
  categoryName: string;
  questionText: string;
  questionType: SurveyQuestionType;
  totalAnswers: number;
  averageScore: number | null;
  distribution: QuestionChartPoint[];
  sampleTexts: string[];
}

export interface DosenAnalyticsSummaryDto {
  dosenId: number;
  dosenName: string;
  totalAnswers: number;
  averageScore: number | null;
  courses: string[];
}

export interface FlatAnswerExportDto {
  responseId: number;
  respondentUsername: string;
  respondentName: string;
  respondentRole: string;
  submittedAt: string;
  questionId: number;
  categoryName: string;
  questionText: string;
  targetSkedulId: number;
  targetDosenId: number | null;
  targetDosenName: string | null;
  targetMataKuliahId: number | null;
  targetMataKuliahName: string | null;
  targetKelas: string | null;
  answerNumeric: number | null;
  answerDisplay: string;
}

export interface SurveyAnalyticsReportDto {
  summary: {
    totalResponses: number;
    publishedSurveys: number;
    totalQuestions: number;
    bySurvey: Array<{ surveyId: number; label: string; count: number }>;
    byRole: Array<{ label: string; count: number }>;
  };
  dosenSummary: DosenAnalyticsSummaryDto[];
  questionAnalytics: QuestionAnalyticsDto[];
  records: SurveyResponseRecordDto[];
  flatAnswers: FlatAnswerExportDto[];
}

interface SurveyFormRow extends RowDataPacket {
  id: number;
  title: string;
  description: string | null;
  period_label: string | null;
  semester: string | null;
  campus_skema_krs_id: number | null;
  campus_skema_krs_label: string | null;
  is_published: number;
  published_at: Date | string | null;
  section_count: number;
  question_count: number;
  response_count: number;
  created_at: Date | string;
}

interface SurveyFormSectionRow extends RowDataPacket {
  survey_id: number;
  category_id: number;
  category_name: string;
  sort_order: number;
  is_krs_loop: number;
  question_count: number;
}

interface SurveyFormRoleRow extends RowDataPacket {
  survey_id: number;
  role_code: string;
}

interface CategoryRow extends RowDataPacket {
  id: number;
  name: string;
  description: string | null;
  sort_order: number;
  is_krs_loop: number;
  question_count: number;
  usage_count: number;
  created_at: Date | string;
}

interface QuestionRow extends RowDataPacket {
  id: number;
  category_id: number;
  category_name: string;
  question_text: string;
  helper_text: string | null;
  question_type: SurveyQuestionType;
  scale_min: number;
  scale_max: number;
  scale_min_label: string | null;
  scale_max_label: string | null;
  is_required: number;
  sort_order: number;
  is_active: number;
  parent_question_id: number | null;
  parent_question_text: string | null;
  trigger_answer_value: string | null;
  created_at: Date | string;
}

interface OptionRow extends RowDataPacket {
  id: number;
  question_id: number;
  option_label: string;
  option_value: string;
  sort_order: number;
}

interface RoleRow extends RowDataPacket {
  question_id: number;
  role_code: string;
}

interface ResponseRecordRow extends RowDataPacket {
  id: number;
  survey_id: number;
  survey_title: string;
  respondent_username: string;
  respondent_name: string;
  respondent_role: string;
  submitted_at: Date | string;
  answer_count: number;
}

interface AnswerJoinRow extends RowDataPacket {
  response_id: number;
  question_id: number;
  category_id: number;
  category_name: string;
  question_text: string;
  question_type: SurveyQuestionType;
  target_skedul_id: number;
  target_dosen_id: number | null;
  target_dosen_name: string | null;
  target_matakuliah_id: number | null;
  target_matakuliah_name: string | null;
  target_kelas: string | null;
  answer_text: string | null;
  answer_numeric: string | number | null;
  answer_json: string | null;
}

function toIso(val: Date | string | null): string | null {
  if (!val) return null;
  return val instanceof Date ? val.toISOString() : String(val);
}

function parseChoicesJson(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === "string");
    }
    return [];
  } catch {
    return [];
  }
}

function normalizeSemester(val: string | null | undefined): SurveySemester | null {
  if (val === "Ganjil" || val === "Genap") return val;
  return null;
}

function mapSurveyFormRow(
  row: SurveyFormRow,
  sections: SurveyFormSectionRefDto[] = [],
  targetRoles: string[] = []
): SurveyFormDto {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    periodLabel: row.period_label,
    semester: normalizeSemester(row.semester),
    campusSkemaKrsId: row.campus_skema_krs_id ?? null,
    campusSkemaKrsLabel: row.campus_skema_krs_label ?? null,
    isPublished: row.is_published === 1,
    publishedAt: toIso(row.published_at),
    sectionCount: Number(row.section_count || 0),
    questionCount: Number(row.question_count || 0),
    responseCount: Number(row.response_count || 0),
    targetRoles,
    sections,
    createdAt: toIso(row.created_at) ?? "",
  };
}

function mapCategoryRow(row: CategoryRow): SurveyCategoryDto {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    sortOrder: Number(row.sort_order || 0),
    isKrsLoop: row.is_krs_loop === 1,
    questionCount: Number(row.question_count || 0),
    usageCount: Number(row.usage_count || 0),
    createdAt: toIso(row.created_at) ?? "",
  };
}

// --- SURVEY FORMS (PUBLIKASI SURVEY — MEMILIH SECTION DARI MASTER) ---

async function attachSectionsToSurveyForms(
  rows: SurveyFormRow[]
): Promise<SurveyFormDto[]> {
  if (rows.length === 0) return [];
  const surveyIds = rows.map((r) => r.id);
  const placeholders = surveyIds.map(() => "?").join(", ");

  const [[secRows], [roleRows]] = await Promise.all([
    dbPool.execute<SurveyFormSectionRow[]>(
      `SELECT
         sfs.survey_id,
         sfs.category_id,
         c.name AS category_name,
         sfs.sort_order,
         c.is_krs_loop,
         (SELECT COUNT(*) FROM survey_questions q WHERE q.category_id = c.id AND q.is_active = 1) AS question_count
       FROM survey_form_sections sfs
       INNER JOIN survey_categories c ON c.id = sfs.category_id
       WHERE sfs.survey_id IN (${placeholders})
       ORDER BY sfs.sort_order ASC, sfs.id ASC`,
      surveyIds
    ),
    dbPool.execute<SurveyFormRoleRow[]>(
      `SELECT survey_id, role_code
       FROM survey_form_roles
       WHERE survey_id IN (${placeholders})
       ORDER BY role_code ASC`,
      surveyIds
    ),
  ]);

  const secMap = new Map<number, SurveyFormSectionRefDto[]>();
  for (const s of secRows) {
    const list = secMap.get(s.survey_id) ?? [];
    list.push({
      categoryId: s.category_id,
      name: s.category_name,
      sortOrder: Number(s.sort_order || 0),
      questionCount: Number(s.question_count || 0),
      isKrsLoop: s.is_krs_loop === 1,
    });
    secMap.set(s.survey_id, list);
  }

  const roleMap = new Map<number, string[]>();
  for (const r of roleRows) {
    const list = roleMap.get(r.survey_id) ?? [];
    list.push(r.role_code);
    roleMap.set(r.survey_id, list);
  }

  return rows.map((r) =>
    mapSurveyFormRow(r, secMap.get(r.id) ?? [], roleMap.get(r.id) ?? [])
  );
}

export async function listSurveyForms(): Promise<SurveyFormDto[]> {
  const [rows] = await dbPool.execute<SurveyFormRow[]>(
    `SELECT
       sf.id,
       sf.title,
       sf.description,
       sf.period_label,
       sf.semester,
       sf.campus_skema_krs_id,
       sf.campus_skema_krs_label,
       sf.is_published,
       sf.published_at,
       sf.created_at,
       (SELECT COUNT(*) FROM survey_form_sections sfs WHERE sfs.survey_id = sf.id) AS section_count,
       (SELECT COUNT(*)
        FROM survey_questions q
        INNER JOIN survey_form_sections sfs ON sfs.category_id = q.category_id
        WHERE sfs.survey_id = sf.id AND q.is_active = 1) AS question_count,
       (SELECT COUNT(*) FROM survey_responses r WHERE r.survey_id = sf.id) AS response_count
     FROM survey_forms sf
     ORDER BY sf.id DESC
     LIMIT 100`
  );
  return attachSectionsToSurveyForms(rows);
}

export async function findSurveyFormById(
  id: number
): Promise<SurveyFormDto | null> {
  const [rows] = await dbPool.execute<SurveyFormRow[]>(
    `SELECT
       sf.id,
       sf.title,
       sf.description,
       sf.period_label,
       sf.semester,
       sf.campus_skema_krs_id,
       sf.campus_skema_krs_label,
       sf.is_published,
       sf.published_at,
       sf.created_at,
       (SELECT COUNT(*) FROM survey_form_sections sfs WHERE sfs.survey_id = sf.id) AS section_count,
       (SELECT COUNT(*)
        FROM survey_questions q
        INNER JOIN survey_form_sections sfs ON sfs.category_id = q.category_id
        WHERE sfs.survey_id = sf.id AND q.is_active = 1) AS question_count,
       (SELECT COUNT(*) FROM survey_responses r WHERE r.survey_id = sf.id) AS response_count
     FROM survey_forms sf
     WHERE sf.id = ?
     LIMIT 1`,
    [id]
  );
  const mapped = await attachSectionsToSurveyForms(rows);
  return mapped[0] ?? null;
}

export async function createSurveyForm(
  input: SurveyFormInput
): Promise<SurveyFormDto> {
  const uniqueSectionIds = Array.from(new Set(input.sectionIds ?? []));
  const uniqueTargetRoles = Array.from(new Set(input.targetRoles ?? []));
  const conn = await dbPool.getConnection();
  try {
    await conn.beginTransaction();

    const [res] = await conn.execute<ResultSetHeader>(
      `INSERT INTO survey_forms
       (title, description, period_label, semester, campus_skema_krs_id, campus_skema_krs_label, is_published)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [
        input.title,
        input.description,
        input.periodLabel,
        input.semester ?? null,
        input.campusSkemaKrsId ?? null,
        input.campusSkemaKrsId ? input.campusSkemaKrsLabel ?? null : null,
      ]
    );
    const surveyId = res.insertId;

    for (let idx = 0; idx < uniqueSectionIds.length; idx++) {
      await conn.execute(
        `INSERT INTO survey_form_sections (survey_id, category_id, sort_order)
         VALUES (?, ?, ?)`,
        [surveyId, uniqueSectionIds[idx], idx + 1]
      );
    }

    for (const roleCode of uniqueTargetRoles) {
      await conn.execute(
        `INSERT INTO survey_form_roles (survey_id, role_code)
         VALUES (?, ?)`,
        [surveyId, roleCode]
      );
    }

    await conn.commit();
    const created = await findSurveyFormById(surveyId);
    if (!created) throw new Error("Gagal membaca survey yang baru dibuat.");
    return created;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function updateSurveyForm(
  id: number,
  input: SurveyFormInput
): Promise<SurveyFormDto | null> {
  const uniqueSectionIds = Array.from(new Set(input.sectionIds ?? []));
  const uniqueTargetRoles = Array.from(new Set(input.targetRoles ?? []));
  const conn = await dbPool.getConnection();
  try {
    await conn.beginTransaction();

    const [res] = await conn.execute<ResultSetHeader>(
      `UPDATE survey_forms
       SET title = ?, description = ?, period_label = ?, semester = ?,
           campus_skema_krs_id = ?, campus_skema_krs_label = ?
       WHERE id = ?`,
      [
        input.title,
        input.description,
        input.periodLabel,
        input.semester ?? null,
        input.campusSkemaKrsId ?? null,
        input.campusSkemaKrsId ? input.campusSkemaKrsLabel ?? null : null,
        id,
      ]
    );
    if (res.affectedRows === 0) {
      await conn.rollback();
      return null;
    }

    await conn.execute("DELETE FROM survey_form_sections WHERE survey_id = ?", [
      id,
    ]);
    for (let idx = 0; idx < uniqueSectionIds.length; idx++) {
      await conn.execute(
        `INSERT INTO survey_form_sections (survey_id, category_id, sort_order)
         VALUES (?, ?, ?)`,
        [id, uniqueSectionIds[idx], idx + 1]
      );
    }

    await conn.execute("DELETE FROM survey_form_roles WHERE survey_id = ?", [
      id,
    ]);
    for (const roleCode of uniqueTargetRoles) {
      await conn.execute(
        `INSERT INTO survey_form_roles (survey_id, role_code)
         VALUES (?, ?)`,
        [id, roleCode]
      );
    }

    await conn.commit();
    return findSurveyFormById(id);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function setSurveyFormPublished(
  id: number,
  isPublished: boolean
): Promise<SurveyFormDto | null> {
  const [res] = await dbPool.execute<ResultSetHeader>(
    `UPDATE survey_forms
     SET is_published = ?, published_at = CASE WHEN ? = 1 THEN NOW() ELSE NULL END
     WHERE id = ?`,
    [isPublished ? 1 : 0, isPublished ? 1 : 0, id]
  );
  if (res.affectedRows === 0) return null;
  return findSurveyFormById(id);
}

export async function deleteSurveyForm(id: number): Promise<boolean> {
  const [res] = await dbPool.execute<ResultSetHeader>(
    "DELETE FROM survey_forms WHERE id = ?",
    [id]
  );
  return res.affectedRows > 0;
}

// --- MASTER SECTIONS / CATEGORIES (REUSABLE LINTAS SURVEY) ---

export async function listSurveyCategories(
  surveyId?: number
): Promise<SurveyCategoryDto[]> {
  if (surveyId) {
    const [rows] = await dbPool.execute<CategoryRow[]>(
      `SELECT
         c.id,
         c.name,
         c.description,
         sfs.sort_order,
         c.is_krs_loop,
         c.created_at,
         (SELECT COUNT(*) FROM survey_questions q WHERE q.category_id = c.id) AS question_count,
         (SELECT COUNT(*) FROM survey_form_sections s2 WHERE s2.category_id = c.id) AS usage_count
       FROM survey_categories c
       INNER JOIN survey_form_sections sfs ON sfs.category_id = c.id
       WHERE sfs.survey_id = ?
       ORDER BY sfs.sort_order ASC, c.id ASC
       LIMIT 200`,
      [surveyId]
    );
    return rows.map(mapCategoryRow);
  }

  const [rows] = await dbPool.execute<CategoryRow[]>(
    `SELECT
       c.id,
       c.name,
       c.description,
       c.sort_order,
       c.is_krs_loop,
       c.created_at,
       (SELECT COUNT(*) FROM survey_questions q WHERE q.category_id = c.id) AS question_count,
       (SELECT COUNT(*) FROM survey_form_sections s2 WHERE s2.category_id = c.id) AS usage_count
     FROM survey_categories c
     ORDER BY c.sort_order ASC, c.id ASC
     LIMIT 200`
  );
  return rows.map(mapCategoryRow);
}

export async function findSurveyCategoryById(
  id: number
): Promise<SurveyCategoryDto | null> {
  const [rows] = await dbPool.execute<CategoryRow[]>(
    `SELECT
       c.id,
       c.name,
       c.description,
       c.sort_order,
       c.is_krs_loop,
       c.created_at,
       (SELECT COUNT(*) FROM survey_questions q WHERE q.category_id = c.id) AS question_count,
       (SELECT COUNT(*) FROM survey_form_sections s2 WHERE s2.category_id = c.id) AS usage_count
     FROM survey_categories c
     WHERE c.id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] ? mapCategoryRow(rows[0]) : null;
}

export async function createSurveyCategory(
  input: SurveyCategoryInput
): Promise<SurveyCategoryDto> {
  const [res] = await dbPool.execute<ResultSetHeader>(
    `INSERT INTO survey_categories (name, description, sort_order, is_krs_loop)
     VALUES (?, ?, ?, ?)`,
    [input.name, input.description, input.sortOrder, input.isKrsLoop ? 1 : 0]
  );
  const created = await findSurveyCategoryById(res.insertId);
  if (!created) throw new Error("Gagal membaca section yang baru dibuat.");
  return created;
}

export async function updateSurveyCategory(
  id: number,
  input: SurveyCategoryInput
): Promise<SurveyCategoryDto | null> {
  const [res] = await dbPool.execute<ResultSetHeader>(
    `UPDATE survey_categories
     SET name = ?, description = ?, sort_order = ?, is_krs_loop = ?
     WHERE id = ?`,
    [input.name, input.description, input.sortOrder, input.isKrsLoop ? 1 : 0, id]
  );
  if (res.affectedRows === 0) return null;
  return findSurveyCategoryById(id);
}

export async function deleteSurveyCategory(id: number): Promise<boolean> {
  const [res] = await dbPool.execute<ResultSetHeader>(
    "DELETE FROM survey_categories WHERE id = ?",
    [id]
  );
  return res.affectedRows > 0;
}

// --- QUESTIONS ---

async function attachQuestionRelations(
  rows: QuestionRow[]
): Promise<SurveyQuestionDto[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => "?").join(", ");

  const [optionRows] = await dbPool.execute<OptionRow[]>(
    `SELECT id, question_id, option_label, option_value, sort_order
     FROM survey_question_options
     WHERE question_id IN (${placeholders})
     ORDER BY sort_order ASC, id ASC`,
    ids
  );

  const [roleRows] = await dbPool.execute<RoleRow[]>(
    `SELECT question_id, role_code
     FROM survey_question_roles
     WHERE question_id IN (${placeholders})
     ORDER BY role_code ASC`,
    ids
  );

  const optionsMap = new Map<number, SurveyOptionDto[]>();
  for (const opt of optionRows) {
    const list = optionsMap.get(opt.question_id) ?? [];
    list.push({
      id: opt.id,
      label: opt.option_label,
      value: opt.option_value,
      sortOrder: opt.sort_order,
    });
    optionsMap.set(opt.question_id, list);
  }

  const rolesMap = new Map<number, string[]>();
  for (const role of roleRows) {
    const list = rolesMap.get(role.question_id) ?? [];
    list.push(role.role_code);
    rolesMap.set(role.question_id, list);
  }

  return rows.map((row) => ({
    id: row.id,
    categoryId: row.category_id,
    categoryName: row.category_name,
    questionText: row.question_text,
    helperText: row.helper_text,
    questionType: row.question_type,
    scaleMin: Number(row.scale_min || 1),
    scaleMax: Number(row.scale_max || 5),
    scaleMinLabel: row.scale_min_label || "Sangat Tidak Puas",
    scaleMaxLabel: row.scale_max_label || "Sangat Puas",
    isRequired: row.is_required === 1,
    sortOrder: Number(row.sort_order || 0),
    isActive: row.is_active === 1,
    parentQuestionId: row.parent_question_id ?? null,
    parentQuestionText: row.parent_question_text ?? null,
    triggerAnswerValue: row.trigger_answer_value ?? null,
    targetRoles: rolesMap.get(row.id) ?? [],
    options: optionsMap.get(row.id) ?? [],
    createdAt: toIso(row.created_at) ?? "",
  }));
}

export async function listSurveyQuestions(filters?: {
  surveyId?: number;
  categoryId?: number;
  roleCode?: string;
  questionType?: string;
  search?: string;
}): Promise<SurveyQuestionDto[]> {
  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (filters?.surveyId) {
    conditions.push(
      "EXISTS (SELECT 1 FROM survey_form_sections sfs WHERE sfs.category_id = q.category_id AND sfs.survey_id = ?)"
    );
    params.push(filters.surveyId);
  }
  if (filters?.categoryId) {
    conditions.push("q.category_id = ?");
    params.push(filters.categoryId);
  }
  if (filters?.roleCode && filters.roleCode.trim().length > 0) {
    conditions.push(
      "EXISTS (SELECT 1 FROM survey_question_roles qr WHERE qr.question_id = q.id AND qr.role_code = ?)"
    );
    params.push(filters.roleCode.trim().toLowerCase());
  }
  if (filters?.questionType && filters.questionType.trim().length > 0) {
    conditions.push("q.question_type = ?");
    params.push(filters.questionType.trim());
  }
  if (filters?.search && filters.search.trim().length > 0) {
    const kw = `%${filters.search.trim()}%`;
    conditions.push("(q.question_text LIKE ? OR q.helper_text LIKE ?)");
    params.push(kw, kw);
  }

  const whereSql =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const [rows] = await dbPool.execute<QuestionRow[]>(
    `SELECT
       q.id,
       q.category_id,
       c.name AS category_name,
       q.question_text,
       q.helper_text,
       q.question_type,
       q.scale_min,
       q.scale_max,
       q.scale_min_label,
       q.scale_max_label,
       q.is_required,
       q.sort_order,
       q.is_active,
       q.parent_question_id,
       pq.question_text AS parent_question_text,
       q.trigger_answer_value,
       q.created_at
     FROM survey_questions q
     INNER JOIN survey_categories c ON c.id = q.category_id
     LEFT JOIN survey_questions pq ON pq.id = q.parent_question_id
     ${whereSql}
     ORDER BY c.sort_order ASC, q.sort_order ASC, q.id ASC
     LIMIT 300`,
    params
  );

  return attachQuestionRelations(rows);
}

export async function findSurveyQuestionById(
  id: number
): Promise<SurveyQuestionDto | null> {
  const [rows] = await dbPool.execute<QuestionRow[]>(
    `SELECT
       q.id,
       q.category_id,
       c.name AS category_name,
       q.question_text,
       q.helper_text,
       q.question_type,
       q.scale_min,
       q.scale_max,
       q.scale_min_label,
       q.scale_max_label,
       q.is_required,
       q.sort_order,
       q.is_active,
       q.parent_question_id,
       pq.question_text AS parent_question_text,
       q.trigger_answer_value,
       q.created_at
     FROM survey_questions q
     INNER JOIN survey_categories c ON c.id = q.category_id
     LEFT JOIN survey_questions pq ON pq.id = q.parent_question_id
     WHERE q.id = ?
     LIMIT 1`,
    [id]
  );
  const mapped = await attachQuestionRelations(rows);
  return mapped[0] ?? null;
}

async function validateParentQuestionLink(
  currentQuestionId: number | null,
  parentQuestionId: number | null
): Promise<void> {
  if (parentQuestionId === null) return;
  if (currentQuestionId !== null && parentQuestionId === currentQuestionId) {
    throw new SurveyQuestionValidationError(
      "Pertanyaan tidak dapat menjadikan dirinya sendiri sebagai pertanyaan pemicu."
    );
  }

  let cursor: number | null = parentQuestionId;
  const visited = new Set<number>(
    currentQuestionId !== null ? [currentQuestionId] : []
  );

  for (let depth = 0; depth < 25 && cursor !== null; depth++) {
    const lookupId: number = cursor;
    if (visited.has(lookupId)) {
      throw new SurveyQuestionValidationError(
        "Logika bersyarat tidak boleh membentuk siklus melingkar antar pertanyaan."
      );
    }
    visited.add(lookupId);

    const [rows] = await dbPool.execute<RowDataPacket[]>(
      "SELECT id, parent_question_id FROM survey_questions WHERE id = ? LIMIT 1",
      [lookupId]
    );
    const firstRow = rows[0] as
      | { id: number; parent_question_id: number | null }
      | undefined;
    if (!firstRow) {
      if (depth === 0) {
        throw new SurveyQuestionValidationError(
          "Pertanyaan pemicu yang dipilih tidak ditemukan."
        );
      }
      break;
    }
    cursor =
      firstRow.parent_question_id !== null
        ? Number(firstRow.parent_question_id)
        : null;
  }
}

export async function createSurveyQuestion(
  input: SurveyQuestionInput
): Promise<SurveyQuestionDto> {
  const parentId = input.parentQuestionId ?? null;
  const triggerVal = parentId !== null ? input.triggerAnswerValue ?? null : null;
  await validateParentQuestionLink(null, parentId);

  const uniqueRoles = Array.from(new Set(input.targetRoles));
  const conn = await dbPool.getConnection();
  try {
    await conn.beginTransaction();

    const [ins] = await conn.execute<ResultSetHeader>(
      `INSERT INTO survey_questions
       (category_id, question_text, helper_text, question_type, scale_min, scale_max, scale_min_label, scale_max_label, is_required, sort_order, is_active, parent_question_id, trigger_answer_value)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.categoryId,
        input.questionText,
        input.helperText,
        input.questionType,
        input.scaleMin,
        input.scaleMax,
        input.scaleMinLabel,
        input.scaleMaxLabel,
        input.isRequired ? 1 : 0,
        input.sortOrder,
        input.isActive ? 1 : 0,
        parentId,
        triggerVal,
      ]
    );
    const questionId = ins.insertId;

    for (let idx = 0; idx < input.options.length; idx++) {
      const opt = input.options[idx];
      await conn.execute(
        `INSERT INTO survey_question_options (question_id, option_label, option_value, sort_order)
         VALUES (?, ?, ?, ?)`,
        [questionId, opt.label, opt.value ?? opt.label, idx + 1]
      );
    }

    for (const roleCode of uniqueRoles) {
      await conn.execute(
        `INSERT INTO survey_question_roles (question_id, role_code)
         VALUES (?, ?)`,
        [questionId, roleCode]
      );
    }

    await conn.commit();
    const created = await findSurveyQuestionById(questionId);
    if (!created) throw new Error("Gagal membaca pertanyaan yang baru dibuat.");
    return created;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function updateSurveyQuestion(
  id: number,
  input: SurveyQuestionInput
): Promise<SurveyQuestionDto | null> {
  const parentId = input.parentQuestionId ?? null;
  const triggerVal = parentId !== null ? input.triggerAnswerValue ?? null : null;
  await validateParentQuestionLink(id, parentId);

  const uniqueRoles = Array.from(new Set(input.targetRoles));
  const conn = await dbPool.getConnection();
  try {
    await conn.beginTransaction();

    const [upd] = await conn.execute<ResultSetHeader>(
      `UPDATE survey_questions
       SET category_id = ?, question_text = ?, helper_text = ?, question_type = ?,
           scale_min = ?, scale_max = ?, scale_min_label = ?, scale_max_label = ?,
           is_required = ?, sort_order = ?, is_active = ?,
           parent_question_id = ?, trigger_answer_value = ?
       WHERE id = ?`,
      [
        input.categoryId,
        input.questionText,
        input.helperText,
        input.questionType,
        input.scaleMin,
        input.scaleMax,
        input.scaleMinLabel,
        input.scaleMaxLabel,
        input.isRequired ? 1 : 0,
        input.sortOrder,
        input.isActive ? 1 : 0,
        parentId,
        triggerVal,
        id,
      ]
    );

    if (upd.affectedRows === 0) {
      await conn.rollback();
      return null;
    }

    await conn.execute(
      "DELETE FROM survey_question_options WHERE question_id = ?",
      [id]
    );
    for (let idx = 0; idx < input.options.length; idx++) {
      const opt = input.options[idx];
      await conn.execute(
        `INSERT INTO survey_question_options (question_id, option_label, option_value, sort_order)
         VALUES (?, ?, ?, ?)`,
        [id, opt.label, opt.value ?? opt.label, idx + 1]
      );
    }

    await conn.execute(
      "DELETE FROM survey_question_roles WHERE question_id = ?",
      [id]
    );
    for (const roleCode of uniqueRoles) {
      await conn.execute(
        `INSERT INTO survey_question_roles (question_id, role_code)
         VALUES (?, ?)`,
        [id, roleCode]
      );
    }

    await conn.commit();
    return findSurveyQuestionById(id);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function deleteSurveyQuestion(id: number): Promise<boolean> {
  const [res] = await dbPool.execute<ResultSetHeader>(
    "DELETE FROM survey_questions WHERE id = ?",
    [id]
  );
  return res.affectedRows > 0;
}

// --- RESPONSES & ANALYTICS ---

export async function getSurveyResponsesReport(filters?: {
  surveyId?: number;
  categoryId?: number;
  dosenId?: number;
  roleCode?: string;
  search?: string;
}): Promise<SurveyAnalyticsReportDto> {
  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (filters?.surveyId) {
    conditions.push("r.survey_id = ?");
    params.push(filters.surveyId);
  }
  if (filters?.roleCode && filters.roleCode.trim().length > 0) {
    conditions.push("r.respondent_role = ?");
    params.push(filters.roleCode.trim().toLowerCase());
  }
  if (filters?.search && filters.search.trim().length > 0) {
    const kw = `%${filters.search.trim()}%`;
    conditions.push(
      "(r.respondent_username LIKE ? OR r.respondent_name LIKE ? OR sf.title LIKE ?)"
    );
    params.push(kw, kw, kw);
  }

  const whereSql =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const [recordRows] = await dbPool.execute<ResponseRecordRow[]>(
    `SELECT
       r.id,
       r.survey_id,
       sf.title AS survey_title,
       r.respondent_username,
       r.respondent_name,
       r.respondent_role,
       r.submitted_at,
       COUNT(a.id) AS answer_count
     FROM survey_responses r
     INNER JOIN survey_forms sf ON sf.id = r.survey_id
     LEFT JOIN survey_response_answers a ON a.response_id = r.id
     ${whereSql}
     GROUP BY r.id
     ORDER BY r.submitted_at DESC, r.id DESC
     LIMIT 300`,
    params
  );

  const records: SurveyResponseRecordDto[] = recordRows.map((row) => ({
    id: row.id,
    surveyId: row.survey_id,
    surveyTitle: row.survey_title,
    respondentUsername: row.respondent_username,
    respondentName: row.respondent_name,
    respondentRole: row.respondent_role,
    submittedAt: toIso(row.submitted_at) ?? "",
    answerCount: Number(row.answer_count || 0),
  }));

  const surveys = await listSurveyForms();
  const questions = await listSurveyQuestions({
    surveyId: filters?.surveyId,
    categoryId: filters?.categoryId,
  });

  const bySurveyMap = new Map<
    number,
    { surveyId: number; label: string; count: number }
  >();
  const byRoleMap = new Map<string, number>();

  for (const rec of records) {
    const existing = bySurveyMap.get(rec.surveyId);
    if (existing) {
      existing.count += 1;
    } else {
      bySurveyMap.set(rec.surveyId, {
        surveyId: rec.surveyId,
        label: rec.surveyTitle,
        count: 1,
      });
    }
    byRoleMap.set(
      rec.respondentRole,
      (byRoleMap.get(rec.respondentRole) ?? 0) + 1
    );
  }

  let answerRows: AnswerJoinRow[] = [];
  if (records.length > 0) {
    const responseIds = records.map((r) => r.id);
    const placeholders = responseIds.map(() => "?").join(", ");
    const [rows] = await dbPool.execute<AnswerJoinRow[]>(
      `SELECT
         a.response_id,
         a.question_id,
         q.category_id,
         c.name AS category_name,
         q.question_text,
         q.question_type,
         a.target_skedul_id,
         a.target_dosen_id,
         a.target_dosen_name,
         a.target_matakuliah_id,
         a.target_matakuliah_name,
         a.target_kelas,
         a.answer_text,
         a.answer_numeric,
         a.answer_json
       FROM survey_response_answers a
       INNER JOIN survey_questions q ON q.id = a.question_id
       INNER JOIN survey_categories c ON c.id = q.category_id
       WHERE a.response_id IN (${placeholders})`,
      responseIds
    );
    answerRows = rows;
  }

  // Hitung ringkasan per Dosen dari seluruh jawaban EDOM pada survey ini (sebelum filter dosenId agar dropdown selalu lengkap)
  const dosenAggMap = new Map<
    number,
    {
      dosenId: number;
      dosenName: string;
      totalAnswers: number;
      numericSum: number;
      numericCount: number;
      courses: Set<string>;
    }
  >();

  for (const ans of answerRows) {
    if (!ans.target_dosen_id) continue;
    const dId = Number(ans.target_dosen_id);
    const entry = dosenAggMap.get(dId) ?? {
      dosenId: dId,
      dosenName: ans.target_dosen_name || `Dosen #${dId}`,
      totalAnswers: 0,
      numericSum: 0,
      numericCount: 0,
      courses: new Set<string>(),
    };
    entry.totalAnswers += 1;
    if (ans.target_matakuliah_name) {
      entry.courses.add(
        ans.target_kelas
          ? `${ans.target_matakuliah_name} (${ans.target_kelas})`
          : ans.target_matakuliah_name
      );
    }
    if (ans.answer_numeric !== null && ans.answer_numeric !== undefined) {
      const n = Number(ans.answer_numeric);
      if (Number.isFinite(n)) {
        entry.numericSum += n;
        entry.numericCount += 1;
      }
    }
    dosenAggMap.set(dId, entry);
  }

  const dosenSummary: DosenAnalyticsSummaryDto[] = Array.from(
    dosenAggMap.values()
  )
    .map((d) => ({
      dosenId: d.dosenId,
      dosenName: d.dosenName,
      totalAnswers: d.totalAnswers,
      averageScore:
        d.numericCount > 0
          ? Math.round((d.numericSum / d.numericCount) * 100) / 100
          : null,
      courses: Array.from(d.courses),
    }))
    .sort((a, b) => a.dosenName.localeCompare(b.dosenName));

  // Terapkan filter dosenId (jika dipilih) untuk distribusi pertanyaan & flat export
  const effectiveAnswerRows = filters?.dosenId
    ? answerRows.filter((a) => Number(a.target_dosen_id) === filters.dosenId)
    : answerRows;

  const answersByQuestion = new Map<number, AnswerJoinRow[]>();
  for (const ans of effectiveAnswerRows) {
    const list = answersByQuestion.get(ans.question_id) ?? [];
    list.push(ans);
    answersByQuestion.set(ans.question_id, list);
  }

  const recordMap = new Map(records.map((r) => [r.id, r]));
  const flatAnswers: FlatAnswerExportDto[] = effectiveAnswerRows.map((row) => {
    const rec = recordMap.get(row.response_id);
    const choices = parseChoicesJson(row.answer_json);
    const num =
      row.answer_numeric !== null && row.answer_numeric !== undefined
        ? Number(row.answer_numeric)
        : null;
    let display = "-";
    if (choices.length > 0) {
      display = choices.join(", ");
    } else if (num !== null && Number.isFinite(num)) {
      display = String(num);
    } else if (row.answer_text && row.answer_text.trim().length > 0) {
      display = row.answer_text.trim();
    }
    return {
      responseId: row.response_id,
      respondentUsername: rec?.respondentUsername ?? "",
      respondentName: rec?.respondentName ?? "",
      respondentRole: rec?.respondentRole ?? "",
      submittedAt: rec?.submittedAt ?? "",
      questionId: row.question_id,
      categoryName: row.category_name,
      questionText: row.question_text,
      targetSkedulId: Number(row.target_skedul_id || 0),
      targetDosenId: row.target_dosen_id ? Number(row.target_dosen_id) : null,
      targetDosenName: row.target_dosen_name ?? null,
      targetMataKuliahId: row.target_matakuliah_id
        ? Number(row.target_matakuliah_id)
        : null,
      targetMataKuliahName: row.target_matakuliah_name ?? null,
      targetKelas: row.target_kelas ?? null,
      answerNumeric: num !== null && Number.isFinite(num) ? num : null,
      answerDisplay: display,
    };
  });

  const selectedSurvey = filters?.surveyId
    ? surveys.find((s) => s.id === filters.surveyId) ?? null
    : null;

  const questionAnalytics: QuestionAnalyticsDto[] = questions.map((q) => {
    const qAnswers = answersByQuestion.get(q.id) ?? [];
    const distributionMap = new Map<string, number>();
    const sampleTexts: string[] = [];
    let numericSum = 0;
    let numericCount = 0;

    if (q.questionType === "likert") {
      for (let v = q.scaleMin; v <= q.scaleMax; v++) {
        distributionMap.set(`Skala ${v}`, 0);
      }
      for (const ans of qAnswers) {
        if (ans.answer_numeric !== null && ans.answer_numeric !== undefined) {
          const num = Number(ans.answer_numeric);
          if (Number.isFinite(num)) {
            numericSum += num;
            numericCount += 1;
            const label = `Skala ${Math.round(num)}`;
            distributionMap.set(label, (distributionMap.get(label) ?? 0) + 1);
          }
        }
      }
    } else if (
      q.questionType === "multiple_choice" ||
      q.questionType === "dropdown"
    ) {
      for (const opt of q.options) {
        distributionMap.set(opt.label, 0);
      }
      for (const ans of qAnswers) {
        const label = (ans.answer_text ?? "").trim();
        if (label) {
          distributionMap.set(label, (distributionMap.get(label) ?? 0) + 1);
        }
      }
    } else if (q.questionType === "checkbox") {
      for (const opt of q.options) {
        distributionMap.set(opt.label, 0);
      }
      for (const ans of qAnswers) {
        const choices = parseChoicesJson(ans.answer_json);
        for (const ch of choices) {
          distributionMap.set(ch, (distributionMap.get(ch) ?? 0) + 1);
        }
      }
    } else {
      for (const ans of qAnswers) {
        const text = (ans.answer_text ?? "").trim();
        if (text && sampleTexts.length < 15) {
          sampleTexts.push(text);
        }
      }
      distributionMap.set("Terjawab", sampleTexts.length);
    }

    return {
      questionId: q.id,
      surveyId: selectedSurvey?.id ?? 0,
      surveyTitle: selectedSurvey?.title ?? "Semua Survey",
      categoryId: q.categoryId,
      categoryName: q.categoryName,
      questionText: q.questionText,
      questionType: q.questionType,
      totalAnswers: qAnswers.length,
      averageScore:
        numericCount > 0
          ? Math.round((numericSum / numericCount) * 100) / 100
          : null,
      distribution: Array.from(distributionMap.entries()).map(
        ([label, count]) => ({ label, count })
      ),
      sampleTexts,
    };
  });

  return {
    summary: {
      totalResponses: records.length,
      publishedSurveys: surveys.filter((s) => s.isPublished).length,
      totalQuestions: questions.length,
      bySurvey: Array.from(bySurveyMap.values()),
      byRole: Array.from(byRoleMap.entries()).map(([label, count]) => ({
        label,
        count,
      })),
    },
    dosenSummary,
    questionAnalytics,
    records,
    flatAnswers,
  };
}

export async function findSurveyResponseDetailById(
  responseId: number
): Promise<SurveyResponseDetailDto | null> {
  const [recordRows] = await dbPool.execute<ResponseRecordRow[]>(
    `SELECT
       r.id,
       r.survey_id,
       sf.title AS survey_title,
       r.respondent_username,
       r.respondent_name,
       r.respondent_role,
       r.submitted_at,
       COUNT(a.id) AS answer_count
     FROM survey_responses r
     INNER JOIN survey_forms sf ON sf.id = r.survey_id
     LEFT JOIN survey_response_answers a ON a.response_id = r.id
     WHERE r.id = ?
     GROUP BY r.id
     LIMIT 1`,
    [responseId]
  );

  const rec = recordRows[0];
  if (!rec) return null;

  const [answerRows] = await dbPool.execute<AnswerJoinRow[]>(
    `SELECT
       a.response_id,
       a.question_id,
       q.category_id,
       c.name AS category_name,
       q.question_text,
       q.question_type,
       a.target_skedul_id,
       a.target_dosen_id,
       a.target_dosen_name,
       a.target_matakuliah_id,
       a.target_matakuliah_name,
       a.target_kelas,
       a.answer_text,
       a.answer_numeric,
       a.answer_json
     FROM survey_response_answers a
     INNER JOIN survey_responses r ON r.id = a.response_id
     INNER JOIN survey_questions q ON q.id = a.question_id
     INNER JOIN survey_categories c ON c.id = q.category_id
     LEFT JOIN survey_form_sections sfs
       ON sfs.survey_id = r.survey_id AND sfs.category_id = q.category_id
     WHERE a.response_id = ?
     ORDER BY COALESCE(sfs.sort_order, c.sort_order) ASC, a.target_skedul_id ASC, q.sort_order ASC, q.id ASC`,
    [responseId]
  );

  const answers: SurveyResponseDetailAnswerDto[] = answerRows.map((row) => {
    const choices = parseChoicesJson(row.answer_json);
    const num =
      row.answer_numeric !== null && row.answer_numeric !== undefined
        ? Number(row.answer_numeric)
        : null;
    let display = "-";
    if (choices.length > 0) {
      display = choices.join(", ");
    } else if (num !== null && Number.isFinite(num)) {
      display = `Skala ${num}`;
    } else if (row.answer_text && row.answer_text.trim().length > 0) {
      display = row.answer_text.trim();
    }

    return {
      questionId: row.question_id,
      categoryId: row.category_id,
      categoryName: row.category_name,
      questionText: row.question_text,
      questionType: row.question_type,
      targetSkedulId: Number(row.target_skedul_id || 0),
      targetDosenId: row.target_dosen_id ? Number(row.target_dosen_id) : null,
      targetDosenName: row.target_dosen_name ?? null,
      targetMataKuliahId: row.target_matakuliah_id
        ? Number(row.target_matakuliah_id)
        : null,
      targetMataKuliahName: row.target_matakuliah_name ?? null,
      targetKelas: row.target_kelas ?? null,
      answerText: row.answer_text,
      answerNumeric: num,
      answerChoices: choices,
      answerDisplay: display,
    };
  });

  return {
    id: rec.id,
    surveyId: rec.survey_id,
    surveyTitle: rec.survey_title,
    respondentUsername: rec.respondent_username,
    respondentName: rec.respondent_name,
    respondentRole: rec.respondent_role,
    submittedAt: toIso(rec.submitted_at) ?? "",
    answerCount: Number(rec.answer_count || 0),
    answers,
  };
}
