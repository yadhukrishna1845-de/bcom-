import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { formatActivityDateTime } from "../../utils/dashboard/formatActivityDate";

export default function RecentActivity({ activities = [] }) {
  const recent = activities.slice(0, 8);

  return (
    <div className="corp-card p-6">
      <h3 className="type-card text-[#10122F] dark:text-white">
        Recent Learning Activity ({recent.length})
      </h3>

      {recent.length > 0 ? (
        <ul className="mt-4 divide-y divide-[#E8E8ED] text-[13px] dark:divide-[#080B35]">
          {recent.map((act) => (
            <li key={act.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div>
                <Link to={act.path || "/dashboard"} className="inline-flex items-center gap-1 font-bold text-[#10122F] hover:text-[#7957F5] hover:underline dark:text-white dark:hover:text-[#FFFFFF]">
                  {act.title} <ArrowUpRight className="h-3.5 w-3.5 text-[#626879]" />
                </Link>
                <p className="text-[11px] text-[#626879] dark:text-[#D4D7E5]">
                  {act.category} &bull; {act.status} &bull; {formatActivityDateTime(act.timestamp)}
                </p>
              </div>
              {act.score !== null && act.score !== undefined && (
                <span className="rounded-full bg-[#F7F8FC] px-2.5 py-1 text-[12px] font-bold tabular-nums text-[#7957F5] dark:bg-[#171D58] dark:text-[#15D4D9]">
                  {act.score}%
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-[#080B35]/12 p-6 text-center text-[13px] text-[#626879] dark:border-white/15 dark:text-[#D4D7E5]">
          No recorded activities yet. Complete a Practice Lab, Career Quiz, or Company Case Study to see your timeline.
        </div>
      )}
    </div>
  );
}
