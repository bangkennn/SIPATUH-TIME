import ExcelJS from "exceljs";
import type {
  QuestionChartPoint,
  SurveyAnalyticsReport,
} from "@/services/survey.service";

export type SurveyChartType = "bar" | "pie" | "donut" | "line";

const CHART_PALETTE = [
  "#0B3B82",
  "#2563EB",
  "#0EA5E9",
  "#10B981",
  "#F59E0B",
  "#6366F1",
  "#EC4899",
  "#64748B",
];

function renderChartToPngBase64(
  title: string,
  points: QuestionChartPoint[],
  chartType: SurveyChartType
): string {
  const width = 760;
  const height = 360;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // Background putih bersih + border halus
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "#E2E8F0";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);

  // Judul chart
  ctx.fillStyle = "#0F172A";
  ctx.font = "bold 16px sans-serif";
  const truncatedTitle = title.length > 76 ? `${title.slice(0, 73)}...` : title;
  ctx.fillText(truncatedTitle, 24, 34);

  const safePoints = points.length > 0 ? points : [{ label: "Belum ada data", count: 0 }];
  const total = safePoints.reduce((acc, p) => acc + p.count, 0);
  const maxVal = Math.max(1, ...safePoints.map((p) => p.count));

  if (chartType === "pie" || chartType === "donut") {
    const cx = 210;
    const cy = 205;
    const radius = 115;
    let startAngle = -Math.PI / 2;

    if (total === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#E2E8F0";
      ctx.fill();
    } else {
      safePoints.forEach((pt, idx) => {
        const sliceAngle = (pt.count / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, startAngle, startAngle + sliceAngle);
        ctx.closePath();
        ctx.fillStyle = CHART_PALETTE[idx % CHART_PALETTE.length];
        ctx.fill();
        startAngle += sliceAngle;
      });
    }

    if (chartType === "donut") {
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.56, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.fillStyle = "#0B3B82";
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(total), cx, cy + 4);
      ctx.fillStyle = "#64748B";
      ctx.font = "11px sans-serif";
      ctx.fillText("Responden", cx, cy + 20);
      ctx.textAlign = "left";
    }

    // Legend di kanan
    const legendX = 370;
    let legendY = 95;
    ctx.font = "13px sans-serif";
    safePoints.slice(0, 8).forEach((pt, idx) => {
      const pct = total > 0 ? Math.round((pt.count / total) * 100) : 0;
      ctx.fillStyle = CHART_PALETTE[idx % CHART_PALETTE.length];
      ctx.fillRect(legendX, legendY - 10, 12, 12);
      ctx.fillStyle = "#334155";
      const lbl = pt.label.length > 26 ? `${pt.label.slice(0, 23)}...` : pt.label;
      ctx.fillText(`${lbl} (${pt.count} / ${pct}%)`, legendX + 20, legendY);
      legendY += 28;
    });
  } else {
    // Bar atau Line Chart
    const padLeft = 56;
    const padRight = 32;
    const padTop = 64;
    const padBottom = 68;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    // Grid horizontal
    ctx.strokeStyle = "#E2E8F0";
    ctx.lineWidth = 1;
    ctx.fillStyle = "#64748B";
    ctx.font = "11px sans-serif";
    for (let i = 0; i <= 4; i++) {
      const y = padTop + plotH - (plotH * i) / 4;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + plotW, y);
      ctx.stroke();
      const tickVal = Math.round((maxVal * i) / 4);
      ctx.fillText(String(tickVal), 20, y + 4);
    }

    const stepX = plotW / safePoints.length;

    if (chartType === "bar") {
      const barW = Math.min(54, stepX * 0.56);
      safePoints.forEach((pt, idx) => {
        const barH = (pt.count / maxVal) * plotH;
        const x = padLeft + idx * stepX + (stepX - barW) / 2;
        const y = padTop + plotH - barH;
        ctx.fillStyle = CHART_PALETTE[idx % CHART_PALETTE.length];
        ctx.fillRect(x, y, barW, barH);

        ctx.fillStyle = "#0F172A";
        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(String(pt.count), x + barW / 2, Math.max(padTop + 12, y - 6));

        ctx.fillStyle = "#475569";
        ctx.font = "11px sans-serif";
        const shortLbl =
          pt.label.length > 14 ? `${pt.label.slice(0, 12)}..` : pt.label;
        ctx.fillText(shortLbl, x + barW / 2, padTop + plotH + 22);
      });
      ctx.textAlign = "left";
    } else {
      // Line chart
      ctx.strokeStyle = "#0B3B82";
      ctx.lineWidth = 3;
      ctx.beginPath();
      const coords = safePoints.map((pt, idx) => {
        const x = padLeft + idx * stepX + stepX / 2;
        const y = padTop + plotH - (pt.count / maxVal) * plotH;
        return { x, y, pt };
      });
      coords.forEach((c, idx) => {
        if (idx === 0) ctx.moveTo(c.x, c.y);
        else ctx.lineTo(c.x, c.y);
      });
      ctx.stroke();

      coords.forEach((c) => {
        ctx.beginPath();
        ctx.arc(c.x, c.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#0B3B82";
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = "#0F172A";
        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(String(c.pt.count), c.x, Math.max(padTop + 12, c.y - 10));

        ctx.fillStyle = "#475569";
        ctx.font = "11px sans-serif";
        const shortLbl =
          c.pt.label.length > 14 ? `${c.pt.label.slice(0, 12)}..` : c.pt.label;
        ctx.fillText(shortLbl, c.x, padTop + plotH + 22);
      });
      ctx.textAlign = "left";
    }
  }

  return canvas.toDataURL("image/png");
}

function styleHeaderRow(row: ExcelJS.Row) {
  row.height = 24;
  row.eachCell((cell) => {
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0B3B82" },
    };
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: "FFCBD5E1" } },
      bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
      left: { style: "thin", color: { argb: "FFCBD5E1" } },
      right: { style: "thin", color: { argb: "FFCBD5E1" } },
    };
  });
}

function styleDataRow(row: ExcelJS.Row, zebra: boolean) {
  row.eachCell((cell) => {
    if (zebra) {
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFF8FAFC" },
      };
    }
    cell.font = { size: 10, color: { argb: "FF1E293B" } };
    cell.alignment = { vertical: "middle", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: "FFE2E8F0" } },
      bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
      left: { style: "thin", color: { argb: "FFE2E8F0" } },
      right: { style: "thin", color: { argb: "FFE2E8F0" } },
    };
  });
}

export async function exportSurveyReportToExcel(
  report: SurveyAnalyticsReport,
  chartType: SurveyChartType
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SIPATUH STMIK TIME";
  workbook.created = new Date();

  // --- SHEET 1: RINGKASAN & GRAFIK CHART ---
  const summarySheet = workbook.addWorksheet("Ringkasan & Grafik", {
    views: [{ showGridLines: true }],
  });
  summarySheet.columns = [
    { width: 28 },
    { width: 24 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
  ];

  const titleCell = summarySheet.getCell("A1");
  titleCell.value = "LAPORAN HASIL SURVEY — SIPATUH STMIK TIME";
  titleCell.font = { bold: true, size: 14, color: { argb: "FF0B3B82" } };
  summarySheet.mergeCells("A1:F1");

  const subCell = summarySheet.getCell("A2");
  subCell.value = `Diekspor pada: ${new Date().toLocaleString("id-ID")} | Tipe Grafik: ${chartType.toUpperCase()}`;
  subCell.font = { size: 10, color: { argb: "FF64748B" } };
  summarySheet.mergeCells("A2:F2");

  const kpiHeader = summarySheet.addRow([
    "Total Responden",
    "Survey Dipublikasikan",
    "Total Pertanyaan",
  ]);
  styleHeaderRow(kpiHeader);
  const kpiVals = summarySheet.addRow([
    report.summary.totalResponses,
    report.summary.publishedSurveys,
    report.summary.totalQuestions,
  ]);
  styleDataRow(kpiVals, false);

  let nextImageRow = 6;

  // Grafik 1: Responden per Survey
  const surveyChartBase64 = renderChartToPngBase64(
    "Distribusi Responden per Survey",
    report.summary.bySurvey.map((s) => ({ label: s.label, count: s.count })),
    chartType
  );
  if (surveyChartBase64) {
    const imgId = workbook.addImage({
      base64: surveyChartBase64,
      extension: "png",
    });
    summarySheet.addImage(imgId, {
      tl: { col: 0, row: nextImageRow },
      ext: { width: 640, height: 300 },
    });
    nextImageRow += 17;
  }

  // Grafik 2: Responden per Role
  const roleChartBase64 = renderChartToPngBase64(
    "Distribusi Responden per Role",
    report.summary.byRole,
    chartType
  );
  if (roleChartBase64) {
    const imgId = workbook.addImage({
      base64: roleChartBase64,
      extension: "png",
    });
    summarySheet.addImage(imgId, {
      tl: { col: 0, row: nextImageRow },
      ext: { width: 640, height: 300 },
    });
    nextImageRow += 17;
  }

  // Grafik 3 (Jika ada data EDOM): Rata-Rata Skor per Dosen
  if (report.dosenSummary.length > 0) {
    const dosenChartBase64 = renderChartToPngBase64(
      "Rata-Rata Skor EDOM per Dosen",
      report.dosenSummary.map((d) => ({
        label: d.dosenName,
        count: d.averageScore ?? 0,
      })),
      "bar"
    );
    if (dosenChartBase64) {
      const imgId = workbook.addImage({
        base64: dosenChartBase64,
        extension: "png",
      });
      summarySheet.addImage(imgId, {
        tl: { col: 0, row: nextImageRow },
        ext: { width: 640, height: 300 },
      });
      nextImageRow += 17;
    }
  }

  // Grafik per pertanyaan (maks 15 pertanyaan ber-chart agar workbook tetap ringan & rapi)
  const chartableQuestions = report.questionAnalytics.filter(
    (q) => q.questionType !== "short_text" && q.questionType !== "long_text"
  );
  for (const q of chartableQuestions.slice(0, 15)) {
    const qBase64 = renderChartToPngBase64(
      `[${q.categoryName}] ${q.questionText}`,
      q.distribution,
      chartType
    );
    if (qBase64) {
      const imgId = workbook.addImage({ base64: qBase64, extension: "png" });
      summarySheet.addImage(imgId, {
        tl: { col: 0, row: nextImageRow },
        ext: { width: 640, height: 300 },
      });
      nextImageRow += 17;
    }
  }

  // --- SHEET 2: REKAP PER PERTANYAAN ---
  const statsSheet = workbook.addWorksheet("Rekap Per Pertanyaan", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  statsSheet.columns = [
    { header: "No", key: "no", width: 6 },
    { header: "ID Soal", key: "questionId", width: 10 },
    { header: "Survey", key: "survey", width: 26 },
    { header: "Section / Kategori", key: "category", width: 22 },
    { header: "Pertanyaan", key: "question", width: 46 },
    { header: "Tipe", key: "type", width: 16 },
    { header: "Total Jawaban", key: "total", width: 14 },
    { header: "Rata-rata Skor", key: "avg", width: 15 },
    { header: "Distribusi Jawaban", key: "dist", width: 44 },
  ];
  styleHeaderRow(statsSheet.getRow(1));

  report.questionAnalytics.forEach((q, idx) => {
    const distText =
      q.questionType === "short_text" || q.questionType === "long_text"
        ? q.sampleTexts.slice(0, 3).join(" | ") || "-"
        : q.distribution.map((d) => `${d.label}: ${d.count}`).join(", ");
    const row = statsSheet.addRow({
      no: idx + 1,
      questionId: q.questionId,
      survey: q.surveyTitle,
      category: q.categoryName,
      question: q.questionText,
      type: q.questionType,
      total: q.totalAnswers,
      avg: q.averageScore !== null ? q.averageScore : "-",
      dist: distText,
    });
    styleDataRow(row, idx % 2 === 1);
  });

  // --- SHEET 2B (OPSIONAL): REKAP EDOM PER DOSEN ---
  if (report.dosenSummary.length > 0) {
    const dosenSheet = workbook.addWorksheet("Rekap EDOM per Dosen", {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    dosenSheet.columns = [
      { header: "No", key: "no", width: 6 },
      { header: "ID Dosen", key: "dosenId", width: 12 },
      { header: "Nama Dosen", key: "dosenName", width: 38 },
      { header: "Mata Kuliah & Kelas", key: "courses", width: 44 },
      { header: "Total Jawaban Masuk", key: "totalAnswers", width: 20 },
      { header: "Rata-Rata Skor", key: "averageScore", width: 16 },
    ];
    styleHeaderRow(dosenSheet.getRow(1));

    report.dosenSummary.forEach((d, idx) => {
      const row = dosenSheet.addRow({
        no: idx + 1,
        dosenId: d.dosenId,
        dosenName: d.dosenName,
        courses: d.courses.join("; ") || "-",
        totalAnswers: d.totalAnswers,
        averageScore: d.averageScore !== null ? d.averageScore : "-",
      });
      styleDataRow(row, idx % 2 === 1);
    });
  }

  // --- SHEET 3: RECORD RESPONDEN ---
  const recSheet = workbook.addWorksheet("Record Responden", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  recSheet.columns = [
    { header: "No", key: "no", width: 6 },
    { header: "Waktu Submit", key: "submittedAt", width: 22 },
    { header: "Nama Responden", key: "name", width: 28 },
    { header: "Username / Akun", key: "username", width: 20 },
    { header: "Role", key: "role", width: 16 },
    { header: "Judul Survey", key: "survey", width: 30 },
    { header: "Jumlah Jawaban", key: "count", width: 16 },
  ];
  styleHeaderRow(recSheet.getRow(1));

  report.records.forEach((rec, idx) => {
    const row = recSheet.addRow({
      no: idx + 1,
      submittedAt: new Date(rec.submittedAt).toLocaleString("id-ID"),
      name: rec.respondentName,
      username: rec.respondentUsername,
      role: rec.respondentRole,
      survey: rec.surveyTitle,
      count: rec.answerCount,
    });
    styleDataRow(row, idx % 2 === 1);
  });

  // --- SHEET 4: DETAIL JAWABAN FLAT (SIAP PIVOT: ID RECORD, ID SOAL, ID DOSEN, NILAI) ---
  if (report.flatAnswers.length > 0) {
    const flatSheet = workbook.addWorksheet("Detail Jawaban (Flat)", {
      views: [{ state: "frozen", ySplit: 1 }],
    });
    flatSheet.columns = [
      { header: "ID Record", key: "responseId", width: 11 },
      { header: "Username / NIM", key: "username", width: 16 },
      { header: "Nama Responden", key: "name", width: 24 },
      { header: "Role", key: "role", width: 14 },
      { header: "ID Soal", key: "questionId", width: 10 },
      { header: "Section", key: "section", width: 22 },
      { header: "Pertanyaan", key: "question", width: 40 },
      { header: "ID Dosen", key: "dosenId", width: 11 },
      { header: "Nama Dosen", key: "dosenName", width: 32 },
      { header: "ID MK", key: "mkId", width: 10 },
      { header: "Mata Kuliah", key: "mkName", width: 32 },
      { header: "Kelas", key: "kelas", width: 12 },
      { header: "Nilai", key: "numeric", width: 10 },
      { header: "Jawaban", key: "answer", width: 26 },
      { header: "Waktu Submit", key: "submittedAt", width: 20 },
    ];
    styleHeaderRow(flatSheet.getRow(1));

    report.flatAnswers.forEach((item, idx) => {
      const row = flatSheet.addRow({
        responseId: item.responseId,
        username: item.respondentUsername,
        name: item.respondentName,
        role: item.respondentRole,
        questionId: item.questionId,
        section: item.categoryName,
        question: item.questionText,
        dosenId: item.targetDosenId ?? "-",
        dosenName: item.targetDosenName ?? "-",
        mkId: item.targetMataKuliahId ?? "-",
        mkName: item.targetMataKuliahName ?? "-",
        kelas: item.targetKelas ?? "-",
        numeric: item.answerNumeric !== null ? item.answerNumeric : "-",
        answer: item.answerDisplay,
        submittedAt: item.submittedAt
          ? new Date(item.submittedAt).toLocaleString("id-ID")
          : "-",
      });
      styleDataRow(row, idx % 2 === 1);
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  const dateStamp = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `Laporan-Survey-SIPATUH-${dateStamp}.xlsx`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
