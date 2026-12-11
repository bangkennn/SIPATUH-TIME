"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Calendar,
  ChevronRight,
  CircleDot,
  Download,
  Eye,
  FileSpreadsheet,
  LineChart as LineChartIcon,
  Loader2,
  PieChart as PieChartIcon,
  Search,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { SurveyChartRenderer } from "@/components/survey/SurveyChartRenderer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { getApiErrorMessage } from "@/lib/axios";
import {
  exportSurveyReportToExcel,
  type SurveyChartType,
} from "@/lib/survey-excel";
import { cn } from "@/lib/utils";
import {
  getSurveyResponseDetailRequest,
  getSurveyResponsesReportRequest,
  listCampusSurveyRolesRequest,
  listSurveyCategoriesRequest,
  listSurveyFormsRequest,
  type SurveyForm,
} from "@/services/survey.service";

const CHART_TYPE_OPTIONS: Array<{
  value: SurveyChartType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { value: "bar", label: "Batang (Bar)", icon: BarChart3 },
  { value: "pie", label: "Lingkaran (Pie)", icon: PieChartIcon },
  { value: "donut", label: "Donat (Donut)", icon: CircleDot },
  { value: "line", label: "Garis (Line)", icon: LineChartIcon },
];

function extractSurveyYears(sf: SurveyForm): string[] {
  const years = new Set<string>();
  if (sf.periodLabel) {
    const matches = sf.periodLabel.match(/\b(20\d{2})\b/g);
    if (matches) {
      for (const y of matches) years.add(y);
    }
  }
  if (sf.createdAt) {
    const dt = new Date(sf.createdAt);
    if (!Number.isNaN(dt.getTime())) {
      years.add(String(dt.getFullYear()));
    }
  }
  return Array.from(years);
}

export function SurveyResponsesManager() {
  // --- STEP 1: PILIH SURVEY ---
  const [selectedSurveyId, setSelectedSurveyId] = React.useState<number | null>(
    null
  );
  const [surveySearch, setSurveySearch] = React.useState("");
  const [surveyYearFilter, setSurveyYearFilter] = React.useState("");
  const [surveyStatusFilter, setSurveyStatusFilter] = React.useState<
    "all" | "published" | "draft"
  >("all");

  // --- STEP 2: DETAIL HASIL SURVEY TERPILIH ---
  const [activeTab, setActiveTab] = React.useState<"charts" | "records">(
    "charts"
  );
  const [chartType, setChartType] = React.useState<SurveyChartType>("bar");
  const [filterCategoryId, setFilterCategoryId] = React.useState("");
  const [filterDosenId, setFilterDosenId] = React.useState("");
  const [filterRole, setFilterRole] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [selectedRecordId, setSelectedRecordId] = React.useState<number | null>(
    null
  );
  const [isExporting, setIsExporting] = React.useState(false);

  const surveysQuery = useQuery({
    queryKey: ["survey", "admin", "surveys"],
    queryFn: listSurveyFormsRequest,
  });

  const surveys = surveysQuery.data ?? [];
  const selectedSurvey =
    surveys.find((s) => s.id === selectedSurveyId) ?? null;

  const categoriesQuery = useQuery({
    queryKey: ["survey", "admin", "categories", selectedSurveyId],
    queryFn: () => listSurveyCategoriesRequest(selectedSurveyId ?? undefined),
    enabled: Boolean(selectedSurveyId),
  });

  const campusRolesQuery = useQuery({
    queryKey: ["survey", "admin", "roles"],
    queryFn: () => listCampusSurveyRolesRequest(),
    staleTime: 5 * 60 * 1000,
    enabled: Boolean(selectedSurveyId),
  });

  const reportQuery = useQuery({
    queryKey: [
      "survey",
      "admin",
      "responses",
      selectedSurveyId,
      filterCategoryId,
      filterDosenId,
      filterRole,
      search,
    ],
    queryFn: () =>
      getSurveyResponsesReportRequest({
        surveyId: selectedSurveyId ?? undefined,
        categoryId: filterCategoryId ? Number(filterCategoryId) : undefined,
        dosenId: filterDosenId ? Number(filterDosenId) : undefined,
        roleCode: filterRole || undefined,
        search: search.trim() || undefined,
      }),
    enabled: Boolean(selectedSurveyId),
  });

  const detailQuery = useQuery({
    queryKey: ["survey", "admin", "response-detail", selectedRecordId],
    queryFn: () => getSurveyResponseDetailRequest(selectedRecordId as number),
    enabled: Boolean(selectedRecordId),
  });

  // Opsi filter tahun unik dari seluruh survey (diurutkan terbaru dulu)
  const yearSet = new Set<string>();
  for (const sf of surveys) {
    for (const y of extractSurveyYears(sf)) {
      yearSet.add(y);
    }
  }
  const availableYears = Array.from(yearSet).sort((a, b) => b.localeCompare(a));

  const filteredSurveys = surveys.filter((sf) => {
    if (surveyStatusFilter === "published" && !sf.isPublished) return false;
    if (surveyStatusFilter === "draft" && sf.isPublished) return false;
    if (surveyYearFilter) {
      const years = extractSurveyYears(sf);
      if (!years.includes(surveyYearFilter)) return false;
    }
    const kw = surveySearch.trim().toLowerCase();
    if (!kw) return true;
    return (
      sf.title.toLowerCase().includes(kw) ||
      (sf.periodLabel ?? "").toLowerCase().includes(kw) ||
      (sf.semester ?? "").toLowerCase().includes(kw) ||
      (sf.description ?? "").toLowerCase().includes(kw) ||
      sf.sections.some((s) => s.name.toLowerCase().includes(kw))
    );
  });

  const handleSelectSurvey = (surveyId: number) => {
    setSelectedSurveyId(surveyId);
    setActiveTab("charts");
    setFilterCategoryId("");
    setFilterDosenId("");
    setFilterRole("");
    setSearch("");
    setSelectedRecordId(null);
  };

  const handleBackToList = () => {
    setSelectedSurveyId(null);
    setFilterCategoryId("");
    setFilterDosenId("");
    setFilterRole("");
    setSearch("");
    setSelectedRecordId(null);
  };

  const report = reportQuery.data;
  const sections = categoriesQuery.data ?? [];

  const roleFilterOptions = (() => {
    const countMap = new Map(
      (report?.summary.byRole ?? []).map((r) => [r.label.toLowerCase(), r.count])
    );
    const seen = new Map<
      string,
      { code: string; label: string; count: number }
    >();
    for (const cr of campusRolesQuery.data?.roles ?? []) {
      seen.set(cr.code, {
        code: cr.code,
        label: cr.label,
        count: countMap.get(cr.code) ?? 0,
      });
    }
    for (const r of report?.summary.byRole ?? []) {
      const code = r.label.toLowerCase();
      if (!seen.has(code)) {
        seen.set(code, { code, label: r.label, count: r.count });
      }
    }
    return Array.from(seen.values());
  })();

  const handleExportExcel = async () => {
    if (!report) return;
    setIsExporting(true);
    try {
      await exportSurveyReportToExcel(report, chartType);
      toast.success("Export Excel berhasil diunduh", {
        description: `File Excel untuk "${selectedSurvey?.title ?? "Survey"}" dilengkapi tabel rekap, record responden, dan grafik ${chartType.toUpperCase()}.`,
      });
    } catch {
      toast.error("Gagal mengekspor laporan Excel.");
    } finally {
      setIsExporting(false);
    }
  };

  // Kelompokkan detail jawaban per Section (+ Mata Kuliah & Dosen bila EDOM)
  const groupedDetailAnswers: Array<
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
  if (detailQuery.data) {
    const map = new Map<
      string,
      Array<{
        key: string;
        questionId: number;
        questionText: string;
        answerDisplay: string;
      }>
    >();
    for (const ans of detailQuery.data.answers) {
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
    groupedDetailAnswers.push(...map.entries());
  }

  // =====================================================================
  // STEP 1: PILIH SURVEY YANG INGIN DILIHAT HASILNYA (TABULASI FILAMENT)
  // =====================================================================
  if (!selectedSurvey) {
    return (
      <div className="w-full space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs font-medium text-slate-400"
            >
              <span>Hasil &amp; Laporan</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="text-slate-600">Hasil Responden</span>
            </nav>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Hasil Responden Survey
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Pilih survey yang ingin dilihat analitik grafik, record jawaban
              responden, dan laporan Excel-nya.
            </p>
          </div>
        </div>

        <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
          {/* Toolbar Filter Status + Tahun + Search */}
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-4 py-3.5 lg:flex-row lg:items-center sm:px-5">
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
                  onClick={() => setSurveyStatusFilter(item.value)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                    surveyStatusFilter === item.value
                      ? "bg-[#0B3B82] text-white"
                      : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70"
                  )}
                >
                  <span>{item.label}</span>
                  <span
                    className={cn(
                      "rounded px-1.5 py-0.5 text-[10px]",
                      surveyStatusFilter === item.value
                        ? "bg-white/20 text-white"
                        : "bg-white text-slate-600"
                    )}
                  >
                    {item.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex items-center">
                <Calendar
                  className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400"
                  aria-hidden="true"
                />
                <select
                  aria-label="Filter tahun survey"
                  value={surveyYearFilter}
                  onChange={(e) => setSurveyYearFilter(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-8 text-xs font-medium text-slate-700 focus:border-[#0B3B82] focus:outline-none sm:w-40"
                >
                  <option value="">Semua Tahun</option>
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>
                      Tahun {yr}
                    </option>
                  ))}
                </select>
              </div>

              <div className="w-full sm:w-64">
                <Input
                  type="search"
                  value={surveySearch}
                  onChange={(e) => setSurveySearch(e.target.value)}
                  placeholder="Cari judul, periode, section..."
                  leftIcon={<Search className="h-4 w-4" />}
                  className="h-9 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Tabel Daftar Survey */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="w-12 px-5 py-3">No</th>
                  <th className="px-4 py-3">Judul Survey &amp; Periode</th>
                  <th className="px-4 py-3 text-center">Section</th>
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
                        ? "Belum ada survey yang tersedia."
                        : "Tidak ada survey yang cocok dengan filter tahun atau kata kunci pencarian."}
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
                          <button
                            type="button"
                            onClick={() => handleSelectSurvey(sf.id)}
                            className="cursor-pointer text-left font-semibold text-slate-900 hover:text-[#0B3B82] hover:underline"
                          >
                            {sf.title}
                          </button>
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
                        {sf.sectionCount}
                      </td>
                      <td className="px-4 py-3.5 text-center font-medium text-slate-600">
                        {sf.questionCount}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold",
                            sf.responseCount > 0
                              ? "bg-blue-50 text-[#0B3B82]"
                              : "bg-slate-100 text-slate-500"
                          )}
                        >
                          <Users className="h-3 w-3" aria-hidden="true" />
                          {sf.responseCount}
                        </span>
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
                              sf.isPublished
                                ? "bg-emerald-500"
                                : "bg-slate-400"
                            )}
                          />
                          {sf.isPublished ? "Dipublikasikan" : "Draft"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleSelectSurvey(sf.id)}
                          className="h-8 px-3 text-xs"
                        >
                          <span>Lihat Hasil</span>
                          <ArrowRight
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </Button>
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
                {filteredSurveys.length}
              </span>{" "}
              dari {surveys.length} survey
            </span>
            <span>
              Klik &ldquo;Lihat Hasil&rdquo; untuk membuka grafik &amp; export
              Excel
            </span>
          </div>
        </section>
      </div>
    );
  }

  // =====================================================================
  // STEP 2: DETAIL ANALITIK, GRAFIK, RECORD & EXPORT EXCEL SURVEY TERPILIH
  // =====================================================================
  return (
    <div className="w-full space-y-5">
      {/* Header + Breadcrumb + Tombol Kembali & Export */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-400"
          >
            <span>Hasil &amp; Laporan</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <button
              type="button"
              onClick={handleBackToList}
              className="cursor-pointer text-slate-500 hover:text-[#0B3B82] hover:underline"
            >
              Hasil Responden
            </button>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="max-w-xs truncate font-semibold text-[#0B3B82]">
              {selectedSurvey.title}
            </span>
          </nav>

          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {selectedSurvey.title}
            </h1>
            {selectedSurvey.periodLabel || selectedSurvey.semester ? (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                {[selectedSurvey.periodLabel, selectedSurvey.semester]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            ) : null}
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                selectedSurvey.isPublished
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                  : "bg-slate-100 text-slate-600 ring-1 ring-slate-200/80"
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  selectedSurvey.isPublished ? "bg-emerald-500" : "bg-slate-400"
                )}
              />
              {selectedSurvey.isPublished ? "Dipublikasikan" : "Draft"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleBackToList}
            className="h-9 px-3.5"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Pilih Survey Lain</span>
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!report || isExporting}
            onClick={handleExportExcel}
            className="h-9 bg-emerald-700 px-4 hover:bg-emerald-800"
          >
            {isExporting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Menyiapkan Excel...</span>
              </>
            ) : (
              <>
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                <span>Export Excel + Chart</span>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            )}
          </Button>
        </div>
      </div>

      {/* KPI Ringkas Khusus Survey Terpilih */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200/80 bg-white px-5 py-4">
          <p className="text-xs font-semibold text-slate-500">
            Total Responden Survey Ini
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#0B3B82]">
            {report?.summary.totalResponses ?? selectedSurvey.responseCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-white px-5 py-4">
          <p className="text-xs font-semibold text-slate-500">
            Total Section / Bagian
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-emerald-700">
            {selectedSurvey.sectionCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-white px-5 py-4">
          <p className="text-xs font-semibold text-slate-500">
            Pertanyaan Terpantau
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {report?.summary.totalQuestions ?? selectedSurvey.questionCount}
          </p>
        </div>
      </div>

      {/* Tabs + Chart Switcher + Filter Section / Role / Search */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)] sm:p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("charts")}
              className={cn(
                "cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors",
                activeTab === "charts"
                  ? "bg-[#0B3B82] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
              )}
            >
              Grafik &amp; Analitik
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("records")}
              className={cn(
                "cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors",
                activeTab === "records"
                  ? "bg-[#0B3B82] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
              )}
            >
              Record Responden ({report?.records.length ?? 0})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1">
            {CHART_TYPE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setChartType(opt.value)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-all",
                    chartType === opt.value
                      ? "bg-white font-semibold text-[#0B3B82] shadow-2xs"
                      : "font-medium text-slate-600 hover:text-slate-900"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div
          className={cn(
            "mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4",
            (report?.dosenSummary.length ?? 0) > 0
              ? "sm:grid-cols-2 lg:grid-cols-4"
              : "sm:grid-cols-3"
          )}
        >
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau username responden..."
            leftIcon={<Search className="h-4 w-4" />}
            className="h-9 text-xs"
          />

          <select
            aria-label="Filter section"
            value={filterCategoryId}
            onChange={(e) => setFilterCategoryId(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#0B3B82] focus:outline-none"
          >
            <option value="">Semua Section / Kategori</option>
            {sections.map((sec, idx) => (
              <option key={sec.id} value={sec.id}>
                Section {idx + 1}: {sec.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter role responden"
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 focus:border-[#0B3B82] focus:outline-none"
          >
            <option value="">Semua Role Responden</option>
            {roleFilterOptions.map((r) => (
              <option key={r.code} value={r.code}>
                {r.label} ({r.count})
              </option>
            ))}
          </select>

          {(report?.dosenSummary.length ?? 0) > 0 ? (
            <select
              aria-label="Filter dosen EDOM"
              value={filterDosenId}
              onChange={(e) => setFilterDosenId(e.target.value)}
              className="h-9 rounded-lg border border-indigo-200 bg-indigo-50/30 px-3 text-xs font-medium text-indigo-900 focus:border-[#0B3B82] focus:outline-none"
            >
              <option value="">Semua Dosen (EDOM)</option>
              {(report?.dosenSummary ?? []).map((d) => (
                <option key={d.dosenId} value={d.dosenId}>
                  {d.dosenName} (ID #{d.dosenId})
                </option>
              ))}
            </select>
          ) : null}
        </div>
      </section>

      {reportQuery.isPending ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-400">
          Memuat data hasil responden...
        </div>
      ) : reportQuery.isError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-xs text-red-700">
          {getApiErrorMessage(reportQuery.error)}
        </div>
      ) : activeTab === "charts" ? (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200/80 bg-white p-5">
            <h2 className="text-sm font-bold text-slate-900">
              Sebaran Responden per Role Portal Kampus
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Distribusi responden yang mengisi &ldquo;{selectedSurvey.title}
              &rdquo; berdasarkan role masing-masing.
            </p>
            <div className="mt-4">
              <SurveyChartRenderer
                data={report?.summary.byRole ?? []}
                chartType={chartType}
              />
            </div>
          </div>

          {(report?.dosenSummary.length ?? 0) > 0 ? (
            <div className="rounded-xl border border-indigo-200/70 bg-white p-5">
              <h2 className="text-sm font-bold text-slate-900">
                Rekap Skor Rata-Rata EDOM per Dosen
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Perbandingan nilai rata-rata penilaian mahasiswa per dosen
                pengampu mata kuliah.
              </p>
              <div className="mt-4">
                <SurveyChartRenderer
                  data={(report?.dosenSummary ?? []).map((d) => ({
                    label: d.dosenName,
                    count: d.averageScore ?? 0,
                  }))}
                  chartType={chartType}
                />
              </div>
              <div className="mt-4 overflow-x-auto rounded-lg border border-slate-100">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase">
                      <th className="px-4 py-2.5">ID Dosen</th>
                      <th className="px-4 py-2.5">Nama Dosen</th>
                      <th className="px-4 py-2.5">Mata Kuliah</th>
                      <th className="px-4 py-2.5 text-center">Jawaban</th>
                      <th className="px-4 py-2.5 text-center">Rata-Rata</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(report?.dosenSummary ?? []).map((d) => (
                      <tr key={d.dosenId} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-semibold text-slate-500">
                          #{d.dosenId}
                        </td>
                        <td className="px-4 py-2.5 font-semibold text-slate-900">
                          {d.dosenName}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">
                          {d.courses.join(", ") || "-"}
                        </td>
                        <td className="px-4 py-2.5 text-center text-slate-600">
                          {d.totalAnswers}
                        </td>
                        <td className="px-4 py-2.5 text-center font-bold text-[#0B3B82]">
                          {d.averageScore !== null ? d.averageScore : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900">
              Grafik Distribusi Jawaban per Pertanyaan
            </h2>
            {(report?.questionAnalytics ?? []).length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-white p-10 text-center text-xs text-slate-400">
                Belum ada pertanyaan atau hasil jawaban yang cocok dengan
                filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {(report?.questionAnalytics ?? []).map((q, idx) => (
                  <div
                    key={q.questionId}
                    className="rounded-xl border border-slate-200/80 bg-white p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#0B3B82]">
                          {q.categoryName}
                        </span>
                        <h3 className="mt-1.5 text-sm font-semibold text-slate-900">
                          {idx + 1}. {q.questionText}
                        </h3>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[11px] font-semibold text-slate-500">
                          {q.totalAnswers} jawaban
                        </p>
                        {q.averageScore !== null ? (
                          <p className="mt-0.5 text-xs font-bold text-[#0B3B82]">
                            Rata-rata: {q.averageScore}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-4">
                      {q.questionType === "short_text" ||
                      q.questionType === "long_text" ? (
                        <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                          {q.sampleTexts.length === 0 ? (
                            <p className="text-xs text-slate-400">
                              Belum ada masukan teks.
                            </p>
                          ) : (
                            q.sampleTexts.map((txt, i) => (
                              <p
                                key={i}
                                className="rounded-lg bg-white p-2.5 text-xs text-slate-700 shadow-2xs"
                              >
                                &ldquo;{txt}&rdquo;
                              </p>
                            ))
                          )}
                        </div>
                      ) : (
                        <SurveyChartRenderer
                          data={q.distribution}
                          chartType={chartType}
                          height={230}
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="w-12 px-5 py-3">No</th>
                  <th className="px-4 py-3">Responden</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3 text-center">Total Jawaban</th>
                  <th className="px-4 py-3">Waktu Submit</th>
                  <th className="px-5 py-3 text-right">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(report?.records ?? []).length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-12 text-center text-slate-400"
                    >
                      Belum ada record responden pada survey ini.
                    </td>
                  </tr>
                ) : (
                  (report?.records ?? []).map((rec, idx) => (
                    <tr key={rec.id} className="hover:bg-slate-50/80">
                      <td className="px-5 py-3.5 text-slate-400">{idx + 1}</td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {rec.respondentName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {rec.respondentUsername}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0B3B82]">
                          <Users className="h-3 w-3" aria-hidden="true" />
                          {rec.respondentRole}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-slate-700">
                        {rec.answerCount}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {new Date(rec.submittedAt).toLocaleString("id-ID")}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedRecordId(rec.id)}
                          className="h-8 px-3 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Lihat Jawaban</span>
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* MODAL DETAIL RECORD PER SECTION */}
      <Modal
        open={Boolean(selectedRecordId)}
        onClose={() => setSelectedRecordId(null)}
        title="Detail Record Jawaban Responden"
        description={
          detailQuery.data
            ? `${detailQuery.data.respondentName} (${detailQuery.data.respondentRole}) • ${detailQuery.data.surveyTitle}`
            : "Memuat detail jawaban..."
        }
        maxWidthClassName="max-w-2xl"
      >
        {detailQuery.isPending ? (
          <p className="py-6 text-center text-xs text-slate-400">
            Memuat jawaban responden...
          </p>
        ) : detailQuery.isError ? (
          <p className="py-6 text-center text-xs text-red-600">
            {getApiErrorMessage(detailQuery.error)}
          </p>
        ) : detailQuery.data ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
              Dikirim pada:{" "}
              <span className="font-semibold text-slate-900">
                {new Date(detailQuery.data.submittedAt).toLocaleString("id-ID")}
              </span>
            </div>

            {groupedDetailAnswers.map(([sectionName, sectionAnswers], sIdx) => (
              <div key={sectionName} className="space-y-2.5">
                <p className="text-xs font-bold tracking-wide text-[#0B3B82] uppercase">
                  Section {sIdx + 1}: {sectionName}
                </p>
                {sectionAnswers.map((ans, idx) => (
                  <div
                    key={ans.key}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <p className="text-xs font-semibold text-slate-900">
                      {idx + 1}. {ans.questionText}{" "}
                      <span className="font-normal text-slate-400">
                        (ID Soal #{ans.questionId})
                      </span>
                    </p>
                    <p className="mt-2 rounded-lg bg-blue-50/70 px-3 py-2 text-xs font-semibold text-[#0B3B82]">
                      Jawaban: {ans.answerDisplay}
                    </p>
                  </div>
                ))}
              </div>
            ))}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
