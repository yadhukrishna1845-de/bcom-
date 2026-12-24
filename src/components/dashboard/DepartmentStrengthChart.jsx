import React, { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

export default function DepartmentStrengthChart({ strengthReport }) {
  const [chartType, setChartType] = useState("bar");
  const { departments = [], insight } = strengthReport || {};
  const hasAny = departments.some((d) => d.averageScore !== null);

  const chartData = departments.map((d) => ({
    name: d.shortName,
    averageScore: d.averageScore ?? 0,
    classification: d.classification
  }));

  return (
    <div className="corp-card min-w-0 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="type-card text-[#10122F] dark:text-white">Department Strength Analysis</h3>
          <p className="text-[12px] text-[#626879] dark:text-[#D4D7E5]">Strong (&ge;75%) &bull; Developing (50–74%) &bull; Needs Practice (&lt;50%)</p>
        </div>
        <div className="flex gap-1.5 text-[12px]">
          <button
            type="button"
            onClick={() => setChartType("bar")}
            className={`min-h-[38px] rounded-lg px-3.5 py-1.5 font-semibold transition ${
              chartType === "bar"
                ? "bg-[#1A7DF0] text-white"
                : "border border-[#080B35]/12 text-[#10122F] dark:border-white/15 dark:text-white"
            }`}
          >
            Bar
          </button>
          <button
            type="button"
            onClick={() => setChartType("radar")}
            className={`min-h-[38px] rounded-lg px-3.5 py-1.5 font-semibold transition ${
              chartType === "radar"
                ? "bg-[#1A7DF0] text-white"
                : "border border-[#080B35]/12 text-[#10122F] dark:border-white/15 dark:text-white"
            }`}
          >
            Radar
          </button>
        </div>
      </div>

      {hasAny ? (
        <>
          <div className="mt-4 h-52 w-full min-w-0 sm:h-56">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === "radar" ? (
                <RadarChart data={chartData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9 }} />
                  <Radar name="Avg Score %" dataKey="averageScore" stroke="#7957F5" fill="#15D4D9" fillOpacity={0.32} />
                  <Tooltip />
                </RadarChart>
              ) : (
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => [`${v}%`, "Avg Score"]} />
                  <Bar dataKey="averageScore" name="Avg Score %" fill="#1A7DF0" radius={[8, 8, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
          <p className="mt-3 rounded-xl border border-[#15D4D9]/20 bg-[#F7F8FC] p-3.5 text-[13px] font-medium text-[#10122F] dark:border-white/15 dark:bg-[#171D58] dark:text-white">
            {insight}
          </p>
        </>
      ) : (
        <div className="mt-4 grid h-52 place-items-center rounded-xl border border-dashed border-[#080B35]/12 p-6 text-center text-[13px] text-[#626879] dark:border-white/15 dark:text-[#D4D7E5]">
          Not enough learning activity to assess department strengths yet.
        </div>
      )}
    </div>
  );
}
