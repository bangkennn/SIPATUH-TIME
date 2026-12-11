"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SurveyChartType } from "@/lib/survey-excel";
import type { QuestionChartPoint } from "@/services/survey.service";

const COLORS = [
  "#0B3B82",
  "#2563EB",
  "#0EA5E9",
  "#10B981",
  "#F59E0B",
  "#6366F1",
  "#EC4899",
  "#64748B",
];

interface SurveyChartRendererProps {
  data: QuestionChartPoint[];
  chartType: SurveyChartType;
  height?: number;
}

export function SurveyChartRenderer({
  data,
  chartType,
  height = 260,
}: SurveyChartRendererProps) {
  const total = data.reduce((sum, d) => sum + d.count, 0);

  if (data.length === 0 || total === 0) {
    return (
      <div
        style={{ height }}
        className="flex items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-xs text-slate-400"
      >
        Belum ada data jawaban untuk ditampilkan pada grafik.
      </div>
    );
  }

  if (chartType === "pie" || chartType === "donut") {
    return (
      <div style={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={chartType === "donut" ? 54 : 0}
              outerRadius={88}
              paddingAngle={chartType === "donut" ? 2 : 0}
            >
              {data.map((entry, idx) => (
                <Cell
                  key={`${entry.label}-${idx}`}
                  fill={COLORS[idx % COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (chartType === "line") {
    return (
      <div style={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 10, right: 18, left: -12, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#475569" }} />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: "#475569" }}
            />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="count"
              name="Jumlah"
              stroke="#0B3B82"
              strokeWidth={2.5}
              dot={{ r: 4, fill: "#0B3B82" }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 18, left: -12, bottom: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#475569" }} />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: "#475569" }}
          />
          <Tooltip />
          <Bar dataKey="count" name="Jumlah" radius={[6, 6, 0, 0]} maxBarSize={48}>
            {data.map((entry, idx) => (
              <Cell
                key={`${entry.label}-${idx}`}
                fill={COLORS[idx % COLORS.length]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
