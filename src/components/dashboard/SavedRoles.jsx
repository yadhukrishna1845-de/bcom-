import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Trash2 } from "lucide-react";

export default function SavedRoles({ savedRoles = [], onRemoveRole }) {
  return (
    <div className="corp-card p-6">
      <div className="flex items-center justify-between gap-2">
        <h3 className="type-card text-[#10122F] dark:text-white">
          Saved Career Roles ({savedRoles.length})
        </h3>
        <Link to="/career-finder?dept=all" className="text-[12px] font-bold text-[#7957F5] hover:underline dark:text-[#15D4D9]">
          Browse Roles &rarr;
        </Link>
      </div>

      {savedRoles.length > 0 ? (
        <div className="mt-4 space-y-2.5">
          {savedRoles.map((role) => (
            <div key={role.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-3.5 text-[13px] dark:border-white/15 dark:bg-[#080B35]">
              <div className="min-w-0">
                <Link to={`/roles/${role.id}`} className="font-bold text-[#10122F] hover:text-[#7957F5] hover:underline dark:text-white dark:hover:text-[#FFFFFF]">
                  {role.title}
                </Link>
                <p className="truncate text-[11px] text-[#626879] dark:text-[#D4D7E5]">
                  {(role.technicalSkills || []).slice(0, 3).join(" • ")}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Link to={`/roles/${role.id}`} className="rounded-lg border border-[#080B35]/12 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white">
                  Open <ArrowRight className="inline h-3 w-3" />
                </Link>
                <button
                  type="button"
                  onClick={() => onRemoveRole(role.id)}
                  aria-label={`Remove saved role ${role.title}`}
                  className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-[#080B35]/12 p-6 text-center text-[13px] text-[#626879] dark:border-white/15 dark:text-[#D4D7E5]">
          You haven&apos;t saved any career roles yet. Explore the{" "}
          <Link to="/career-finder" className="font-bold text-[#7957F5] underline dark:text-[#15D4D9]">Career Finder</Link>{" "}
          to bookmark matching B.Com roles here.
        </div>
      )}
    </div>
  );
}
