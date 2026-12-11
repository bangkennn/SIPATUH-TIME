"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  GraduationCap,
  Inbox,
  Layers,
  Loader2,
  Lock,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/utils";
import {
  getMySurveysRequest,
  submitMySurveyRequest,
  type RespondentSurveyForm,
  type RespondentSurveyQuestion,
  type RespondentSurveySection,
  type SubmitAnswerPayload,
} from "@/services/survey.service";

type LocalAnswerState = Record<
  string,
  { text?: string; numeric?: number; choices?: string[] }
>;

function makeAnswerKey(questionId: number, skedulId: number): string {
  return `${questionId}:${skedulId}`;
}

function isQuestionVisible(
  q: RespondentSurveyQuestion,
  skedulId: number,
  answersState: LocalAnswerState,
  questionMap: Map<
    number,
    { question: RespondentSurveyQuestion; isKrsLoop: boolean }
  >,
  visiting: Set<number> = new Set()
): boolean {
  if (!q.parentQuestionId) return true;
  if (visiting.has(q.id)) return false;
  visiting.add(q.id);

  const parentEntry = questionMap.get(q.parentQuestionId);
  if (!parentEntry) return false;
  const parentSkedulId = parentEntry.isKrsLoop ? skedulId : 0;

  if (
    !isQuestionVisible(
      parentEntry.question,
      parentSkedulId,
      answersState,
      questionMap,
      visiting
    )
  ) {
    return false;
  }

  const expected = (q.triggerAnswerValue ?? "").trim().toLowerCase();
  if (!expected) return false;

  const parentVal = answersState[makeAnswerKey(parentEntry.question.id, parentSkedulId)];
  if (!parentVal) return false;

  if (parentEntry.question.questionType === "likert") {
    return (
      typeof parentVal.numeric === "number" &&
      String(Math.round(parentVal.numeric)) === expected
    );
  }
  if (parentEntry.question.questionType === "checkbox") {
    return Boolean(
      parentVal.choices?.some((c) => c.trim().toLowerCase() === expected)
    );
  }
  return Boolean(
    parentVal.text && parentVal.text.trim().toLowerCase() === expected
  );
}

function formatRoleLabel(slug: string): string {
  return slug
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

export interface SurveyRespondentPortalProps {
  roleSlug?: string;
}

export function SurveyRespondentPortal({
  roleSlug,
}: SurveyRespondentPortalProps) {
  const queryClient = useQueryClient();

  const [activeSurveyId, setActiveSurveyId] = React.useState<number | null>(
    null
  );
  const [sectionIndex, setSectionIndex] = React.useState(0);
  const [answersState, setAnswersState] = React.useState<LocalAnswerState>({});

  const mySurveysQuery = useQuery({
    queryKey: ["survey", "my-surveys"],
    queryFn: getMySurveysRequest,
  });

  const submitMutation = useMutation({
    mutationFn: ({
      surveyId,
      answers,
    }: {
      surveyId: number;
      answers: SubmitAnswerPayload[];
    }) => submitMySurveyRequest(surveyId, answers),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["survey", "my-surveys"] });
      toast.success("Terima kasih! Seluruh jawaban survey Anda tersimpan.");
      setAnswersState({});
      setSectionIndex(0);
    },
    onError: (err) => {
      toast.error("Gagal Mengirim Jawaban", {
        description: getApiErrorMessage(err),
      });
    },
  });

  const respondent = mySurveysQuery.data?.respondent;
  const surveys = mySurveysQuery.data?.surveys ?? [];
  const selectedSurvey: RespondentSurveyForm | null =
    surveys.find((s) => s.surveyId === activeSurveyId) ?? null;

  const displayRoleLabel = roleSlug
    ? formatRoleLabel(roleSlug)
    : respondent?.roles?.[0]
      ? formatRoleLabel(respondent.roles[0])
      : "Responden";

  const currentSection: RespondentSurveySection | null =
    selectedSurvey?.sections[sectionIndex] ?? null;
  const currentSkedulId = currentSection?.krsContext?.skedulId ?? 0;

  const allQuestionsMap = new Map<
    number,
    { question: RespondentSurveyQuestion; isKrsLoop: boolean }
  >();
  if (selectedSurvey) {
    for (const sec of selectedSurvey.sections) {
      for (const q of sec.questions) {
        if (!allQuestionsMap.has(q.id)) {
          allQuestionsMap.set(q.id, {
            question: q,
            isKrsLoop: sec.isKrsLoop,
          });
        }
      }
    }
  }

  const visibleSectionQuestions = currentSection
    ? currentSection.questions.filter((q) =>
        isQuestionVisible(q, currentSkedulId, answersState, allQuestionsMap)
      )
    : [];

  const isLastSection = selectedSurvey
    ? sectionIndex >= selectedSurvey.sections.length - 1
    : true;

  const handleOpenSurvey = (survey: RespondentSurveyForm) => {
    setActiveSurveyId(survey.surveyId);
    setSectionIndex(0);
    setAnswersState({});
  };

  const validateSection = (section: RespondentSurveySection): boolean => {
    const skedulId = section.krsContext?.skedulId ?? 0;
    for (const q of section.questions) {
      if (!isQuestionVisible(q, skedulId, answersState, allQuestionsMap)) {
        continue;
      }
      const val = answersState[makeAnswerKey(q.id, skedulId)];
      const hasVal =
        q.questionType === "likert"
          ? typeof val?.numeric === "number"
          : q.questionType === "checkbox"
            ? Boolean(val?.choices && val.choices.length > 0)
            : Boolean(val?.text && val.text.trim().length > 0);

      if (q.isRequired && !hasVal) {
        toast.error("Pertanyaan wajib pada bagian ini belum diisi", {
          description: q.questionText,
        });
        return false;
      }
    }
    return true;
  };

  const handleNextSection = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!selectedSurvey || !currentSection) return;
    if (!validateSection(currentSection)) return;
    setSectionIndex((prev) =>
      Math.min(prev + 1, selectedSurvey.sections.length - 1)
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePrevSection = () => {
    setSectionIndex((prev) => Math.max(0, prev - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmitForm = () => {
    if (!selectedSurvey || selectedSurvey.hasSubmitted) return;

    for (let i = 0; i < selectedSurvey.sections.length; i++) {
      if (!validateSection(selectedSurvey.sections[i])) {
        setSectionIndex(i);
        return;
      }
    }

    const payloads: SubmitAnswerPayload[] = [];
    for (const sec of selectedSurvey.sections) {
      const skedulId = sec.krsContext?.skedulId ?? 0;
      for (const q of sec.questions) {
        if (!isQuestionVisible(q, skedulId, answersState, allQuestionsMap)) {
          continue;
        }
        const val = answersState[makeAnswerKey(q.id, skedulId)];
        const hasVal =
          q.questionType === "likert"
            ? typeof val?.numeric === "number"
            : q.questionType === "checkbox"
              ? Boolean(val?.choices && val.choices.length > 0)
              : Boolean(val?.text && val.text.trim().length > 0);

        if (hasVal) {
          payloads.push({
            questionId: q.id,
            targetSkedulId: skedulId,
            answerText: val?.text ?? null,
            answerNumeric: val?.numeric ?? null,
            answerChoices: val?.choices ?? null,
          });
        }
      }
    }

    submitMutation.mutate({
      surveyId: selectedSurvey.surveyId,
      answers: payloads,
    });
  };

  const toggleCheckboxOption = (
    questionId: number,
    skedulId: number,
    label: string
  ) => {
    const key = makeAnswerKey(questionId, skedulId);
    setAnswersState((prev) => {
      const current = prev[key]?.choices ?? [];
      const exists = current.includes(label);
      const next = exists
        ? current.filter((c) => c !== label)
        : [...current, label];
      return {
        ...prev,
        [key]: { ...prev[key], choices: next },
      };
    });
  };

  const groupedSubmittedAnswers: Array<
    [
      string,
      Array<{
        key: string;
        questionId: number;
        questionText: string;
        answerDisplay: string;
      }>,
    ]
  > = [];
  if (selectedSurvey) {
    const map = new Map<
      string,
      Array<{
        key: string;
        questionId: number;
        questionText: string;
        answerDisplay: string;
      }>
    >();
    for (const ans of selectedSurvey.submittedAnswers) {
      const groupTitle = ans.targetDosenName
        ? `${ans.categoryName} — ${ans.targetMataKuliahName ?? "Mata Kuliah"}${ans.targetKelas ? ` (${ans.targetKelas})` : ""} · ${ans.targetDosenName}`
        : ans.categoryName;
      const list = map.get(groupTitle) ?? [];
      list.push({
        key: `${ans.questionId}-${ans.targetSkedulId}`,
        questionId: ans.questionId,
        questionText: ans.questionText,
        answerDisplay: ans.answerDisplay,
      });
      map.set(groupTitle, list);
    }
    groupedSubmittedAnswers.push(...map.entries());
  }

  return (
    <div className="w-full space-y-5">
      {mySurveysQuery.isPending ? (
        <div className="rounded-xl border border-slate-200/80 bg-white p-12 text-center text-sm text-slate-400">
          Memuat daftar survey untuk role {displayRoleLabel}...
        </div>
      ) : mySurveysQuery.isError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-700">
          {getApiErrorMessage(mySurveysQuery.error)}
        </div>
      ) : selectedSurvey ? (
        <div className="mx-auto max-w-4xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-400"
            >
              <span>Survey</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setActiveSurveyId(null)}
                className="cursor-pointer text-slate-500 hover:text-[#0B3B82] hover:underline"
              >
                Daftar Survey
              </button>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="max-w-xs truncate font-semibold text-[#0B3B82]">
                {selectedSurvey.title}
              </span>
            </nav>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setActiveSurveyId(null)}
              className="h-8 px-3 text-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kembali ke Daftar Survey</span>
            </Button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
            <div className="h-2 w-full bg-[#0B3B82]" />
            <div className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">
                    {selectedSurvey.title}
                  </h1>
                  {selectedSurvey.description ? (
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                      {selectedSurvey.description}
                    </p>
                  ) : null}
                </div>
                {selectedSurvey.hasSubmitted ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sudah Dijawab (Terkunci)</span>
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {selectedSurvey.hasSubmitted ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs text-emerald-800">
                <p className="font-semibold">
                  Anda telah menyelesaikan survey ini dan tidak dapat mengisi
                  ulang.
                </p>
                {selectedSurvey.submittedAt ? (
                  <p className="mt-0.5 text-emerald-700/80">
                    Waktu pengiriman:{" "}
                    {new Date(selectedSurvey.submittedAt).toLocaleString(
                      "id-ID"
                    )}
                  </p>
                ) : null}
              </div>

              {groupedSubmittedAnswers.map(([sectionName, ansList], sIdx) => (
                <div
                  key={sectionName}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
                >
                  <h2 className="text-sm font-bold text-[#0B3B82]">
                    {sIdx + 1}. {sectionName}
                  </h2>
                  <div className="mt-4 space-y-3">
                    {ansList.map((ans, idx) => (
                      <div
                        key={ans.key}
                        className="rounded-xl border border-slate-100 bg-slate-50/50 p-4"
                      >
                        <p className="text-sm font-semibold text-slate-900">
                          {idx + 1}. {ans.questionText}
                        </p>
                        <p className="mt-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#0B3B82] ring-1 ring-slate-200/70">
                          Jawaban Anda: {ans.answerDisplay}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : currentSection ? (
            <form
              onSubmit={(e) => e.preventDefault()}
              className="space-y-4"
            >
              <div className="rounded-2xl border border-blue-100 bg-blue-50/40 px-6 py-4">
                <h2 className="text-lg font-bold text-slate-900">
                  {currentSection.name}
                </h2>
                {currentSection.description ? (
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                    {currentSection.description}
                  </p>
                ) : null}

                {/* Banner Konteks Mata Kuliah & Dosen khusus Section Berulang per KRS (EDOM) */}
                {currentSection.krsContext ? (
                  <div className="mt-3.5 grid grid-cols-1 gap-2.5 rounded-xl border border-blue-200/80 bg-white p-4 sm:grid-cols-2">
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#0B3B82]">
                        <BookOpen className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-slate-400 uppercase">
                          Mata Kuliah ({currentSection.krsContext.orderIndex}/
                          {currentSection.krsContext.totalCourses})
                        </p>
                        <p className="text-sm font-bold text-slate-900">
                          {currentSection.krsContext.namaMataKuliah}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {currentSection.krsContext.kodeMataKuliah} · Kelas{" "}
                          {currentSection.krsContext.kelas}
                          {currentSection.krsContext.hari
                            ? ` · ${currentSection.krsContext.hari}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                        <GraduationCap className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-slate-400 uppercase">
                          Dosen Pengampu
                        </p>
                        <p className="text-sm font-bold text-[#0B3B82]">
                          {currentSection.krsContext.namaDosen}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>

              {visibleSectionQuestions.map((q, idx) => {
                const aKey = makeAnswerKey(q.id, currentSkedulId);
                const current = answersState[aKey];
                return (
                  <div
                    key={`${currentSection.sectionKey}-${q.id}`}
                    className={cn(
                      "rounded-2xl border bg-white p-5 shadow-xs transition-all",
                      q.parentQuestionId
                        ? "border-l-4 border-slate-200/80 border-l-[#0B3B82]"
                        : "border-slate-200/80"
                    )}
                  >
                    <p className="text-sm font-semibold text-slate-900">
                      {idx + 1}. {q.questionText}
                      {q.isRequired ? (
                        <span className="ml-1 text-red-500">*</span>
                      ) : null}
                    </p>
                    {q.helperText ? (
                      <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-500">
                        {q.helperText}
                      </p>
                    ) : null}

                    <div className="mt-4">
                      {q.questionType === "likert" ? (
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {Array.from(
                              { length: q.scaleMax - q.scaleMin + 1 },
                              (_, i) => q.scaleMin + i
                            ).map((val) => {
                              const selected = current?.numeric === val;
                              return (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() =>
                                    setAnswersState((prev) => ({
                                      ...prev,
                                      [aKey]: { numeric: val },
                                    }))
                                  }
                                  className={cn(
                                    "flex h-10 w-12 cursor-pointer items-center justify-center rounded-lg border text-sm font-bold transition-all",
                                    selected
                                      ? "border-[#0B3B82] bg-[#0B3B82] text-white shadow-xs"
                                      : "border-slate-200 bg-white text-slate-700 hover:border-[#0B3B82]/50 hover:bg-blue-50/40"
                                  )}
                                >
                                  {val}
                                </button>
                              );
                            })}
                          </div>
                          <div className="flex justify-between text-[11px] text-slate-500">
                            <span>
                              {q.scaleMin} = {q.scaleMinLabel}
                            </span>
                            <span>
                              {q.scaleMax} = {q.scaleMaxLabel}
                            </span>
                          </div>
                        </div>
                      ) : q.questionType === "multiple_choice" ? (
                        <div className="space-y-2">
                          {q.options.map((opt) => (
                            <label
                              key={opt.id}
                              className={cn(
                                "flex cursor-pointer items-center gap-2.5 rounded-lg border p-3 text-xs transition-colors",
                                current?.text === opt.label
                                  ? "border-[#0B3B82] bg-blue-50/50 font-semibold text-[#0B3B82]"
                                  : "border-slate-200 text-slate-700 hover:bg-slate-50"
                              )}
                            >
                              <input
                                type="radio"
                                name={`q-${q.id}-${currentSkedulId}`}
                                checked={current?.text === opt.label}
                                onChange={() =>
                                  setAnswersState((prev) => ({
                                    ...prev,
                                    [aKey]: { text: opt.label },
                                  }))
                                }
                                className="h-4 w-4 accent-[#0B3B82]"
                              />
                              <span>{opt.label}</span>
                            </label>
                          ))}
                        </div>
                      ) : q.questionType === "checkbox" ? (
                        <div className="space-y-2">
                          {q.options.map((opt) => {
                            const checked = Boolean(
                              current?.choices?.includes(opt.label)
                            );
                            return (
                              <label
                                key={opt.id}
                                className={cn(
                                  "flex cursor-pointer items-center gap-2.5 rounded-lg border p-3 text-xs transition-colors",
                                  checked
                                    ? "border-[#0B3B82] bg-blue-50/50 font-semibold text-[#0B3B82]"
                                    : "border-slate-200 text-slate-700 hover:bg-slate-50"
                                )}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    toggleCheckboxOption(
                                      q.id,
                                      currentSkedulId,
                                      opt.label
                                    )
                                  }
                                  className="h-4 w-4 accent-[#0B3B82]"
                                />
                                <span>{opt.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      ) : q.questionType === "dropdown" ? (
                        <select
                          value={current?.text ?? ""}
                          onChange={(e) =>
                            setAnswersState((prev) => ({
                              ...prev,
                              [aKey]: { text: e.target.value },
                            }))
                          }
                          className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#0B3B82] focus:outline-none"
                        >
                          <option value="">-- Pilih jawaban --</option>
                          {q.options.map((opt) => (
                            <option key={opt.id} value={opt.label}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : q.questionType === "short_text" ? (
                        <input
                          type="text"
                          value={current?.text ?? ""}
                          onChange={(e) =>
                            setAnswersState((prev) => ({
                              ...prev,
                              [aKey]: { text: e.target.value },
                            }))
                          }
                          placeholder="Tuliskan jawaban singkat Anda..."
                          className="h-10 w-full rounded-lg border border-slate-200 px-3.5 text-sm text-slate-900 focus:border-[#0B3B82] focus:outline-none focus:ring-2 focus:ring-[#0B3B82]/15"
                        />
                      ) : (
                        <textarea
                          rows={3}
                          value={current?.text ?? ""}
                          onChange={(e) =>
                            setAnswersState((prev) => ({
                              ...prev,
                              [aKey]: { text: e.target.value },
                            }))
                          }
                          placeholder="Tuliskan masukan atau uraian Anda..."
                          className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B3B82] focus:outline-none focus:ring-2 focus:ring-[#0B3B82]/15"
                        />
                      )}
                    </div>
                  </div>
                );
              })}

              <div className="flex items-center justify-between gap-3 pt-2">
                <div>
                  {sectionIndex > 0 ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handlePrevSection}
                      className="h-10 px-4"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Sebelumnya</span>
                    </Button>
                  ) : null}
                </div>

                <div>
                  {isLastSection ? (
                    <Button
                      key="btn-submit-survey"
                      type="button"
                      disabled={submitMutation.isPending}
                      onClick={handleSubmitForm}
                      className="h-10 px-6"
                    >
                      {submitMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Mengirim...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" aria-hidden="true" />
                          <span>Kirim Jawaban Survey</span>
                        </>
                      )}
                    </Button>
                  ) : (
                    <Button
                      key="btn-next-section"
                      type="button"
                      onClick={handleNextSection}
                      className="h-10 px-6"
                    >
                      <span>Berikutnya</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </div>
            </form>
          ) : null}
        </div>
      ) : (
        <div className="space-y-5">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs font-medium text-slate-400"
            >
              <span>Survey</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="text-slate-600">Daftar Survey</span>
            </nav>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Daftar Survey {displayRoleLabel}
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Survey yang telah dipublikasikan khusus untuk role{" "}
              <span className="font-semibold text-slate-700">
                {displayRoleLabel}
              </span>
              . Setiap survey hanya dapat diisi satu kali.
            </p>
          </div>

          {surveys.length === 0 ? (
            <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-slate-200/80 bg-white p-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Inbox className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-base font-bold text-slate-800">
                Belum Ada Survey yang Tersedia
              </h2>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
                Saat ini belum ada survey yang dipublikasikan untuk role{" "}
                <span className="font-semibold text-slate-700">
                  {displayRoleLabel}
                </span>
                . Silakan periksa kembali nanti setelah pengelola SPMI
                mempublikasikan survey.
              </p>
            </div>
          ) : (
            <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                      <th className="w-12 px-5 py-3">No</th>
                      <th className="px-4 py-3">Judul Survey &amp; Periode</th>
                      <th className="px-4 py-3 text-center">Bagian</th>
                      <th className="px-4 py-3 text-center">Pertanyaan</th>
                      <th className="px-4 py-3 text-center">Status</th>
                      <th className="px-5 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {surveys.map((sf, idx) => (
                      <tr
                        key={sf.surveyId}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="px-5 py-3.5 text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-slate-900">
                              {sf.title}
                            </span>
                            {sf.periodLabel || sf.semester ? (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                {[sf.periodLabel, sf.semester]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            ) : null}
                          </div>
                          {sf.description ? (
                            <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-slate-500">
                              {sf.description}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3.5 text-center font-medium text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <Layers className="h-3.5 w-3.5 text-[#0B3B82]" />
                            {sf.sectionCount}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-center font-medium text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <ClipboardList className="h-3.5 w-3.5 text-[#0B3B82]" />
                            {sf.questionCount}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-center">
                          {sf.hasSubmitted ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
                              <CheckCircle2
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              Sudah Dijawab
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0B3B82] ring-1 ring-blue-200/80">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#0B3B82]" />
                              Belum Diisi
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right">
                          <Button
                            type="button"
                            variant={sf.hasSubmitted ? "outline" : "primary"}
                            size="sm"
                            onClick={() => handleOpenSurvey(sf)}
                            className="h-8 px-3 text-xs"
                          >
                            {sf.hasSubmitted
                              ? "Lihat Jawaban"
                              : "Isi Survey"}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-slate-100 bg-slate-50/40 px-5 py-2.5 text-xs text-slate-500">
                Menampilkan{" "}
                <span className="font-semibold text-slate-700">
                  {surveys.length}
                </span>{" "}
                survey aktif untuk role {displayRoleLabel}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
