import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { dbPool } from "@/lib/db";
import type {
  SubmitSurveyInput,
  SurveyQuestionType,
  SurveySemester,
} from "@/schemas/survey.schema";
import {
  getStudentKrsSchedulesForSkema,
  type StudentKrsScheduleItem,
} from "@/services/campus-academic.service";

export interface RespondentSurveyOptionDto {
  id: number;
  label: string;
  value: string;
}

export interface RespondentSurveyQuestionDto {
  id: number;
  questionText: string;
  helperText: string | null;
  questionType: SurveyQuestionType;
  scaleMin: number;
  scaleMax: number;
  scaleMinLabel: string;
  scaleMaxLabel: string;
  isRequired: boolean;
  sortOrder: number;
  parentQuestionId: number | null;
  triggerAnswerValue: string | null;
  options: RespondentSurveyOptionDto[];
}

export interface RespondentSurveySectionKrsContext {
  skedulId: number;
  mataKuliahId: number;
  kodeMataKuliah: string;
  namaMataKuliah: string;
  dosenId: number;
  namaDosen: string;
  kelas: string;
  hari: string | null;
  orderIndex: number;
  totalCourses: number;
}

export interface RespondentSurveySectionDto {
  sectionKey: string;
  categoryId: number;
  name: string;
  description: string | null;
  sortOrder: number;
  isKrsLoop: boolean;
  krsContext: RespondentSurveySectionKrsContext | null;
  questions: RespondentSurveyQuestionDto[];
}

export interface RespondentSubmittedAnswerDto {
  questionId: number;
  categoryId: number;
  categoryName: string;
  questionText: string;
  questionType: SurveyQuestionType;
  targetSkedulId: number;
  targetDosenId: number | null;
  targetDosenName: string | null;
  targetMataKuliahName: string | null;
  targetKelas: string | null;
  answerDisplay: string;
}

export interface RespondentSurveyFormDto {
  surveyId: number;
  title: string;
  description: string | null;
  periodLabel: string | null;
  semester: SurveySemester | null;
  sectionCount: number;
  questionCount: number;
  hasSubmitted: boolean;
  submittedAt: string | null;
  sections: RespondentSurveySectionDto[];
  submittedAnswers: RespondentSubmittedAnswerDto[];
}

interface PublishedSurveyRow extends RowDataPacket {
  id: number;
  title: string;
  description: string | null;
  period_label: string | null;
  semester: string | null;
  campus_skema_krs_id: number | null;
}

interface TargetedQuestionRow extends RowDataPacket {
  id: number;
  survey_id: number;
  category_id: number;
  category_name: string;
  category_description: string | null;
  category_sort_order: number;
  category_is_krs_loop: number;
  question_text: string;
  helper_text: string | null;
  question_type: SurveyQuestionType;
  scale_min: number;
  scale_max: number;
  scale_min_label: string | null;
  scale_max_label: string | null;
  is_required: number;
  sort_order: number;
  parent_question_id: number | null;
  trigger_answer_value: string | null;
}

interface OptionRow extends RowDataPacket {
  id: number;
  question_id: number;
  option_label: string;
  option_value: string;
}

interface MyResponseRow extends RowDataPacket {
  id: number;
  survey_id: number;
  submitted_at: Date | string;
}

interface MyAnswerRow extends RowDataPacket {
  response_id: number;
  question_id: number;
  category_id: number;
  category_name: string;
  question_text: string;
  question_type: SurveyQuestionType;
  target_skedul_id: number;
  target_dosen_id: number | null;
  target_dosen_name: string | null;
  target_matakuliah_name: string | null;
  target_kelas: string | null;
  answer_text: string | null;
  answer_numeric: string | number | null;
  answer_json: string | null;
}

export class SurveySubmissionError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "SurveySubmissionError";
    this.statusCode = statusCode;
  }
}

function formatAnswerDisplay(row: MyAnswerRow): string {
  if (row.answer_json) {
    try {
      const parsed: unknown = JSON.parse(row.answer_json);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.join(", ");
      }
    } catch {
      // fallthrough
    }
  }
  if (row.answer_numeric !== null && row.answer_numeric !== undefined) {
    const n = Number(row.answer_numeric);
    if (Number.isFinite(n)) return `Skala ${n}`;
  }
  if (row.answer_text && row.answer_text.trim().length > 0) {
    return row.answer_text.trim();
  }
  return "-";
}

export async function listPublishedSurveysForRespondent(
  username: string,
  respondentRoles: string[],
  campusToken = ""
): Promise<RespondentSurveyFormDto[]> {
  if (respondentRoles.length === 0) return [];
  const rolePlaceholders = respondentRoles.map(() => "?").join(", ");

  const [questionRows] = await dbPool.execute<TargetedQuestionRow[]>(
    `SELECT DISTINCT
       q.id,
       sf.id AS survey_id,
       c.id AS category_id,
       c.name AS category_name,
       c.description AS category_description,
       sfs.sort_order AS category_sort_order,
       c.is_krs_loop AS category_is_krs_loop,
       q.question_text,
       q.helper_text,
       q.question_type,
       q.scale_min,
       q.scale_max,
       q.scale_min_label,
       q.scale_max_label,
       q.is_required,
       q.sort_order,
       q.parent_question_id,
       q.trigger_answer_value
     FROM survey_questions q
     INNER JOIN survey_categories c ON c.id = q.category_id
     INNER JOIN survey_form_sections sfs ON sfs.category_id = c.id
     INNER JOIN survey_forms sf ON sf.id = sfs.survey_id
     INNER JOIN survey_form_roles sfr ON sfr.survey_id = sf.id
     INNER JOIN survey_question_roles qr ON qr.question_id = q.id
     WHERE sf.is_published = 1
       AND q.is_active = 1
       AND sfr.role_code IN (${rolePlaceholders})
       AND qr.role_code IN (${rolePlaceholders})
     ORDER BY sf.id DESC, sfs.sort_order ASC, c.id ASC, q.sort_order ASC, q.id ASC`,
    [...respondentRoles, ...respondentRoles]
  );

  if (questionRows.length === 0) {
    return [];
  }

  const surveyIds = Array.from(new Set(questionRows.map((q) => q.survey_id)));
  const surveyPlaceholders = surveyIds.map(() => "?").join(", ");

  const [surveyRows] = await dbPool.execute<PublishedSurveyRow[]>(
    `SELECT id, title, description, period_label, semester, campus_skema_krs_id
     FROM survey_forms
     WHERE id IN (${surveyPlaceholders}) AND is_published = 1
     ORDER BY id DESC`,
    surveyIds
  );

  const questionIds = Array.from(new Set(questionRows.map((q) => q.id)));
  const qPlaceholders = questionIds.map(() => "?").join(", ");
  const [optionRows] = await dbPool.execute<OptionRow[]>(
    `SELECT id, question_id, option_label, option_value
     FROM survey_question_options
     WHERE question_id IN (${qPlaceholders})
     ORDER BY sort_order ASC, id ASC`,
    questionIds
  );

  const optionsByQuestion = new Map<number, RespondentSurveyOptionDto[]>();
  for (const opt of optionRows) {
    const list = optionsByQuestion.get(opt.question_id) ?? [];
    list.push({ id: opt.id, label: opt.option_label, value: opt.option_value });
    optionsByQuestion.set(opt.question_id, list);
  }

  const [myResponseRows] = await dbPool.execute<MyResponseRow[]>(
    `SELECT id, survey_id, submitted_at
     FROM survey_responses
     WHERE respondent_username = ? AND survey_id IN (${surveyPlaceholders})`,
    [username, ...surveyIds]
  );

  const responseBySurvey = new Map<number, MyResponseRow>();
  for (const r of myResponseRows) {
    responseBySurvey.set(r.survey_id, r);
  }

  const answersByResponse = new Map<number, RespondentSubmittedAnswerDto[]>();
  if (myResponseRows.length > 0) {
    const respIds = myResponseRows.map((r) => r.id);
    const respPlaceholders = respIds.map(() => "?").join(", ");
    const [myAnswerRows] = await dbPool.execute<MyAnswerRow[]>(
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
       WHERE a.response_id IN (${respPlaceholders})
       ORDER BY COALESCE(sfs.sort_order, c.sort_order) ASC, a.target_skedul_id ASC, q.sort_order ASC, q.id ASC`,
      respIds
    );
    for (const ans of myAnswerRows) {
      const list = answersByResponse.get(ans.response_id) ?? [];
      list.push({
        questionId: ans.question_id,
        categoryId: ans.category_id,
        categoryName: ans.category_name,
        questionText: ans.question_text,
        questionType: ans.question_type,
        targetSkedulId: Number(ans.target_skedul_id || 0),
        targetDosenId: ans.target_dosen_id ? Number(ans.target_dosen_id) : null,
        targetDosenName: ans.target_dosen_name ?? null,
        targetMataKuliahName: ans.target_matakuliah_name ?? null,
        targetKelas: ans.target_kelas ?? null,
        answerDisplay: formatAnswerDisplay(ans),
      });
      answersByResponse.set(ans.response_id, list);
    }
  }

  // Kelompokkan pertanyaan per (survey_id -> category_id)
  interface RawSectionBucket {
    categoryId: number;
    name: string;
    description: string | null;
    sortOrder: number;
    isKrsLoop: boolean;
    questions: RespondentSurveyQuestionDto[];
  }

  const bucketsBySurvey = new Map<number, Map<number, RawSectionBucket>>();
  for (const q of questionRows) {
    let secMap = bucketsBySurvey.get(q.survey_id);
    if (!secMap) {
      secMap = new Map();
      bucketsBySurvey.set(q.survey_id, secMap);
    }

    let sec = secMap.get(q.category_id);
    if (!sec) {
      sec = {
        categoryId: q.category_id,
        name: q.category_name,
        description: q.category_description,
        sortOrder: Number(q.category_sort_order || 0),
        isKrsLoop: q.category_is_krs_loop === 1,
        questions: [],
      };
      secMap.set(q.category_id, sec);
    }

    sec.questions.push({
      id: q.id,
      questionText: q.question_text,
      helperText: q.helper_text,
      questionType: q.question_type,
      scaleMin: Number(q.scale_min || 1),
      scaleMax: Number(q.scale_max || 5),
      scaleMinLabel: q.scale_min_label || "Sangat Tidak Puas",
      scaleMaxLabel: q.scale_max_label || "Sangat Puas",
      isRequired: q.is_required === 1,
      sortOrder: Number(q.sort_order || 0),
      parentQuestionId: q.parent_question_id ?? null,
      triggerAnswerValue: q.trigger_answer_value ?? null,
      options: optionsByQuestion.get(q.id) ?? [],
    });
  }

  // Pre-fetch KRS mahasiswa per unique campus_skema_krs_id yang dipakai survey
  const isStudent = respondentRoles.some((r) => r.toLowerCase() === "mahasiswa");
  const krsCacheBySkema = new Map<number, StudentKrsScheduleItem[]>();
  if (isStudent) {
    const neededSkemaIds = Array.from(
      new Set(
        surveyRows
          .filter((sf) => {
            if (!sf.campus_skema_krs_id) return false;
            const secs = Array.from(bucketsBySurvey.get(sf.id)?.values() ?? []);
            return secs.some((s) => s.isKrsLoop);
          })
          .map((sf) => Number(sf.campus_skema_krs_id))
      )
    );

    await Promise.all(
      neededSkemaIds.map(async (skemaId) => {
        const items = await getStudentKrsSchedulesForSkema(
          username,
          skemaId,
          campusToken
        );
        krsCacheBySkema.set(skemaId, items);
      })
    );
  }

  const results: RespondentSurveyFormDto[] = [];

  for (const sf of surveyRows) {
    const rawSections = Array.from(bucketsBySurvey.get(sf.id)?.values() ?? []);
    const expandedSections: RespondentSurveySectionDto[] = [];

    for (const sec of rawSections) {
      if (sec.isKrsLoop) {
        if (!isStudent || !sf.campus_skema_krs_id) {
          continue;
        }
        const schedules = krsCacheBySkema.get(sf.campus_skema_krs_id) ?? [];
        for (let idx = 0; idx < schedules.length; idx++) {
          const item = schedules[idx];
          expandedSections.push({
            sectionKey: `cat-${sec.categoryId}-skedul-${item.skedulId}`,
            categoryId: sec.categoryId,
            name: sec.name,
            description: sec.description,
            sortOrder: sec.sortOrder,
            isKrsLoop: true,
            krsContext: {
              skedulId: item.skedulId,
              mataKuliahId: item.mataKuliahId,
              kodeMataKuliah: item.kodeMataKuliah,
              namaMataKuliah: item.namaMataKuliah,
              dosenId: item.dosenId,
              namaDosen: item.namaDosen,
              kelas: item.kelas,
              hari: item.hari,
              orderIndex: idx + 1,
              totalCourses: schedules.length,
            },
            questions: sec.questions,
          });
        }
      } else {
        expandedSections.push({
          sectionKey: `cat-${sec.categoryId}`,
          categoryId: sec.categoryId,
          name: sec.name,
          description: sec.description,
          sortOrder: sec.sortOrder,
          isKrsLoop: false,
          krsContext: null,
          questions: sec.questions,
        });
      }
    }

    if (expandedSections.length === 0) {
      continue;
    }

    const totalQuestions = expandedSections.reduce(
      (sum, s) => sum + s.questions.length,
      0
    );
    const existingResp = responseBySurvey.get(sf.id);

    results.push({
      surveyId: sf.id,
      title: sf.title,
      description: sf.description,
      periodLabel: sf.period_label,
      semester:
        sf.semester === "Ganjil" || sf.semester === "Genap" ? sf.semester : null,
      sectionCount: expandedSections.length,
      questionCount: totalQuestions,
      hasSubmitted: Boolean(existingResp),
      submittedAt: existingResp
        ? existingResp.submitted_at instanceof Date
          ? existingResp.submitted_at.toISOString()
          : String(existingResp.submitted_at)
        : null,
      sections: expandedSections,
      submittedAnswers: existingResp
        ? answersByResponse.get(existingResp.id) ?? []
        : [],
    });
  }

  return results;
}

export async function submitRespondentSurvey(params: {
  surveyId: number;
  username: string;
  fullName: string;
  primaryRespondentRole: string;
  respondentRoles: string[];
  campusToken?: string;
  input: SubmitSurveyInput;
}): Promise<{ responseId: number }> {
  const {
    surveyId,
    username,
    fullName,
    primaryRespondentRole,
    respondentRoles,
    campusToken = "",
    input,
  } = params;

  const rolePlaceholders = respondentRoles.map(() => "?").join(", ");
  const conn = await dbPool.getConnection();
  try {
    await conn.beginTransaction();

    // 1. Pastikan survey ada & sudah dipublikasikan
    const [sfRows] = await conn.execute<RowDataPacket[]>(
      "SELECT id, is_published, campus_skema_krs_id FROM survey_forms WHERE id = ? LIMIT 1",
      [surveyId]
    );
    if (!sfRows[0] || sfRows[0].is_published !== 1) {
      throw new SurveySubmissionError(
        "Survey ini tidak tersedia atau belum dipublikasikan.",
        404
      );
    }
    const campusSkemaKrsId: number | null = sfRows[0].campus_skema_krs_id
      ? Number(sfRows[0].campus_skema_krs_id)
      : null;

    // 1b. Pastikan survey memang ditujukan untuk role responden ini
    const [allowedFormRoleRows] = await conn.execute<RowDataPacket[]>(
      `SELECT 1 AS allowed
       FROM survey_form_roles
       WHERE survey_id = ? AND role_code IN (${rolePlaceholders})
       LIMIT 1`,
      [surveyId, ...respondentRoles]
    );
    if (allowedFormRoleRows.length === 0) {
      throw new SurveySubmissionError(
        "Survey ini tidak ditujukan untuk role akun Anda.",
        403
      );
    }

    // 2. Pastikan belum pernah menjawab survey ini
    const [existingRows] = await conn.execute<RowDataPacket[]>(
      "SELECT id FROM survey_responses WHERE survey_id = ? AND respondent_username = ? LIMIT 1",
      [surveyId, username]
    );
    if (existingRows.length > 0) {
      throw new SurveySubmissionError(
        "Anda sudah mengisi survey ini dan tidak dapat mengisi ulang.",
        409
      );
    }

    // 3. Ambil seluruh pertanyaan aktif lintas semua Section pada Survey ini untuk role user
    const [validQuestions] = await conn.execute<TargetedQuestionRow[]>(
      `SELECT DISTINCT
         q.id,
         q.category_id,
         c.is_krs_loop AS category_is_krs_loop,
         q.question_text,
         q.question_type,
         q.scale_min,
         q.scale_max,
         q.is_required,
         q.parent_question_id,
         q.trigger_answer_value
       FROM survey_questions q
       INNER JOIN survey_categories c ON c.id = q.category_id
       INNER JOIN survey_form_sections sfs ON sfs.category_id = c.id
       INNER JOIN survey_question_roles qr ON qr.question_id = q.id
       WHERE sfs.survey_id = ?
         AND q.is_active = 1
         AND qr.role_code IN (${rolePlaceholders})`,
      [surveyId, ...respondentRoles]
    );

    if (validQuestions.length === 0) {
      throw new SurveySubmissionError(
        "Tidak ada pertanyaan aktif pada survey ini untuk role Anda.",
        400
      );
    }

    const hasKrsQuestions = validQuestions.some(
      (q) => q.category_is_krs_loop === 1
    );
    const isStudent = respondentRoles.some(
      (r) => r.toLowerCase() === "mahasiswa"
    );

    // Ambil daftar KRS sah milik mahasiswa dari server (anti-spoofing skedul/dosen!)
    const studentSchedules: StudentKrsScheduleItem[] =
      hasKrsQuestions && isStudent && campusSkemaKrsId
        ? await getStudentKrsSchedulesForSkema(
            username,
            campusSkemaKrsId,
            campusToken
          )
        : [];

    // Peta jawaban dikunci oleh `${questionId}:${targetSkedulId}`
    const answerMap = new Map(
      input.answers.map((a) => [
        `${a.questionId}:${a.targetSkedulId ?? 0}`,
        a,
      ])
    );
    const questionById = new Map(validQuestions.map((q) => [q.id, q]));

    const isConditionSatisfied = (
      q: TargetedQuestionRow,
      skedulId: number,
      visiting: Set<number> = new Set()
    ): boolean => {
      if (!q.parent_question_id) return true;
      if (visiting.has(q.id)) return false;
      visiting.add(q.id);

      const parent = questionById.get(q.parent_question_id);
      if (!parent) return false;
      const parentSkedulId = parent.category_is_krs_loop === 1 ? skedulId : 0;
      if (!isConditionSatisfied(parent, parentSkedulId, visiting)) return false;

      const expected = (q.trigger_answer_value ?? "").trim().toLowerCase();
      if (!expected) return false;

      const parentAns = answerMap.get(`${parent.id}:${parentSkedulId}`);
      if (!parentAns) return false;

      if (parent.question_type === "likert") {
        if (
          parentAns.answerNumeric === null ||
          parentAns.answerNumeric === undefined
        ) {
          return false;
        }
        return String(Math.round(Number(parentAns.answerNumeric))) === expected;
      }

      if (parent.question_type === "checkbox") {
        const choices = parentAns.answerChoices ?? [];
        return choices.some((c) => c.trim().toLowerCase() === expected);
      }

      return (parentAns.answerText ?? "").trim().toLowerCase() === expected;
    };

    const normalizedToInsert: Array<{
      questionId: number;
      targetSkedulId: number;
      targetDosenId: number | null;
      targetDosenName: string | null;
      targetMataKuliahId: number | null;
      targetMataKuliahName: string | null;
      targetKelas: string | null;
      answerText: string | null;
      answerNumeric: number | null;
      answerJson: string | null;
    }> = [];

    const validateAndCollect = (
      q: TargetedQuestionRow,
      schedule: StudentKrsScheduleItem | null
    ) => {
      const skedulId = schedule?.skedulId ?? 0;
      if (!isConditionSatisfied(q, skedulId)) {
        return;
      }

      const provided = answerMap.get(`${q.id}:${skedulId}`);
      let answerText: string | null = null;
      let answerNumeric: number | null = null;
      let answerJson: string | null = null;
      let hasValue = false;

      if (q.question_type === "likert") {
        if (
          provided?.answerNumeric !== null &&
          provided?.answerNumeric !== undefined
        ) {
          const val = Math.round(Number(provided.answerNumeric));
          if (val < q.scale_min || val > q.scale_max) {
            throw new SurveySubmissionError(
              `Nilai skala untuk "${q.question_text}" harus antara ${q.scale_min} sampai ${q.scale_max}.`,
              400
            );
          }
          answerNumeric = val;
          answerText = String(val);
          hasValue = true;
        }
      } else if (q.question_type === "checkbox") {
        const choices = (provided?.answerChoices ?? []).filter(
          (c) => c.trim().length > 0
        );
        if (choices.length > 0) {
          answerJson = JSON.stringify(choices);
          answerText = choices.join(", ");
          hasValue = true;
        }
      } else {
        const txt = (provided?.answerText ?? "").trim();
        if (txt.length > 0) {
          answerText = txt;
          hasValue = true;
        }
      }

      if (q.is_required === 1 && !hasValue) {
        const ctxLabel = schedule
          ? ` (${schedule.namaMataKuliah} — ${schedule.namaDosen})`
          : "";
        throw new SurveySubmissionError(
          `Pertanyaan wajib belum diisi: "${q.question_text}"${ctxLabel}.`,
          400
        );
      }

      if (hasValue) {
        normalizedToInsert.push({
          questionId: q.id,
          targetSkedulId: skedulId,
          targetDosenId: schedule?.dosenId ?? null,
          targetDosenName: schedule?.namaDosen ?? null,
          targetMataKuliahId: schedule?.mataKuliahId ?? null,
          targetMataKuliahName: schedule?.namaMataKuliah ?? null,
          targetKelas: schedule?.kelas ?? null,
          answerText,
          answerNumeric,
          answerJson,
        });
      }
    };

    for (const q of validQuestions) {
      if (q.category_is_krs_loop === 1) {
        for (const sched of studentSchedules) {
          validateAndCollect(q, sched);
        }
      } else {
        validateAndCollect(q, null);
      }
    }

    if (normalizedToInsert.length === 0) {
      throw new SurveySubmissionError(
        "Minimal 1 jawaban valid harus diisi sebelum mengirim survey.",
        400
      );
    }

    // 4. Simpan 1 record survey_responses + seluruh detail jawaban (termasuk per dosen KRS)
    const [respIns] = await conn.execute<ResultSetHeader>(
      `INSERT INTO survey_responses
       (survey_id, respondent_username, respondent_name, respondent_role)
       VALUES (?, ?, ?, ?)`,
      [surveyId, username, fullName, primaryRespondentRole]
    );
    const responseId = respIns.insertId;

    for (const item of normalizedToInsert) {
      await conn.execute(
        `INSERT INTO survey_response_answers
         (response_id, question_id, target_skedul_id, target_dosen_id, target_dosen_name, target_matakuliah_id, target_matakuliah_name, target_kelas, answer_text, answer_numeric, answer_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          responseId,
          item.questionId,
          item.targetSkedulId,
          item.targetDosenId,
          item.targetDosenName,
          item.targetMataKuliahId,
          item.targetMataKuliahName,
          item.targetKelas,
          item.answerText,
          item.answerNumeric,
          item.answerJson,
        ]
      );
    }

    await conn.commit();
    return { responseId };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
