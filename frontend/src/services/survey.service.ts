import { apiClient } from "@/lib/axios";
import type {
  SurveyCategoryFormValues,
  SurveyFormValues,
  SurveyQuestionFormValues,
  SurveyQuestionType,
  SurveySemester,
} from "@/schemas/survey.schema";

export interface CampusSurveyRole {
  id: number;
  code: string;
  label: string;
  description: string | null;
}

export interface CampusSurveyRolesResponse {
  roles: CampusSurveyRole[];
  source: "campus_api" | "fallback";
}

export interface CampusSkemaKrsOption {
  id: number;
  idTahunAjaran: number;
  tahunAjaranLabel: string;
  semester: string;
  aktif: boolean;
  label: string;
}

export interface CampusSkemaKrsResponse {
  items: CampusSkemaKrsOption[];
  source: "campus_api" | "fallback";
}

export interface SurveyFormSectionRef {
  categoryId: number;
  name: string;
  sortOrder: number;
  questionCount: number;
  isKrsLoop: boolean;
}

export interface SurveyForm {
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
  sections: SurveyFormSectionRef[];
  createdAt: string;
}

export interface SurveyCategory {
  id: number;
  name: string;
  description: string | null;
  sortOrder: number;
  isKrsLoop: boolean;
  questionCount: number;
  usageCount: number;
  createdAt: string;
}

export interface SurveyQuestionOption {
  id: number;
  label: string;
  value: string;
  sortOrder: number;
}

export interface SurveyQuestion {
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
  options: SurveyQuestionOption[];
  createdAt: string;
}

export interface SurveyResponseRecord {
  id: number;
  surveyId: number;
  surveyTitle: string;
  respondentUsername: string;
  respondentName: string;
  respondentRole: string;
  submittedAt: string;
  answerCount: number;
}

export interface SurveyResponseDetailAnswer {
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

export interface SurveyResponseDetail extends SurveyResponseRecord {
  answers: SurveyResponseDetailAnswer[];
}

export interface QuestionChartPoint {
  label: string;
  count: number;
}

export interface QuestionAnalytics {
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

export interface DosenAnalyticsSummary {
  dosenId: number;
  dosenName: string;
  totalAnswers: number;
  averageScore: number | null;
  courses: string[];
}

export interface FlatAnswerExport {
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

export interface SurveyAnalyticsReport {
  summary: {
    totalResponses: number;
    publishedSurveys: number;
    totalQuestions: number;
    bySurvey: Array<{ surveyId: number; label: string; count: number }>;
    byRole: Array<{ label: string; count: number }>;
  };
  dosenSummary: DosenAnalyticsSummary[];
  questionAnalytics: QuestionAnalytics[];
  records: SurveyResponseRecord[];
  flatAnswers: FlatAnswerExport[];
}

export interface RespondentSurveyQuestion {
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
  options: Array<{ id: number; label: string; value: string }>;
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

export interface RespondentSurveySection {
  sectionKey: string;
  categoryId: number;
  name: string;
  description: string | null;
  sortOrder: number;
  isKrsLoop: boolean;
  krsContext: RespondentSurveySectionKrsContext | null;
  questions: RespondentSurveyQuestion[];
}

export interface RespondentSubmittedAnswer {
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

export interface RespondentSurveyForm {
  surveyId: number;
  title: string;
  description: string | null;
  periodLabel: string | null;
  semester: SurveySemester | null;
  sectionCount: number;
  questionCount: number;
  hasSubmitted: boolean;
  submittedAt: string | null;
  sections: RespondentSurveySection[];
  submittedAnswers: RespondentSubmittedAnswer[];
}

export interface MySurveysResponse {
  respondent: {
    username: string;
    fullName: string;
    roles: string[];
  };
  surveys: RespondentSurveyForm[];
}

export interface SubmitAnswerPayload {
  questionId: number;
  targetSkedulId?: number;
  answerText?: string | null;
  answerNumeric?: number | null;
  answerChoices?: string[] | null;
}

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

// --- ADMIN CAMPUS ROLES ---

export async function listCampusSurveyRolesRequest(
  refresh = false
): Promise<CampusSurveyRolesResponse> {
  const res = await apiClient.get<ApiEnvelope<CampusSurveyRolesResponse>>(
    "/survey/admin/roles",
    { params: refresh ? { refresh: "1" } : undefined }
  );
  return res.data.data;
}

export async function listCampusSkemaKrsRequest(
  refresh = false
): Promise<CampusSkemaKrsResponse> {
  const res = await apiClient.get<ApiEnvelope<CampusSkemaKrsResponse>>(
    "/survey/admin/skema-krs",
    { params: refresh ? { refresh: "1" } : undefined }
  );
  return res.data.data;
}

// --- ADMIN SURVEYS (INDUK) ---

export async function listSurveyFormsRequest(): Promise<SurveyForm[]> {
  const res = await apiClient.get<ApiEnvelope<SurveyForm[]>>(
    "/survey/admin/surveys"
  );
  return res.data.data;
}

export async function createSurveyFormRequest(
  payload: SurveyFormValues
): Promise<SurveyForm> {
  const res = await apiClient.post<ApiEnvelope<SurveyForm>>(
    "/survey/admin/surveys",
    payload
  );
  return res.data.data;
}

export async function updateSurveyFormRequest(
  id: number,
  payload: SurveyFormValues
): Promise<SurveyForm> {
  const res = await apiClient.put<ApiEnvelope<SurveyForm>>(
    `/survey/admin/surveys/${id}`,
    payload
  );
  return res.data.data;
}

export async function publishSurveyFormRequest(
  id: number,
  isPublished: boolean
): Promise<SurveyForm> {
  const res = await apiClient.patch<ApiEnvelope<SurveyForm>>(
    `/survey/admin/surveys/${id}/publish`,
    { isPublished }
  );
  return res.data.data;
}

export async function deleteSurveyFormRequest(id: number): Promise<void> {
  await apiClient.delete(`/survey/admin/surveys/${id}`);
}

// --- ADMIN SECTIONS / CATEGORIES ---

export async function listSurveyCategoriesRequest(
  surveyId?: number
): Promise<SurveyCategory[]> {
  const res = await apiClient.get<ApiEnvelope<SurveyCategory[]>>(
    "/survey/admin/categories",
    { params: surveyId ? { surveyId } : undefined }
  );
  return res.data.data;
}

export async function createSurveyCategoryRequest(
  payload: SurveyCategoryFormValues
): Promise<SurveyCategory> {
  const res = await apiClient.post<ApiEnvelope<SurveyCategory>>(
    "/survey/admin/categories",
    payload
  );
  return res.data.data;
}

export async function updateSurveyCategoryRequest(
  id: number,
  payload: SurveyCategoryFormValues
): Promise<SurveyCategory> {
  const res = await apiClient.put<ApiEnvelope<SurveyCategory>>(
    `/survey/admin/categories/${id}`,
    payload
  );
  return res.data.data;
}

export async function deleteSurveyCategoryRequest(id: number): Promise<void> {
  await apiClient.delete(`/survey/admin/categories/${id}`);
}

// --- ADMIN QUESTIONS ---

export async function listSurveyQuestionsRequest(params?: {
  surveyId?: number;
  categoryId?: number;
  roleCode?: string;
  questionType?: string;
  search?: string;
}): Promise<SurveyQuestion[]> {
  const res = await apiClient.get<ApiEnvelope<SurveyQuestion[]>>(
    "/survey/admin/questions",
    { params }
  );
  return res.data.data;
}

export async function createSurveyQuestionRequest(
  payload: SurveyQuestionFormValues
): Promise<SurveyQuestion> {
  const res = await apiClient.post<ApiEnvelope<SurveyQuestion>>(
    "/survey/admin/questions",
    payload
  );
  return res.data.data;
}

export async function updateSurveyQuestionRequest(
  id: number,
  payload: SurveyQuestionFormValues
): Promise<SurveyQuestion> {
  const res = await apiClient.put<ApiEnvelope<SurveyQuestion>>(
    `/survey/admin/questions/${id}`,
    payload
  );
  return res.data.data;
}

export async function deleteSurveyQuestionRequest(id: number): Promise<void> {
  await apiClient.delete(`/survey/admin/questions/${id}`);
}

// --- ADMIN RESPONSES & ANALYTICS ---

export async function getSurveyResponsesReportRequest(params?: {
  surveyId?: number;
  categoryId?: number;
  dosenId?: number;
  roleCode?: string;
  search?: string;
}): Promise<SurveyAnalyticsReport> {
  const res = await apiClient.get<ApiEnvelope<SurveyAnalyticsReport>>(
    "/survey/admin/responses",
    { params }
  );
  return res.data.data;
}

export async function getSurveyResponseDetailRequest(
  id: number
): Promise<SurveyResponseDetail> {
  const res = await apiClient.get<ApiEnvelope<SurveyResponseDetail>>(
    `/survey/admin/responses/${id}`
  );
  return res.data.data;
}

// --- RESPONDENT (ROLE A) ---

export async function getMySurveysRequest(): Promise<MySurveysResponse> {
  const res =
    await apiClient.get<ApiEnvelope<MySurveysResponse>>("/survey/my-surveys");
  return res.data.data;
}

export async function submitMySurveyRequest(
  surveyId: number,
  answers: SubmitAnswerPayload[]
): Promise<{ responseId: number }> {
  const res = await apiClient.post<ApiEnvelope<{ responseId: number }>>(
    `/survey/my-surveys/${surveyId}/submit`,
    { answers }
  );
  return res.data.data;
}
