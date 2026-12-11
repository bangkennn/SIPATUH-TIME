"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  ChevronRight,
  Copy,
  FolderPlus,
  GitBranch,
  Layers,
  ListChecks,
  Loader2,
  Pencil,
  Plus,
  Repeat,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { getApiErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/utils";
import {
  DEFAULT_SURVEY_ROLES,
  QUESTION_TYPE_OPTIONS,
  surveyCategoryFormSchema,
  surveyQuestionFormSchema,
  type SurveyCategoryFormValues,
  type SurveyQuestionFormValues,
} from "@/schemas/survey.schema";
import {
  createSurveyCategoryRequest,
  createSurveyQuestionRequest,
  deleteSurveyCategoryRequest,
  deleteSurveyQuestionRequest,
  listCampusSurveyRolesRequest,
  listSurveyCategoriesRequest,
  listSurveyQuestionsRequest,
  updateSurveyCategoryRequest,
  updateSurveyQuestionRequest,
  type SurveyCategory,
  type SurveyQuestion,
} from "@/services/survey.service";

const TYPE_LABEL_MAP: Record<string, string> = Object.fromEntries(
  QUESTION_TYPE_OPTIONS.map((o) => [o.value, o.label])
);

type BankTab = "questions" | "sections";

export function SurveyQuestionsManager() {
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = React.useState<BankTab>("questions");
  const [sectionSearch, setSectionSearch] = React.useState("");
  const [filterCategoryId, setFilterCategoryId] = React.useState<string>("");
  const [filterRole, setFilterRole] = React.useState<string>("");
  const [filterType, setFilterType] = React.useState<string>("");
  const [search, setSearch] = React.useState("");

  // Master Section modal states
  const [categoryModalOpen, setCategoryModalOpen] = React.useState(false);
  const [editingCategory, setEditingCategory] =
    React.useState<SurveyCategory | null>(null);
  const [deletingCategory, setDeletingCategory] =
    React.useState<SurveyCategory | null>(null);

  // Question modal states
  const [questionModalOpen, setQuestionModalOpen] = React.useState(false);
  const [editingQuestion, setEditingQuestion] =
    React.useState<SurveyQuestion | null>(null);
  const [deletingQuestion, setDeletingQuestion] =
    React.useState<SurveyQuestion | null>(null);
  const [customRoleInput, setCustomRoleInput] = React.useState("");

  const categoriesQuery = useQuery({
    queryKey: ["survey", "admin", "categories", "master"],
    queryFn: () => listSurveyCategoriesRequest(),
  });

  const campusRolesQuery = useQuery({
    queryKey: ["survey", "admin", "roles"],
    queryFn: () => listCampusSurveyRolesRequest(),
    staleTime: 5 * 60 * 1000,
  });

  const questionsQuery = useQuery({
    queryKey: [
      "survey",
      "admin",
      "questions",
      filterCategoryId,
      filterRole,
      filterType,
      search,
    ],
    queryFn: () =>
      listSurveyQuestionsRequest({
        categoryId: filterCategoryId ? Number(filterCategoryId) : undefined,
        roleCode: filterRole || undefined,
        questionType: filterType || undefined,
        search: search.trim() || undefined,
      }),
  });

  const allQuestionsQuery = useQuery({
    queryKey: ["survey", "admin", "questions", "all"],
    queryFn: () => listSurveyQuestionsRequest(),
  });

  const sections = React.useMemo(
    () => categoriesQuery.data ?? [],
    [categoriesQuery.data]
  );
  const questions = React.useMemo(
    () => questionsQuery.data ?? [],
    [questionsQuery.data]
  );

  // --- MASTER SECTION / CATEGORY FORM ---
  const categoryForm = useForm<SurveyCategoryFormValues>({
    resolver: zodResolver(surveyCategoryFormSchema),
    defaultValues: { name: "", description: "", sortOrder: 1, isKrsLoop: false },
  });

  const openCreateSection = () => {
    setEditingCategory(null);
    categoryForm.reset({
      name: "",
      description: "",
      sortOrder: sections.length + 1,
      isKrsLoop: false,
    });
    setCategoryModalOpen(true);
  };

  const openEditSection = (cat: SurveyCategory) => {
    setEditingCategory(cat);
    categoryForm.reset({
      name: cat.name,
      description: cat.description ?? "",
      sortOrder: cat.sortOrder,
      isKrsLoop: cat.isKrsLoop,
    });
    setCategoryModalOpen(true);
  };

  const saveCategoryMutation = useMutation({
    mutationFn: (values: SurveyCategoryFormValues) =>
      editingCategory
        ? updateSurveyCategoryRequest(editingCategory.id, values)
        : createSurveyCategoryRequest(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["survey", "admin"] });
      toast.success(
        editingCategory
          ? "Master Section berhasil diperbarui."
          : "Master Section baru berhasil ditambahkan."
      );
      setCategoryModalOpen(false);
    },
    onError: (err) => {
      toast.error("Gagal Menyimpan Section", {
        description: getApiErrorMessage(err),
      });
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: deleteSurveyCategoryRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["survey", "admin"] });
      setFilterCategoryId("");
      toast.success("Master Section berhasil dihapus.");
      setDeletingCategory(null);
    },
    onError: (err) => {
      toast.error("Gagal Menghapus Section", {
        description: getApiErrorMessage(err),
      });
    },
  });

  // --- QUESTION FORM (GOOGLE FORM BUILDER) ---
  const questionForm = useForm<SurveyQuestionFormValues>({
    resolver: zodResolver(surveyQuestionFormSchema),
    defaultValues: {
      categoryId: 0,
      questionText: "",
      helperText: "",
      questionType: "likert",
      scaleMin: 1,
      scaleMax: 5,
      scaleMinLabel: "Sangat Tidak Puas",
      scaleMaxLabel: "Sangat Puas",
      isRequired: true,
      sortOrder: 1,
      isActive: true,
      parentQuestionId: null,
      triggerAnswerValue: "",
      targetRoles: ["mahasiswa"],
      options: [{ label: "Opsi 1" }, { label: "Opsi 2" }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: questionForm.control,
    name: "options",
  });

  const watchedCategoryId = useWatch({
    control: questionForm.control,
    name: "categoryId",
  });
  const watchedType = useWatch({
    control: questionForm.control,
    name: "questionType",
  });
  const watchedParentQuestionId = useWatch({
    control: questionForm.control,
    name: "parentQuestionId",
  });
  const watchedTriggerValue = useWatch({
    control: questionForm.control,
    name: "triggerAnswerValue",
  });
  const rawWatchedRoles = useWatch({
    control: questionForm.control,
    name: "targetRoles",
  });
  const watchedRoles = React.useMemo(
    () => rawWatchedRoles ?? [],
    [rawWatchedRoles]
  );
  const watchedScaleMin = useWatch({
    control: questionForm.control,
    name: "scaleMin",
  });
  const watchedScaleMax = useWatch({
    control: questionForm.control,
    name: "scaleMax",
  });
  const watchedCategoryDescription =
    useWatch({
      control: categoryForm.control,
      name: "description",
    }) ?? "";
  const watchedQuestionText =
    useWatch({
      control: questionForm.control,
      name: "questionText",
    }) ?? "";
  const watchedHelperText =
    useWatch({
      control: questionForm.control,
      name: "helperText",
    }) ?? "";

  const needsOptions =
    watchedType === "multiple_choice" ||
    watchedType === "checkbox" ||
    watchedType === "dropdown";

  const openCreateQuestion = () => {
    if (sections.length === 0) {
      toast.info("Buat Master Section Terlebih Dahulu", {
        description:
          "Tambahkan minimal 1 Section (mis. Data Diri atau Layanan Publik) sebelum membuat pertanyaan.",
      });
      setActiveTab("sections");
      openCreateSection();
      return;
    }
    setEditingQuestion(null);
    setCustomRoleInput("");
    questionForm.reset({
      categoryId: filterCategoryId ? Number(filterCategoryId) : sections[0].id,
      questionText: "",
      helperText: "",
      questionType: "likert",
      scaleMin: 1,
      scaleMax: 5,
      scaleMinLabel: "Sangat Tidak Puas",
      scaleMaxLabel: "Sangat Puas",
      isRequired: true,
      sortOrder: questions.length + 1,
      isActive: true,
      parentQuestionId: null,
      triggerAnswerValue: "",
      targetRoles: ["mahasiswa"],
      options: [{ label: "Ya" }, { label: "Tidak" }],
    });
    setQuestionModalOpen(true);
  };

  const openEditQuestion = (q: SurveyQuestion) => {
    setEditingQuestion(q);
    setCustomRoleInput("");
    questionForm.reset({
      categoryId: q.categoryId,
      questionText: q.questionText,
      helperText: q.helperText ?? "",
      questionType: q.questionType,
      scaleMin: q.scaleMin,
      scaleMax: q.scaleMax,
      scaleMinLabel: q.scaleMinLabel,
      scaleMaxLabel: q.scaleMaxLabel,
      isRequired: q.isRequired,
      sortOrder: q.sortOrder,
      isActive: q.isActive,
      parentQuestionId: q.parentQuestionId ?? null,
      triggerAnswerValue: q.triggerAnswerValue ?? "",
      targetRoles: q.targetRoles,
      options:
        q.options.length > 0
          ? q.options.map((o) => ({ label: o.label }))
          : [{ label: "Opsi 1" }, { label: "Opsi 2" }],
    });
    setQuestionModalOpen(true);
  };

  const openDuplicateQuestion = (q: SurveyQuestion) => {
    setEditingQuestion(null);
    setCustomRoleInput("");
    questionForm.reset({
      categoryId: q.categoryId,
      questionText: `${q.questionText} (Salinan)`,
      helperText: q.helperText ?? "",
      questionType: q.questionType,
      scaleMin: q.scaleMin,
      scaleMax: q.scaleMax,
      scaleMinLabel: q.scaleMinLabel,
      scaleMaxLabel: q.scaleMaxLabel,
      isRequired: q.isRequired,
      sortOrder: q.sortOrder + 1,
      isActive: true,
      parentQuestionId: q.parentQuestionId ?? null,
      triggerAnswerValue: q.triggerAnswerValue ?? "",
      targetRoles: q.targetRoles,
      options:
        q.options.length > 0
          ? q.options.map((o) => ({ label: o.label }))
          : [{ label: "Opsi 1" }, { label: "Opsi 2" }],
    });
    setQuestionModalOpen(true);
  };

  const toggleTargetRole = (roleCode: string) => {
    const normalized = roleCode.trim().toLowerCase();
    const exists = watchedRoles.includes(normalized);
    const next = exists
      ? watchedRoles.filter((r) => r !== normalized)
      : [...watchedRoles, normalized];
    questionForm.setValue("targetRoles", next, { shouldValidate: true });
  };

  const handleAddCustomRole = () => {
    const cleaned = customRoleInput
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "_");
    if (!cleaned || !/^[a-z0-9_-]{2,50}$/.test(cleaned)) {
      toast.error("Kode role harus 2-50 karakter (huruf, angka, _ atau -).");
      return;
    }
    if (!watchedRoles.includes(cleaned)) {
      questionForm.setValue("targetRoles", [...watchedRoles, cleaned], {
        shouldValidate: true,
      });
    }
    setCustomRoleInput("");
  };

  const saveQuestionMutation = useMutation({
    mutationFn: (values: SurveyQuestionFormValues) => {
      const payload: SurveyQuestionFormValues = {
        ...values,
        options:
          values.questionType === "multiple_choice" ||
          values.questionType === "checkbox" ||
          values.questionType === "dropdown"
            ? values.options
            : [],
      };
      return editingQuestion
        ? updateSurveyQuestionRequest(editingQuestion.id, payload)
        : createSurveyQuestionRequest(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["survey", "admin"] });
      toast.success(
        editingQuestion
          ? "Pertanyaan survey diperbarui."
          : "Pertanyaan baru berhasil ditambahkan ke Bank Pertanyaan."
      );
      setQuestionModalOpen(false);
    },
    onError: (err) => {
      toast.error("Gagal Menyimpan Pertanyaan", {
        description: getApiErrorMessage(err),
      });
    },
  });

  const deleteQuestionMutation = useMutation({
    mutationFn: deleteSurveyQuestionRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["survey", "admin"] });
      toast.success("Pertanyaan survey berhasil dihapus.");
      setDeletingQuestion(null);
    },
    onError: (err) => {
      toast.error("Gagal Menghapus Pertanyaan", {
        description: getApiErrorMessage(err),
      });
    },
  });

  const campusRoles = React.useMemo(
    () => campusRolesQuery.data?.roles ?? [],
    [campusRolesQuery.data]
  );

  const allRoleOptions = React.useMemo(() => {
    const baseRoles =
      campusRoles.length > 0 ? campusRoles : DEFAULT_SURVEY_ROLES;
    const map = new Map<string, string>(
      baseRoles.map((r) => [r.code, r.label])
    );
    for (const q of questions) {
      for (const r of q.targetRoles) {
        if (!map.has(r)) map.set(r, r);
      }
    }
    for (const r of watchedRoles) {
      if (!map.has(r)) map.set(r, r);
    }
    return Array.from(map.entries()).map(([code, label]) => ({ code, label }));
  }, [campusRoles, questions, watchedRoles]);

  const allQuestions = allQuestionsQuery.data ?? [];
  const candidateParentQuestions = allQuestions.filter(
    (q) =>
      q.categoryId === Number(watchedCategoryId) &&
      q.id !== editingQuestion?.id
  );
  const selectedParentQuestion =
    candidateParentQuestions.find((q) => q.id === watchedParentQuestionId) ??
    null;

  const getDefaultTriggerForParent = (parent: SurveyQuestion): string => {
    if (parent.options.length > 0) return parent.options[0].label;
    if (parent.questionType === "likert") return String(parent.scaleMin);
    return "";
  };

  const filteredSections = sections.filter((sec) => {
    const kw = sectionSearch.trim().toLowerCase();
    if (!kw) return true;
    return (
      sec.name.toLowerCase().includes(kw) ||
      (sec.description ?? "").toLowerCase().includes(kw)
    );
  });

  return (
    <div className="w-full space-y-5">
      {/* Filament-style Resource Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-400"
          >
            <span>Form Control</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-slate-600">Bank Pertanyaan</span>
          </nav>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            {activeTab === "questions"
              ? "Bank Pertanyaan"
              : "Master Section / Kategori"}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            {activeTab === "questions"
              ? "Buat pertanyaan beserta target role & section-nya. Publikasi dilakukan terpisah di menu Publikasi Survey."
              : "Buat Master Section yang dapat dipilih ulang di berbagai survey saat publikasi."}
          </p>
        </div>

        {/* 1 Tombol Aksi Primer sesuai Tab Aktif */}
        <div>
          {activeTab === "questions" ? (
            <Button
              type="button"
              size="sm"
              onClick={openCreateQuestion}
              className="h-9 px-4"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Buat Pertanyaan</span>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={openCreateSection}
              className="h-9 px-4"
            >
              <FolderPlus className="h-4 w-4" aria-hidden="true" />
              <span>Tambah Section</span>
            </Button>
          )}
        </div>
      </div>

      {/* Filament Resource Tabs (Murni Bank Pertanyaan & Master Section) */}
      <div
        role="tablist"
        aria-label="Navigasi Bank Pertanyaan"
        className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-white p-1 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
      >
        {(
          [
            {
              id: "questions" as const,
              label: "Bank Pertanyaan",
              count: questions.length,
              icon: ListChecks,
            },
            {
              id: "sections" as const,
              label: "Section / Kategori",
              count: sections.length,
              icon: Layers,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all",
                isActive
                  ? "bg-[#0B3B82] text-white shadow-2xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
              <span
                className={cn(
                  "rounded-md px-1.5 py-0.5 text-[10px] font-bold",
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* SINGLE FILAMENT RESOURCE TABLE CONTAINER */}
      <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        {/* ================= TAB 1: BANK PERTANYAAN ================= */}
        {activeTab === "questions" ? (
          <>
            <div className="grid grid-cols-1 gap-2.5 border-b border-slate-100 px-4 py-3.5 sm:grid-cols-2 lg:grid-cols-4 sm:px-5">
              <select
                aria-label="Filter section"
                value={filterCategoryId}
                onChange={(e) => setFilterCategoryId(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#0B3B82] focus:outline-none"
              >
                <option value="">Semua Section</option>
                {sections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.name} ({sec.questionCount})
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter target role"
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#0B3B82] focus:outline-none"
              >
                <option value="">Semua Target Role</option>
                {allRoleOptions.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.label} ({r.code})
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter tipe jawaban"
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#0B3B82] focus:outline-none"
              >
                <option value="">Semua Tipe</option>
                {QUESTION_TYPE_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>

              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari teks pertanyaan..."
                leftIcon={<Search className="h-4 w-4" />}
                className="h-9 text-xs"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                    <th className="w-20 px-5 py-3">ID Soal</th>
                    <th className="px-4 py-3">Pertanyaan</th>
                    <th className="px-4 py-3">Section</th>
                    <th className="px-4 py-3">Tipe</th>
                    <th className="px-4 py-3">Target Role</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {questionsQuery.isPending ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-5 py-10 text-center text-slate-400"
                      >
                        Memuat bank pertanyaan...
                      </td>
                    </tr>
                  ) : questionsQuery.isError ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-5 py-10 text-center text-red-600"
                      >
                        {getApiErrorMessage(
                          questionsQuery.error,
                          "Gagal memuat bank pertanyaan."
                        )}
                      </td>
                    </tr>
                  ) : questions.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-5 py-12 text-center text-slate-400"
                      >
                        {sections.length === 0
                          ? 'Belum ada Master Section. Buat Section dulu di tab "Section / Kategori", lalu tambahkan pertanyaan.'
                          : 'Belum ada pertanyaan pada filter ini. Klik "Buat Pertanyaan" di kanan atas.'}
                      </td>
                    </tr>
                  ) : (
                    questions.map((q) => (
                      <tr
                        key={q.id}
                        className="align-top transition-colors hover:bg-slate-50/80"
                      >
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                            #{q.id}
                          </span>
                        </td>
                        <td className="max-w-md px-4 py-3.5">
                          <p className="font-semibold text-slate-900">
                            {q.questionText}
                            {q.isRequired ? (
                              <span
                                title="Wajib diisi"
                                className="ml-1 text-red-500"
                              >
                                *
                              </span>
                            ) : null}
                          </p>
                          {q.questionType === "likert" ? (
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              Skala {q.scaleMin}–{q.scaleMax} ({q.scaleMinLabel}{" "}
                              → {q.scaleMaxLabel})
                            </p>
                          ) : q.options.length > 0 ? (
                            <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                              Opsi: {q.options.map((o) => o.label).join(", ")}
                            </p>
                          ) : q.helperText ? (
                            <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                              {q.helperText}
                            </p>
                          ) : null}
                          {q.parentQuestionId && q.triggerAnswerValue ? (
                            <p className="mt-1 inline-flex max-w-full items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700">
                              <GitBranch
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                              <span className="truncate">
                                Lanjutan jika &ldquo;
                                {q.parentQuestionText ??
                                  `#${q.parentQuestionId}`}
                                &rdquo; = &ldquo;{q.triggerAnswerValue}&rdquo;
                              </span>
                            </p>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#0B3B82]">
                            {q.categoryName}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600">
                          {TYPE_LABEL_MAP[q.questionType] ?? q.questionType}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap gap-1">
                            {q.targetRoles.map((r) => (
                              <span
                                key={r}
                                className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                              >
                                {r}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-center">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                              q.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            )}
                          >
                            <span
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                q.isActive ? "bg-emerald-500" : "bg-amber-500"
                              )}
                            />
                            {q.isActive ? "Aktif" : "Nonaktif"}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openDuplicateQuestion(q)}
                              title="Duplikat Pertanyaan"
                              className="cursor-pointer rounded-md p-1.5 text-slate-500 transition-colors hover:bg-blue-50 hover:text-[#0B3B82]"
                            >
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditQuestion(q)}
                              title="Edit Pertanyaan"
                              className="cursor-pointer rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0B3B82]"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingQuestion(q)}
                              title="Hapus Pertanyaan"
                              className="cursor-pointer rounded-md p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/40 px-5 py-2.5 text-xs text-slate-500">
              <span>
                Menampilkan{" "}
                <span className="font-semibold text-slate-700">
                  {questions.length}
                </span>{" "}
                pertanyaan · Tanda * wajib diisi
              </span>
              <span>
                Ingin mempublikasikan survey? Buka{" "}
                <Link
                  href="/survey/admin/surveys"
                  className="font-semibold text-[#0B3B82] hover:underline"
                >
                  Publikasi Survey →
                </Link>
              </span>
            </div>
          </>
        ) : null}

        {/* ================= TAB 2: MASTER SECTION / KATEGORI ================= */}
        {activeTab === "sections" ? (
          <>
            <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
              <p className="text-xs text-slate-500">
                Master Section bersifat reusable dan dapat dipilih pada satu
                atau beberapa Survey di menu Publikasi Survey.
              </p>

              <div className="w-full sm:max-w-xs">
                <Input
                  type="search"
                  value={sectionSearch}
                  onChange={(e) => setSectionSearch(e.target.value)}
                  placeholder="Cari nama section / kategori..."
                  leftIcon={<Search className="h-4 w-4" />}
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                    <th className="w-20 px-5 py-3">No</th>
                    <th className="px-4 py-3">Nama Section / Kategori</th>
                    <th className="px-4 py-3 text-center">Jumlah Pertanyaan</th>
                    <th className="px-4 py-3 text-center">Dipakai di Survey</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categoriesQuery.isPending ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-10 text-center text-slate-400"
                      >
                        Memuat Master Section...
                      </td>
                    </tr>
                  ) : filteredSections.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-12 text-center text-slate-400"
                      >
                        {sections.length === 0
                          ? 'Belum ada Master Section. Klik "Tambah Section" (mis. Data Diri, Layanan Publik, Ruangan Kelas).'
                          : "Tidak ada section yang cocok dengan pencarian."}
                      </td>
                    </tr>
                  ) : (
                    filteredSections.map((sec, idx) => (
                      <tr
                        key={sec.id}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="px-5 py-3.5 text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-slate-900">
                              {sec.name}
                            </p>
                            {sec.isKrsLoop ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 ring-1 ring-indigo-200/80">
                                <Repeat
                                  className="h-2.5 w-2.5"
                                  aria-hidden="true"
                                />
                                Berulang per KRS (EDOM)
                              </span>
                            ) : null}
                          </div>
                          {sec.description ? (
                            <p className="mt-0.5 line-clamp-1 max-w-lg text-xs text-slate-500">
                              {sec.description}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setFilterCategoryId(String(sec.id));
                              setActiveTab("questions");
                            }}
                            className="inline-flex cursor-pointer items-center justify-center rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#0B3B82] transition-colors hover:bg-blue-100"
                          >
                            {sec.questionCount} Pertanyaan
                          </button>
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                            {sec.usageCount} Survey
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setFilterCategoryId(String(sec.id));
                                setActiveTab("questions");
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[#0B3B82] transition-colors hover:bg-blue-50"
                            >
                              <ListChecks
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Pertanyaan</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditSection(sec)}
                              title="Edit Section"
                              className="cursor-pointer rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0B3B82]"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingCategory(sec)}
                              title="Hapus Section"
                              className="cursor-pointer rounded-md p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/40 px-5 py-2.5 text-xs text-slate-500">
              <span>
                Menampilkan{" "}
                <span className="font-semibold text-slate-700">
                  {filteredSections.length}
                </span>{" "}
                dari {sections.length} Master Section
              </span>
              <span>
                Pilih Section yang ingin ditampilkan pada menu{" "}
                <Link
                  href="/survey/admin/surveys"
                  className="font-semibold text-[#0B3B82] hover:underline"
                >
                  Publikasi Survey →
                </Link>
              </span>
            </div>
          </>
        ) : null}
      </section>

      {/* MODAL MASTER SECTION / KATEGORI */}
      <Modal
        open={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        title={
          editingCategory
            ? "Edit Master Section / Kategori"
            : "Tambah Master Section / Kategori"
        }
        description="Section menjadi pengelompokan pertanyaan dan bisa dipilih ulang pada berbagai survey."
      >
        <form
          onSubmit={categoryForm.handleSubmit(
            (v) => saveCategoryMutation.mutate(v),
            (errors) => {
              const firstMsg =
                errors.name?.message ||
                errors.description?.message ||
                errors.sortOrder?.message ||
                "Periksa kembali isian section yang ditandai merah.";
              toast.error("Form Section Belum Valid", {
                description: firstMsg,
              });
            }
          )}
          noValidate
          className="space-y-4"
        >
          <div>
            <label
              htmlFor="cat-name"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Nama Section / Kategori
            </label>
            <Input
              id="cat-name"
              placeholder="Contoh: Data Diri, Layanan Publik, Ruangan Kelas"
              hasError={Boolean(categoryForm.formState.errors.name)}
              {...categoryForm.register("name")}
            />
            {categoryForm.formState.errors.name ? (
              <p className="mt-1 text-xs text-red-600">
                {categoryForm.formState.errors.name.message}
              </p>
            ) : null}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="cat-desc"
                className="block text-xs font-semibold text-slate-700"
              >
                Keterangan Section (Opsional)
              </label>
              <span
                className={cn(
                  "text-[11px]",
                  watchedCategoryDescription.length > 5000
                    ? "font-semibold text-red-600"
                    : "text-slate-400"
                )}
              >
                {watchedCategoryDescription.length.toLocaleString("id-ID")} /
                5.000 karakter
              </span>
            </div>
            <textarea
              id="cat-desc"
              rows={4}
              placeholder="Petunjuk untuk responden saat mengisi bagian ini..."
              aria-invalid={
                Boolean(categoryForm.formState.errors.description) || undefined
              }
              className={cn(
                "w-full rounded-lg border px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2",
                categoryForm.formState.errors.description
                  ? "border-red-400 focus:border-red-500 focus:ring-red-500/20"
                  : "border-slate-200 focus:border-[#0B3B82] focus:ring-[#0B3B82]/15"
              )}
              {...categoryForm.register("description")}
            />
            {categoryForm.formState.errors.description ? (
              <p className="mt-1 text-xs text-red-600">
                {categoryForm.formState.errors.description.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="cat-order"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Urutan Default di Bank Soal
            </label>
            <Input
              id="cat-order"
              type="number"
              min={1}
              {...categoryForm.register("sortOrder", { valueAsNumber: true })}
            />
          </div>

          <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5">
            <label className="flex cursor-pointer items-start gap-2.5 text-xs">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-[#0B3B82]"
                {...categoryForm.register("isKrsLoop")}
              />
              <div>
                <p className="font-bold text-indigo-950">
                  Berulang per Mata Kuliah / Dosen KRS (EDOM)
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  Aktifkan khusus untuk Section Evaluasi Dosen. Pertanyaan di
                  dalam Section ini akan otomatis diulang 1 halaman per Dosen
                  sesuai KRS aktif masing-masing mahasiswa.
                </p>
              </div>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCategoryModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={saveCategoryMutation.isPending}
            >
              {saveCategoryMutation.isPending
                ? "Menyimpan..."
                : "Simpan Section"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL BUILDER PERTANYAAN ALA GOOGLE FORM */}
      <Modal
        open={questionModalOpen}
        onClose={() => setQuestionModalOpen(false)}
        title={
          editingQuestion ? "Edit Pertanyaan Survey" : "Buat Pertanyaan Baru"
        }
        description="Pilih Section, tipe & opsi jawaban, serta target role penerima pertanyaan."
        maxWidthClassName="max-w-2xl"
      >
        <form
          onSubmit={questionForm.handleSubmit(
            (v) => saveQuestionMutation.mutate(v),
            (errors) => {
              const firstMsg =
                errors.categoryId?.message ||
                errors.questionText?.message ||
                errors.helperText?.message ||
                errors.targetRoles?.message ||
                errors.options?.message ||
                errors.scaleMax?.message ||
                errors.triggerAnswerValue?.message ||
                "Periksa kembali isian pertanyaan yang ditandai merah.";
              toast.error("Form Pertanyaan Belum Valid", {
                description: firstMsg,
              });
            }
          )}
          noValidate
          className="space-y-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="q-category"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Section / Kategori Pertanyaan
              </label>
              <select
                id="q-category"
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#0B3B82] focus:outline-none"
                {...questionForm.register("categoryId", {
                  valueAsNumber: true,
                  onChange: () => {
                    questionForm.setValue("parentQuestionId", null);
                    questionForm.setValue("triggerAnswerValue", "");
                  },
                })}
              >
                {sections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="q-type"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Tipe Jawaban (Google Form Style)
              </label>
              <select
                id="q-type"
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#0B3B82] focus:outline-none"
                {...questionForm.register("questionType")}
              >
                {QUESTION_TYPE_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="q-text"
                className="block text-xs font-semibold text-slate-700"
              >
                Pertanyaan
              </label>
              <span
                className={cn(
                  "text-[11px]",
                  watchedQuestionText.length > 5000
                    ? "font-semibold text-red-600"
                    : "text-slate-400"
                )}
              >
                {watchedQuestionText.length.toLocaleString("id-ID")} / 5.000
                karakter
              </span>
            </div>
            <textarea
              id="q-text"
              rows={3}
              placeholder="Tuliskan pertanyaan survey di sini..."
              aria-invalid={
                Boolean(questionForm.formState.errors.questionText) || undefined
              }
              className={cn(
                "w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2",
                questionForm.formState.errors.questionText
                  ? "border-red-400 focus:border-red-500 focus:ring-red-500/20"
                  : "border-slate-200 focus:border-[#0B3B82] focus:ring-[#0B3B82]/15"
              )}
              {...questionForm.register("questionText")}
            />
            {questionForm.formState.errors.questionText ? (
              <p className="mt-1 text-xs text-red-600">
                {questionForm.formState.errors.questionText.message}
              </p>
            ) : null}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="q-helper"
                className="block text-xs font-semibold text-slate-700"
              >
                Keterangan / Petunjuk Pengisian (Opsional)
              </label>
              <span
                className={cn(
                  "text-[11px]",
                  watchedHelperText.length > 5000
                    ? "font-semibold text-red-600"
                    : "text-slate-400"
                )}
              >
                {watchedHelperText.length.toLocaleString("id-ID")} / 5.000
                karakter
              </span>
            </div>
            <textarea
              id="q-helper"
              rows={2}
              placeholder="Contoh: Pilih sesuai pengalaman Anda pada semester ini"
              aria-invalid={
                Boolean(questionForm.formState.errors.helperText) || undefined
              }
              className={cn(
                "w-full rounded-lg border px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2",
                questionForm.formState.errors.helperText
                  ? "border-red-400 focus:border-red-500 focus:ring-red-500/20"
                  : "border-slate-200 focus:border-[#0B3B82] focus:ring-[#0B3B82]/15"
              )}
              {...questionForm.register("helperText")}
            />
            {questionForm.formState.errors.helperText ? (
              <p className="mt-1 text-xs text-red-600">
                {questionForm.formState.errors.helperText.message}
              </p>
            ) : null}
          </div>

          {watchedType === "likert" ? (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-bold text-slate-700">
                Pengaturan Skala Likert
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Skala Minimum
                  </label>
                  <select
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                    {...questionForm.register("scaleMin", {
                      valueAsNumber: true,
                    })}
                  >
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Skala Maksimum
                  </label>
                  <select
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
                    {...questionForm.register("scaleMax", {
                      valueAsNumber: true,
                    })}
                  >
                    <option value={4}>4</option>
                    <option value={5}>5</option>
                    <option value={7}>7</option>
                    <option value={10}>10</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Label Nilai Terendah ({watchedScaleMin})
                  </label>
                  <Input
                    className="h-9 text-xs"
                    {...questionForm.register("scaleMinLabel")}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Label Nilai Tertinggi ({watchedScaleMax})
                  </label>
                  <Input
                    className="h-9 text-xs"
                    {...questionForm.register("scaleMaxLabel")}
                  />
                </div>
              </div>
            </div>
          ) : needsOptions ? (
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-700">Opsi Jawaban</p>
                <button
                  type="button"
                  onClick={() => append({ label: `Opsi ${fields.length + 1}` })}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-[#0B3B82] shadow-2xs ring-1 ring-slate-200 hover:bg-blue-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Opsi</span>
                </button>
              </div>
              <div className="space-y-2">
                {fields.map((field, index) => (
                  <div key={field.id} className="flex items-center gap-2">
                    <span className="w-6 text-center text-xs font-semibold text-slate-400">
                      {index + 1}.
                    </span>
                    <Input
                      className="h-9 flex-1 text-xs"
                      placeholder={`Label opsi ${index + 1}`}
                      {...questionForm.register(`options.${index}.label`)}
                    />
                    <button
                      type="button"
                      disabled={fields.length <= 2}
                      onClick={() => remove(index)}
                      aria-label="Hapus opsi"
                      className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
              {questionForm.formState.errors.options?.message ? (
                <p className="text-xs text-red-600">
                  {questionForm.formState.errors.options.message}
                </p>
              ) : null}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-3.5 text-xs text-slate-500">
              Responden akan mengisi jawaban berbentuk teks{" "}
              {watchedType === "short_text" ? "singkat" : "paragraf / uraian"}.
            </div>
          )}

          {/* Target Roles */}
          <div className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/30 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#0B3B82]">
                  Target Role Penerima Pertanyaan
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Pilih role dari portal kampus yang akan menerima pertanyaan
                  ini saat Section ini dipublikasikan.
                </p>
              </div>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                  campusRolesQuery.data?.source === "campus_api"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-white text-slate-500 ring-1 ring-slate-200"
                )}
              >
                {campusRolesQuery.data?.source === "campus_api"
                  ? "Sinkron Portal Kampus"
                  : "Role Portal Kampus"}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {allRoleOptions.map((role) => {
                const selected = watchedRoles.includes(role.code);
                return (
                  <button
                    key={role.code}
                    type="button"
                    onClick={() => toggleTargetRole(role.code)}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all",
                      selected
                        ? "border-[#0B3B82] bg-[#0B3B82] text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-[#0B3B82]/50"
                    )}
                  >
                    {selected ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : null}
                    <span>{role.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Input
                value={customRoleInput}
                onChange={(e) => setCustomRoleInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddCustomRole();
                  }
                }}
                placeholder="Tambah kode role lain (mis: kaprodi)..."
                className="h-9 flex-1 text-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddCustomRole}
                className="h-9"
              >
                Tambah Role
              </Button>
            </div>

            {questionForm.formState.errors.targetRoles ? (
              <p className="text-xs text-red-600">
                {questionForm.formState.errors.targetRoles.message}
              </p>
            ) : null}
          </div>

          {/* LOGIKA BERSYARAT (CONDITIONAL LOGIC / PERTANYAAN LANJUTAN) */}
          <div className="space-y-3 rounded-xl border border-violet-200/80 bg-violet-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitBranch
                  className="h-4 w-4 text-violet-700"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-bold text-violet-900">
                    Logika Bersyarat / Pertanyaan Lanjutan (Opsional)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Tampilkan pertanyaan ini hanya jika pertanyaan lain di
                    Section yang sama dijawab tertentu (mis. &ldquo;Ya&rdquo;).
                  </p>
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-violet-900">
                <input
                  type="checkbox"
                  checked={watchedParentQuestionId !== null}
                  onChange={(e) => {
                    if (e.target.checked) {
                      const first = candidateParentQuestions[0];
                      if (!first) {
                        toast.info(
                          "Belum ada pertanyaan pemicu pada Section ini",
                          {
                            description:
                              "Buat pertanyaan utama terlebih dahulu pada Section ini (mis. Apakah pernah menggunakan layanan publik?).",
                          }
                        );
                        return;
                      }
                      questionForm.setValue("parentQuestionId", first.id, {
                        shouldValidate: true,
                      });
                      questionForm.setValue(
                        "triggerAnswerValue",
                        getDefaultTriggerForParent(first),
                        { shouldValidate: true }
                      );
                    } else {
                      questionForm.setValue("parentQuestionId", null, {
                        shouldValidate: true,
                      });
                      questionForm.setValue("triggerAnswerValue", "", {
                        shouldValidate: true,
                      });
                    }
                  }}
                  className="h-4 w-4 accent-violet-700"
                />
                <span>Aktifkan Syarat</span>
              </label>
            </div>

            {watchedParentQuestionId !== null ? (
              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="q-parent"
                    className="mb-1 block text-[11px] font-semibold text-slate-700"
                  >
                    Pertanyaan Pemicu (Di Section Ini)
                  </label>
                  <select
                    id="q-parent"
                    value={watchedParentQuestionId ?? ""}
                    onChange={(e) => {
                      const nextId = Number(e.target.value) || null;
                      questionForm.setValue("parentQuestionId", nextId, {
                        shouldValidate: true,
                      });
                      const found = candidateParentQuestions.find(
                        (item) => item.id === nextId
                      );
                      if (found) {
                        questionForm.setValue(
                          "triggerAnswerValue",
                          getDefaultTriggerForParent(found),
                          { shouldValidate: true }
                        );
                      }
                    }}
                    className="h-9 w-full rounded-lg border border-violet-200 bg-white px-2.5 text-xs text-slate-800 focus:border-violet-600 focus:outline-none"
                  >
                    {candidateParentQuestions.map((pq, i) => (
                      <option key={pq.id} value={pq.id}>
                        #{i + 1} — {pq.questionText}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="q-trigger-val"
                    className="mb-1 block text-[11px] font-semibold text-slate-700"
                  >
                    Tampil Jika Jawabannya Adalah
                  </label>
                  {selectedParentQuestion &&
                  selectedParentQuestion.options.length > 0 ? (
                    <select
                      id="q-trigger-val"
                      value={watchedTriggerValue ?? ""}
                      onChange={(e) =>
                        questionForm.setValue(
                          "triggerAnswerValue",
                          e.target.value,
                          { shouldValidate: true }
                        )
                      }
                      className="h-9 w-full rounded-lg border border-violet-200 bg-white px-2.5 text-xs text-slate-800 focus:border-violet-600 focus:outline-none"
                    >
                      <option value="">-- Pilih jawaban pemicu --</option>
                      {selectedParentQuestion.options.map((opt) => (
                        <option key={opt.id} value={opt.label}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : selectedParentQuestion?.questionType === "likert" ? (
                    <select
                      id="q-trigger-val"
                      value={watchedTriggerValue ?? ""}
                      onChange={(e) =>
                        questionForm.setValue(
                          "triggerAnswerValue",
                          e.target.value,
                          { shouldValidate: true }
                        )
                      }
                      className="h-9 w-full rounded-lg border border-violet-200 bg-white px-2.5 text-xs text-slate-800 focus:border-violet-600 focus:outline-none"
                    >
                      {Array.from(
                        {
                          length:
                            selectedParentQuestion.scaleMax -
                            selectedParentQuestion.scaleMin +
                            1,
                        },
                        (_, i) => selectedParentQuestion.scaleMin + i
                      ).map((val) => (
                        <option key={val} value={String(val)}>
                          Skala {val}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <Input
                      id="q-trigger-val"
                      placeholder="Contoh: Ya"
                      className="h-9 text-xs"
                      {...questionForm.register("triggerAnswerValue")}
                    />
                  )}
                  {questionForm.formState.errors.triggerAnswerValue ? (
                    <p className="mt-1 text-xs text-red-600">
                      {questionForm.formState.errors.triggerAnswerValue.message}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-5">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#0B3B82]"
                  {...questionForm.register("isRequired")}
                />
                <span>Wajib Diisi</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#0B3B82]"
                  {...questionForm.register("isActive")}
                />
                <span>Aktif</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-slate-600">
                Urutan:
              </label>
              <Input
                type="number"
                min={0}
                className="h-8 w-20 text-xs"
                {...questionForm.register("sortOrder", { valueAsNumber: true })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setQuestionModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={saveQuestionMutation.isPending}
            >
              {saveQuestionMutation.isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <span>
                  {editingQuestion ? "Simpan Perubahan" : "Simpan Pertanyaan"}
                </span>
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL HAPUS SECTION */}
      <Modal
        open={Boolean(deletingCategory)}
        onClose={() => setDeletingCategory(null)}
        title="Hapus Master Section"
        maxWidthClassName="max-w-md"
      >
        <p className="text-sm text-slate-600">
          Yakin ingin menghapus Master Section{" "}
          <span className="font-semibold text-slate-900">
            {deletingCategory?.name}
          </span>
          ?
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setDeletingCategory(null)}
          >
            Batal
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={deleteCategoryMutation.isPending}
            onClick={() => {
              if (deletingCategory)
                deleteCategoryMutation.mutate(deletingCategory.id);
            }}
            className="bg-red-600 hover:bg-red-700"
          >
            Ya, Hapus
          </Button>
        </div>
      </Modal>

      {/* MODAL HAPUS PERTANYAAN */}
      <Modal
        open={Boolean(deletingQuestion)}
        onClose={() => setDeletingQuestion(null)}
        title="Hapus Pertanyaan"
        maxWidthClassName="max-w-md"
      >
        <p className="text-sm text-slate-600">
          Yakin ingin menghapus pertanyaan ini dari Bank Pertanyaan?
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setDeletingQuestion(null)}
          >
            Batal
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={deleteQuestionMutation.isPending}
            onClick={() => {
              if (deletingQuestion)
                deleteQuestionMutation.mutate(deletingQuestion.id);
            }}
            className="bg-red-600 hover:bg-red-700"
          >
            Ya, Hapus
          </Button>
        </div>
      </Modal>
    </div>
  );
}
