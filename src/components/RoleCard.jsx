import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useApp } from "../context/AppContext";
import { getDeptTheme } from "../utils/theme";
import { formatSalaryRange } from "../utils/salaryFormatter";

export default function RoleCard({ role, matchPct }) {
  const { state, toggleSaveRole } = useApp();
  const saved = state.savedRoleIds.includes(role.id);
  const theme = getDeptTheme(role.accent);

  return (
    <article className="corp-card corp-card-hover flex flex-col justify-between p-6 sm:p-7">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${theme.badge}`}>
            {role.departmentName}
          </span>
          <div className="flex items-center gap-1.5">
            {typeof matchPct === "number" && (
              <span className="rounded-full bg-[#F7F8FC] px-2.5 py-0.5 text-[11px] font-bold text-[#7957F5] dark:bg-[#171D58] dark:text-[#15D4D9]">
                {matchPct}% Match
              </span>
            )}
            <span className="rounded-lg bg-[#F7F8FC] px-2.5 py-0.5 text-[11px] font-semibold text-[#626879] dark:bg-[#171D58] dark:text-[#D4D7E5]">
              {role.careerLevel}
            </span>
          </div>
        </div>
        <h3 className="type-card mt-3.5 text-[#10122F] dark:text-white">{role.title}</h3>
        <p className="mt-2 text-[14px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
          {role.shortDescription}
        </p>
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {(role.technicalSkills || []).slice(0, 3).map((sk) => (
            <span
              key={sk}
              className="rounded-lg border border-[#080B35]/12 bg-[#F7F8FC] px-2.5 py-0.5 text-[11px] font-medium text-[#10122F] dark:border-white/15 dark:bg-[#080B35] dark:text-white"
            >
              {sk}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-5 border-t border-[#080B35]/12 pt-3.5 dark:border-white/15">
        <div className="flex items-center justify-between text-[12px] text-[#626879] dark:text-[#D4D7E5]">
          <span>
            Fresher:{" "}
            <strong className="tabular-nums text-[#10122F] dark:text-white">
              {formatSalaryRange(role.salaryBands?.fresher)}
            </strong>
          </span>
          <span>{role.workStyle}</span>
        </div>
        <div className="mt-3.5 flex gap-2">
          <Link
            to={`/roles/${role.id}`}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1A7DF0] px-4 py-2 text-[12px] font-semibold text-white transition hover:bg-[#7957F5]"
          >
            View Role Details
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => toggleSaveRole(role.id)}
            aria-pressed={saved}
            className={`inline-flex items-center gap-1 rounded-full border px-3.5 py-2 text-[12px] font-semibold transition ${
              saved
                ? "border-[#080B35]/12 bg-[#F7F8FC] text-[#7957F5] dark:border-[#15D4D9]/35 dark:bg-[#171D58] dark:text-[#D4D7E5]"
                : "border-[#080B35]/12 bg-white text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white dark:hover:bg-[#171D58]"
            }`}
          >
            {saved ? "Saved" : "Save"}
          </button>
        </div>
      </div>
    </article>
  );
}
