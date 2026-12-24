import React, { useMemo } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { filterRecordsByRangeAndCategory } from "../../utils/dashboard/calculateAverageScore";
import { CORE_DEPARTMENTS } from "../../utils/dashboard/calculateDepartmentStrength";
import { formatActivityDate } from "../../utils/dashboard/formatActivityDate";

export default function ScoreTrendChart({
  scoreRecords = [],
  dateRange = "all",
  category = "all",
  onDateRangeChange,
  onCategoryChange
}) {
  const filtered = useMemo(
    () => filterRecordsByRangeAndCategory(scoreRecords, dateRange, category),
    [scoreRecords, dateRange, category]
  );

  const chartData = useMemo(() => {
    let runningSum = 0;
    return filtered.map((r, idx) => {
      runningSum += r.score;
      return {
        idx: idx + 1,
        dateLabel: formatActivityDate(r.dateIso),
        labName: r.labName,
        score: r.score,
        avgToDate: Math.round(runningSum / (idx + 1))
      };
    });
  }, [filtered]);

  return (
    <div className="corp-card min-w-0 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="type-card text-[#10122F] dark:text-white">Score Trend Over Time</h3>
          <p className="text-[12px] text-[#626879] dark:text-[#D4D7E5]">Chronological real attempt scores (0–100 scale)</p>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 text-[12px] sm:flex sm:w-auto sm:flex-wrap">
          <select
            aria-label="Filter trend date range"
            value={dateRange}
            onChange={(e) => onDateRangeChange(e.target.value)}
            className="corp-input w-full px-2.5 py-2 sm:w-auto"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="all">All time</option>
          </select>
          <select
            aria-label="Filter trend department"
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="corp-input w-full px-2.5 py-2 sm:w-auto"
          >
            <option value="all">All Departments</option>
            {CORE_DEPARTMENTS.map((d) => (
              <option key={d.id} value={d.id}>{d.shortName}</option>
            ))}
          </select>
        </div>
      </div>

      {chartData.length > 0 ? (
        <div className="mt-4 h-56 w-full min-w-0 sm:h-60">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="dateLabel" tick={{ fontSize: 10 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip
                formatter={(val, name) => [`${val}%`, name === "score" ? "Attempt Score" : "Running Average"]}
                labelFormatter={(lbl, payload) => payload?.[0]?.payload?.labName ? `${lbl} — ${payload[0].payload.labName}` : lbl}
              />
              <Line type="monotone" dataKey="score" name="Attempt Score" stroke="#15D4D9" strokeWidth={2.8} />
              <Line type="monotone" dataKey="avgToDate" name="Running Avg" stroke="#7957F5" strokeDasharray="4 4" strokeWidth={2.2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="mt-4 grid h-52 place-items-center rounded-xl border border-dashed border-[#080B35]/12 p-6 text-center text-[13px] text-[#626879] dark:border-white/15 dark:text-[#D4D7E5]">
          Your performance chart will appear after you complete your first scored lab matching this filter.
        </div>
      )}
    </div>
  );
}
