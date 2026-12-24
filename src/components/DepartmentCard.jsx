import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { getDeptTheme } from "../utils/theme";
import { getSourceMeta } from "../utils/dataHelpers";

export default function DepartmentCard({ dept }) {
  const theme = getDeptTheme(dept.accent);
  const srcMeta = getSourceMeta(dept.sourceLabel);

  return (
    <Link
      to={`/departments/${dept.id}`}
      className="corp-card corp-card-hover group flex flex-col justify-between p-6 sm:p-7"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${theme.badge}`}>
            <span className={`h-2 w-2 rounded-full ${theme.dot}`} />
            {dept.shortName}
          </span>
          <span className="text-[12px] font-semibold tabular-nums text-[#626879] dark:text-[#D4D7E5]">
            {dept.roleCount} Roles &bull; {dept.labCount} Labs
          </span>
        </div>
        <h3 className="type-card mt-3.5 text-[#10122F] transition group-hover:text-[#7957F5] dark:text-white dark:group-hover:text-[#8EA2B8]">
          {dept.name}
        </h3>
        <p className="mt-2 text-[14px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
          {dept.shortDescription}
        </p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {(dept.technicalSkills || []).slice(0, 3).map((sk) => (
            <span
              key={sk}
              className="rounded-lg border border-[#080B35]/12 bg-[#F7F8FC] px-2.5 py-0.5 text-[11px] font-medium text-[#10122F] dark:border-white/15 dark:bg-[#080B35] dark:text-white"
            >
              {sk}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#080B35]/12 pt-3.5 dark:border-white/15">
        <span className={`inline-flex items-center gap-1 text-[13px] font-bold ${theme.text}`}>
          Explore Department
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${srcMeta.badgeClass}`}>
          {srcMeta.text}
        </span>
      </div>
    </Link>
  );
}
