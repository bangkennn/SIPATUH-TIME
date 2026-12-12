"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  FilePlus2,
  Layers,
  Loader2,
  Pencil,
  Repeat,
  Search,
  Trash2,
  Users,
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
  SURVEY_SEMESTER_OPTIONS,
  surveyFormSchema,
  type SurveyFormValues,
} from "@/schemas/survey.schema";
import {
  createSurveyFormRequest,
  deleteSurveyFormRequest,
  listCampusSkemaKrsRequest,
  listCampusSurveyRolesRequest,
  listSurveyCategoriesRequest,
  listSurveyFormsRequest,
  publishSurveyFormRequest,
  updateSurveyFormRequest,
  type SurveyForm,
} from "@/services/survey.service";

export function SurveyFormsManager() {
  const queryClient = useQueryClient();

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<
    "all" | "published" | "draft"
  >("all");
  const [roleFilter, setRoleFilter] = React.useState<string>("");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingSurvey, setEditingSurvey] = React.useState<SurveyForm | null>(
    null
  );
  const [deletingSurvey, setDeletingSurvey] = React.useState<SurveyForm | null>(
    null
  );

  const surveysQuery = useQuery({
    queryKey: ["survey", "admin", "surveys"],
    queryFn: listSurveyFormsRequest,
  });

  const masterSectionsQuery = useQuery({
    queryKey: ["survey", "admin", "categories", "master"],
    queryFn: () => listSurveyCategoriesRequest(),
  });

  const skemaKrsQuery = useQuery({
    queryKey: ["survey", "admin", "skema-krs"],
    queryFn: () => listCampusSkemaKrsRequest(),
    staleTime: 5 * 60 * 1000,
  });

  const campusRolesQuery = useQuery({
    queryKey: ["survey", "admin", "roles"],
    queryFn: () => listCampusSurveyRolesRequest(),
    staleTime: 5 * 60 * 1000,
  });

  const surveys = surveysQuery.data ?? [];
  const masterSections = masterSectionsQuery.data ?? [];
  const skemaKrsOptions = skemaKrsQuery.data?.items ?? [];
  const roleOptions = React.useMemo(() => {
    const apiRoles = campusRolesQuery.data?.roles;
    if (apiRoles && apiRoles.length > 0) {
      return apiRoles.map((r) => ({ code: r.code, label: r.label }));
    }
    return DEFAULT_SURVEY_ROLES.map((r) => ({ code: r.code, label: r.label }));
  }, [campusRolesQuery.data?.roles]);

  const roleLabelMap = React.useMemo(
    () => new Map(roleOptions.map((r) => [r.code.toLowerCase(), r.label])),
    [roleOptions]
  );

  const getRoleLabel = (code: string) =>
    roleLabelMap.get(code.toLowerCase()) ??
    code.charAt(0).toUpperCase() + code.slice(1);

  const form = useForm<SurveyFormValues>({
    resolver: zodResolver(surveyFormSchema),
    defaultValues: {
      title: "",
      description: "",
      periodLabel: "",
      semester: "",
      campusSkemaKrsId: null,
      campusSkemaKrsLabel: "",
      sectionIds: [],
      targetRoles: ["mahasiswa"],
    },
  });

  const watchedSectionIds =
    useWatch({
      control: form.control,
      name: "sectionIds",
    }) ?? [];
  const rawWatchedTargetRoles = useWatch({
    control: form.control,
    name: "targetRoles",
  });
  const watchedTargetRoles = React.useMemo(
    () => rawWatchedTargetRoles ?? [],
    [rawWatchedTargetRoles]
  );
  const watchedSkemaKrsId = useWatch({
    control: form.control,
    name: "campusSkemaKrsId",
  });
  const watchedDescription =
    useWatch({
      control: form.control,
      name: "description",
    }) ?? "";

  const openCreateModal = () => {
    setEditingSurvey(null);
    form.reset({
      title: "",
      description: "",
      periodLabel: "2026/2027",
      semester: "Ganjil",
      campusSkemaKrsId: null,
      campusSkemaKrsLabel: "",
      sectionIds: [],
      targetRoles: ["mahasiswa"],
    });
    setModalOpen(true);
  };

  const openEditModal = (sf: SurveyForm) => {
    setEditingSurvey(sf);
    form.reset({
      title: sf.title,
      description: sf.description ?? "",
      periodLabel: sf.periodLabel ?? "",
      semester: sf.semester ?? "",
      campusSkemaKrsId: sf.campusSkemaKrsId ?? null,
      campusSkemaKrsLabel: sf.campusSkemaKrsLabel ?? "",
      sectionIds: sf.sections.map((s) => s.categoryId),
      targetRoles: sf.targetRoles.length > 0 ? sf.targetRoles : [],
    });
    setModalOpen(true);
  };

  const toggleTargetRole = (roleCode: string) => {
    const normalized = roleCode.toLowerCase();
    const exists = watchedTargetRoles.includes(normalized);
    const next = exists
      ? watchedTargetRoles.filter((r) => r !== normalized)
      : [...watchedTargetRoles, normalized];
    form.setValue("targetRoles", next, { shouldValidate: true });
  };

  const toggleSection = (categoryId: number) => {
    const exists = watchedSectionIds.includes(categoryId);
    const next = exists
      ? watchedSectionIds.filter((id) => id !== categoryId)
      : [...watchedSectionIds, categoryId];
    form.setValue("sectionIds", next, { shouldValidate: true });
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= watchedSectionIds.length) return;
    const copy = [...watchedSectionIds];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);
    form.setValue("sectionIds", copy, { shouldValidate: true });
  };

  const saveMutation = useMutation({
    mutationFn: (values: SurveyFormValues) =>
      editingSurvey
        ? updateSurveyFormRequest(editingSurvey.id, values)
        : createSurveyFormRequest(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["survey", "admin"] });
      toast.success(
        editingSurvey
          ? "Survey dan pilihan section berhasil diperbarui."
          : "Survey baru berhasil dibuat."
      );
      setModalOpen(false);
    },
    onError: (err) => {
      toast.error("Gagal Menyimpan Survey", {
        description: getApiErrorMessage(err),
      });
    },
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: number; isPublished: boolean }) =>
      publishSurveyFormRequest(id, isPublished),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["survey", "admin"] });
      toast.success(
        updated.isPublished
          ? `Survey "${updated.title}" resmi dipublikasikan ke responden!`
          : `Publikasi "${updated.title}" ditarik kembali ke Draft.`
      );
    },
    onError: (err) => {
      toast.error("Gagal Mengubah Status Publikasi", {
        description: getApiErrorMessage(err),
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteSurveyFormRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["survey", "admin"] });
      toast.success("Survey berhasil dihapus.");
      setDeletingSurvey(null);
    },
    onError: (err) => {
      toast.error("Gagal Menghapus Survey", {
        description: getApiErrorMessage(err),
      });
    },
  });

  const filteredSurveys = surveys.filter((sf) => {
    if (statusFilter === "published" && !sf.isPublished) return false;
    if (statusFilter === "draft" && sf.isPublished) return false;
    if (roleFilter && !sf.targetRoles.includes(roleFilter)) return false;
    const kw = search.trim().toLowerCase();
    if (!kw) return true;
    return (
      sf.title.toLowerCase().includes(kw) ||
      (sf.periodLabel ?? "").toLowerCase().includes(kw) ||
      (sf.semester ?? "").toLowerCase().includes(kw) ||
      (sf.description ?? "").toLowerCase().includes(kw) ||
      sf.targetRoles.some((r) => r.toLowerCase().includes(kw)) ||
      sf.sections.some((s) => s.name.toLowerCase().includes(kw))
    );
  });

  const masterMap = new Map(masterSections.map((s) => [s.id, s]));
  const selectedQuestionTotal = watchedSectionIds.reduce(
    (sum, id) => sum + (masterMap.get(id)?.questionCount ?? 0),
    0
  );
  const hasKrsLoopSelected = watchedSectionIds.some(
    (id) => masterMap.get(id)?.isKrsLoop
  );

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
            <span className="text-slate-600">Publikasi Survey</span>
          </nav>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Publikasi Survey
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Pilih Section dari Bank Pertanyaan, susun urutannya, lalu
            publikasikan ke responden.
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={openCreateModal}
          className="h-9 px-4"
        >
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          <span>Buat Survey</span>
        </Button>
      </div>

      {/* Single Filament Resource Table */}
      <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
        {/* Toolbar */}
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { value: "all", label: "Semua", count: surveys.length },
                {
                  value: "published",
                  label: "Dipublikasikan",
                  count: surveys.filter((s) => s.isPublished).length,
                },
                {
                  value: "draft",
                  label: "Draft",
                  count: surveys.filter((s) => !s.isPublished).length,
                },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setStatusFilter(item.value)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                  statusFilter === item.value
                    ? "bg-[#0B3B82] text-white"
                    : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70"
                )}
              >
                <span>{item.label}</span>
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 text-[10px]",
                    statusFilter === item.value
                      ? "bg-white/20 text-white"
                      : "bg-white text-slate-600"
                  )}
                >
                  {item.count}
                </span>
              </button>
            ))}
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <select
              aria-label="Filter Target Role Survey"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-[#0B3B82] focus:outline-none focus:ring-2 focus:ring-[#0B3B82]/15"
            >
              <option value="">Semua Target Role</option>
              {roleOptions.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.label}
                </option>
              ))}
            </select>
            <div className="w-full sm:w-64">
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari judul, periode, role..."
                leftIcon={<Search className="h-4 w-4" />}
                className="h-9 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <th className="w-12 px-5 py-3">No</th>
                <th className="px-4 py-3">Judul Survey</th>
                <th className="px-4 py-3">Target Role</th>
                <th className="px-4 py-3 text-center">Pertanyaan</th>
                <th className="px-4 py-3 text-center">Responden</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {surveysQuery.isPending ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-slate-400"
                  >
                    Memuat daftar survey...
                  </td>
                </tr>
              ) : surveysQuery.isError ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-red-600"
                  >
                    {getApiErrorMessage(
                      surveysQuery.error,
                      "Gagal memuat daftar survey."
                    )}
                  </td>
                </tr>
              ) : filteredSurveys.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-slate-400"
                  >
                    {surveys.length === 0
                      ? 'Belum ada Survey. Klik "Buat Survey" lalu pilih Section yang ingin ditampilkan.'
                      : "Tidak ada survey yang cocok dengan filter pencarian."}
                  </td>
                </tr>
              ) : (
                filteredSurveys.map((sf, idx) => (
                  <tr
                    key={sf.id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    <td className="px-5 py-3.5 text-slate-400">{idx + 1}</td>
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
                        {sf.campusSkemaKrsLabel ? (
                          <span className="inline-flex items-center gap-1 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                            <Repeat
                              className="h-2.5 w-2.5"
                              aria-hidden="true"
                            />
                            {sf.campusSkemaKrsLabel}
                          </span>
                        ) : null}
                      </div>
                      {sf.description ? (
                        <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-slate-500">
                          {sf.description}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5">
                      {sf.targetRoles.length === 0 ? (
                        <span className="text-[11px] font-medium text-amber-600">
                          Belum dipilih
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {sf.targetRoles.map((roleCode) => (
                            <span
                              key={roleCode}
                              className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#0B3B82] ring-1 ring-blue-100"
                            >
                              {getRoleLabel(roleCode)}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-center font-semibold text-slate-700">
                      {sf.questionCount}
                    </td>
                    <td className="px-4 py-3.5 text-center font-medium text-slate-600">
                      {sf.responseCount}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-center">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          sf.isPublished
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                            : "bg-slate-100 text-slate-600 ring-1 ring-slate-200/80"
                        )}
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            sf.isPublished ? "bg-emerald-500" : "bg-slate-400"
                          )}
                        />
                        {sf.isPublished ? "Dipublikasikan" : "Draft"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={publishMutation.isPending}
                          onClick={() =>
                            publishMutation.mutate({
                              id: sf.id,
                              isPublished: !sf.isPublished,
                            })
                          }
                          className={cn(
                            "inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition-colors",
                            sf.isPublished
                              ? "text-amber-700 hover:bg-amber-50"
                              : "text-emerald-700 hover:bg-emerald-50"
                          )}
                        >
                          {sf.isPublished ? (
                            <>
                              <EyeOff
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Draft</span>
                            </>
                          ) : (
                            <>
                              <Eye
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Publikasikan</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(sf)}
                          title="Edit Survey & Pilih Section"
                          className="cursor-pointer rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0B3B82]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingSurvey(sf)}
                          title="Hapus Survey"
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

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/40 px-5 py-2.5 text-xs text-slate-500">
          <span>
            Menampilkan{" "}
            <span className="font-semibold text-slate-700">
              {filteredSurveys.length}
            </span>{" "}
            dari {surveys.length} survey
          </span>
          <span>
            Master Section &amp; Pertanyaan dikelola terpisah di menu{" "}
            <Link
              href="/survey/admin/questions"
              className="font-semibold text-[#0B3B82] hover:underline"
            >
              Bank Pertanyaan
            </Link>
          </span>
        </div>
      </section>

      {/* MODAL BUAT / EDIT SURVEY + PEMILIH SECTION */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingSurvey
            ? "Edit Survey & Section Tampil"
            : "Buat Survey untuk Publikasi"
        }
        description="Tentukan identitas survey lalu pilih Section mana saja yang akan tampil berurutan di responden."
        maxWidthClassName="max-w-2xl"
      >
        <form
          onSubmit={form.handleSubmit(
            (v) => saveMutation.mutate(v),
            (errors) => {
              const firstMsg =
                errors.title?.message ||
                errors.periodLabel?.message ||
                errors.semester?.message ||
                errors.description?.message ||
                errors.targetRoles?.message ||
                errors.sectionIds?.message ||
                "Periksa kembali isian form yang ditandai merah.";
              toast.error("Form Survey Belum Valid", {
                description: firstMsg,
              });
            }
          )}
          noValidate
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <label
                htmlFor="sf-title"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Judul Survey
              </label>
              <Input
                id="sf-title"
                placeholder="Contoh: Survey Kepuasan Layanan 2026"
                hasError={Boolean(form.formState.errors.title)}
                {...form.register("title")}
              />
              {form.formState.errors.title ? (
                <p className="mt-1 text-xs text-red-600">
                  {form.formState.errors.title.message}
                </p>
              ) : null}
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="sf-period"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Periode (Opsional)
              </label>
              <Input
                id="sf-period"
                placeholder="Contoh: 2026/2027"
                hasError={Boolean(form.formState.errors.periodLabel)}
                {...form.register("periodLabel")}
              />
              {form.formState.errors.periodLabel ? (
                <p className="mt-1 text-xs text-red-600">
                  {form.formState.errors.periodLabel.message}
                </p>
              ) : null}
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="sf-semester"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Semester
              </label>
              <select
                id="sf-semester"
                {...form.register("semester")}
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 transition-colors hover:border-slate-300 focus:border-[#0B3B82] focus:outline-none focus:ring-2 focus:ring-[#0B3B82]/15"
              >
                <option value="">— Pilih —</option>
                {SURVEY_SEMESTER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {form.formState.errors.semester ? (
                <p className="mt-1 text-xs text-red-600">
                  {form.formState.errors.semester.message}
                </p>
              ) : null}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="sf-desc"
                className="block text-xs font-semibold text-slate-700"
              >
                Deskripsi / Pengantar Survey (Opsional)
              </label>
              <span
                className={cn(
                  "text-[11px]",
                  watchedDescription.length > 5000
                    ? "font-semibold text-red-600"
                    : "text-slate-400"
                )}
              >
                {watchedDescription.length.toLocaleString("id-ID")} / 5.000
                karakter
              </span>
            </div>
            <textarea
              id="sf-desc"
              rows={4}
              placeholder="Penjelasan atau surat pengantar pelaksanaan survey ini..."
              aria-invalid={Boolean(form.formState.errors.description) || undefined}
              className={cn(
                "w-full rounded-lg border px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2",
                form.formState.errors.description
                  ? "border-red-400 focus:border-red-500 focus:ring-red-500/20"
                  : "border-slate-200 focus:border-[#0B3B82] focus:ring-[#0B3B82]/15"
              )}
              {...form.register("description")}
            />
            {form.formState.errors.description ? (
              <p className="mt-1 text-xs text-red-600">
                {form.formState.errors.description.message}
              </p>
            ) : null}
          </div>

          {/* TARGET ROLE PENERIMA SURVEY */}
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-start gap-2">
                <Users
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#0B3B82]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Target Role Penerima Survey
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Pilih role mana saja yang akan menerima dan dapat mengisi
                    survey ini saat dipublikasikan.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    form.setValue(
                      "targetRoles",
                      roleOptions.map((r) => r.code),
                      { shouldValidate: true }
                    )
                  }
                  className="cursor-pointer text-[11px] font-semibold text-[#0B3B82] hover:underline"
                >
                  Pilih Semua
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() =>
                    form.setValue("targetRoles", [], { shouldValidate: true })
                  }
                  className="cursor-pointer text-[11px] font-medium text-slate-500 hover:text-slate-700 hover:underline"
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {roleOptions.map((role) => {
                const selected = watchedTargetRoles.includes(role.code);
                return (
                  <button
                    key={role.code}
                    type="button"
                    onClick={() => toggleTargetRole(role.code)}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                      selected
                        ? "border-[#0B3B82] bg-[#0B3B82] text-white shadow-xs"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-3.5 w-3.5 items-center justify-center rounded border",
                        selected
                          ? "border-white/50 bg-white/20 text-white"
                          : "border-slate-300 bg-white"
                      )}
                    >
                      {selected ? <Check className="h-2.5 w-2.5" /> : null}
                    </span>
                    <span>{role.label}</span>
                  </button>
                );
              })}
            </div>

            {form.formState.errors.targetRoles ? (
              <p className="text-xs font-medium text-red-600">
                {form.formState.errors.targetRoles.message}
              </p>
            ) : null}
          </div>

          {/* PEMILIH & PENGURUT SECTION */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Pilih Section yang Tampil di Survey Ini
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Centang Section dari Master Bank Pertanyaan, lalu atur urutan
                  tampilnya (Section 1 → Section 2 → dst.).
                </p>
              </div>
              <span className="rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B3B82] ring-1 ring-slate-200">
                {watchedSectionIds.length} Section · {selectedQuestionTotal}{" "}
                Pertanyaan
              </span>
            </div>

            {masterSectionsQuery.isPending ? (
              <p className="text-xs text-slate-400">Memuat Master Section...</p>
            ) : masterSections.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white p-4 text-center text-xs text-slate-500">
                Belum ada Master Section di Bank Pertanyaan.{" "}
                <Link
                  href="/survey/admin/questions"
                  onClick={() => setModalOpen(false)}
                  className="font-semibold text-[#0B3B82] hover:underline"
                >
                  Buat Section &amp; Pertanyaan dulu →
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {/* Daftar Master Section untuk dicentang */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                    Master Section Tersedia
                  </p>
                  <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                    {masterSections.map((sec) => {
                      const isChecked = watchedSectionIds.includes(sec.id);
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => toggleSection(sec.id)}
                          className={cn(
                            "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors",
                            isChecked
                              ? "border-[#0B3B82] bg-blue-50/70 text-[#0B3B82]"
                              : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={cn(
                                "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                                isChecked
                                  ? "border-[#0B3B82] bg-[#0B3B82] text-white"
                                  : "border-slate-300 bg-white"
                              )}
                            >
                              {isChecked ? (
                                <Check className="h-3 w-3" aria-hidden="true" />
                              ) : null}
                            </span>
                            <span className="truncate font-semibold">
                              {sec.name}
                            </span>
                            {sec.isKrsLoop ? (
                              <span className="shrink-0 rounded bg-indigo-100 px-1.5 py-0.5 text-[9px] font-bold text-indigo-700">
                                KRS
                              </span>
                            ) : null}
                          </div>
                          <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            {sec.questionCount} soal
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Urutan Section Terpilih */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                    Urutan Tampil di Responden
                  </p>
                  <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                    {watchedSectionIds.length === 0 ? (
                      <div className="flex h-28 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-white p-3 text-center text-[11px] text-slate-400">
                        <Layers
                          className="mb-1.5 h-4 w-4 text-slate-300"
                          aria-hidden="true"
                        />
                        Pilih minimal 1 Section di sebelah kiri.
                      </div>
                    ) : (
                      watchedSectionIds.map((catId, idx) => {
                        const sec = masterMap.get(catId);
                        if (!sec) return null;
                        return (
                          <div
                            key={catId}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#0B3B82] text-[10px] font-bold text-white">
                                {idx + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-slate-900">
                                  {sec.name}
                                </p>
                                <p className="text-[10px] text-slate-400">
                                  {sec.questionCount} pertanyaan
                                </p>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-0.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveSection(idx, -1)}
                                title="Naikkan urutan"
                                className="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-30"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === watchedSectionIds.length - 1}
                                onClick={() => moveSection(idx, 1)}
                                title="Turunkan urutan"
                                className="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-30"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleSection(catId)}
                                title="Hapus dari survey"
                                className="cursor-pointer rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* PILIH SKEMA KRS PORTAL KAMPUS (MUNCUL BILA ADA SECTION BERULANG PER KRS) */}
          {hasKrsLoopSelected || watchedSkemaKrsId ? (
            <div className="space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-indigo-950">
                    Skema KRS / Tahun Ajaran Portal Kampus (Wajib untuk Section
                    EDOM)
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    Menentukan semester KRS yang dipakai untuk mendeteksi daftar
                    Mata Kuliah &amp; Dosen tiap mahasiswa.
                  </p>
                </div>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-indigo-700 ring-1 ring-indigo-200">
                  {skemaKrsQuery.data?.source === "campus_api"
                    ? "Sinkron Portal Kampus"
                    : "Daftar Skema KRS"}
                </span>
              </div>

              <select
                aria-label="Pilih Skema KRS Portal Kampus"
                value={watchedSkemaKrsId ?? ""}
                onChange={(e) => {
                  const idVal = Number(e.target.value) || null;
                  const found = skemaKrsOptions.find((x) => x.id === idVal);
                  form.setValue("campusSkemaKrsId", idVal, {
                    shouldValidate: true,
                  });
                  form.setValue("campusSkemaKrsLabel", found?.label ?? "", {
                    shouldValidate: true,
                  });
                }}
                className="h-10 w-full rounded-lg border border-indigo-200 bg-white px-3 text-xs font-medium text-slate-800 focus:border-[#0B3B82] focus:outline-none"
              >
                <option value="">-- Pilih Skema KRS / Tahun Ajaran --</option>
                {skemaKrsOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <span>
                  {editingSurvey ? "Simpan Perubahan" : "Simpan Survey"}
                </span>
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL HAPUS SURVEY */}
      <Modal
        open={Boolean(deletingSurvey)}
        onClose={() => setDeletingSurvey(null)}
        title="Hapus Survey"
        maxWidthClassName="max-w-md"
      >
        <p className="text-sm text-slate-600">
          Yakin ingin menghapus survey{" "}
          <span className="font-semibold text-slate-900">
            {deletingSurvey?.title}
          </span>
          ? Master Section dan Bank Pertanyaan tidak ikut terhapus.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setDeletingSurvey(null)}
          >
            Batal
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={deleteMutation.isPending}
            onClick={() => {
              if (deletingSurvey) deleteMutation.mutate(deletingSurvey.id);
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
