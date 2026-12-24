import React from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatINR, formatSalaryRange } from "../utils/salaryFormatter";

export default function SalaryCard({ salaryBands, accentHex = "#7957F5" }) {
  if (!salaryBands) return null;

  const bands = [
    { key: "fresher", ...salaryBands.fresher },
    { key: "intermediate", ...salaryBands.intermediate },
    { key: "experienced", ...salaryBands.experienced },
    { key: "senior", ...salaryBands.senior }
  ];

  const chartData = bands.map((b) => ({
    level: b.label.split(" ")[0],
    minLPA: Number((b.min / 100000).toFixed(1)),
    maxLPA: Number((b.max / 100000).toFixed(1))
  }));

  return (
    <div className="corp-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="type-card text-[#10122F] dark:text-white">
          Indicative Salary Bands (INR / Annum)
        </h3>
        <span className="rounded-full border border-[#080B35]/15 bg-[#F7F8FC] px-3 py-0.5 text-[11px] font-bold text-[#7957F5] dark:bg-[#171D58] dark:text-[#D4D7E5]">
          Sample Data — Indicative Only
        </span>
      </div>
      <p className="mt-1.5 text-[13px] text-[#626879] dark:text-[#D4D7E5]">
        {salaryBands.note || "Actual salaries vary by city, employer size, qualifications, and performance."}
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {bands.map((b) => (
          <div
            key={b.key}
            className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-4 dark:border-white/15 dark:bg-[#080B35]"
          >
            <p className="text-[12px] font-semibold text-[#626879] dark:text-[#D4D7E5]">{b.label}</p>
            <p className="mt-1.5 font-display text-lg font-extrabold tabular-nums text-[#10122F] dark:text-white">
              {formatSalaryRange(b)}
            </p>
            <p className="mt-0.5 text-[11px] tabular-nums text-[#626879] dark:text-[#D4D7E5]">
              {formatINR(b.min)} – {formatINR(b.max)}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8E8ED" opacity={0.35} />
            <XAxis dataKey="level" tick={{ fontSize: 12, fill: "#080B35" }} />
            <YAxis tick={{ fontSize: 12, fill: "#080B35" }} unit="L" />
            <Tooltip formatter={(val) => [`₹${val} LPA`, ""]} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="minLPA" name="Min (LPA)" fill="#080B35" radius={[6, 6, 0, 0]} />
            <Bar dataKey="maxLPA" name="Max (LPA)" fill={accentHex} radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
