import React, { useState } from "react";
import { formatActivityDate } from "../../utils/dashboard/formatActivityDate";

export default function AchievementBadges({ badges = [], earnedCount = 0, totalCount = 19 }) {
  const [filter, setFilter] = useState("all");

  const visible = badges.filter((b) => {
    if (filter === "earned") return b.unlocked;
    if (filter === "locked") return !b.unlocked;
    return true;
  });

  return (
    <div className="corp-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="type-card text-[#10122F] dark:text-white">
            Achievement Badges ({earnedCount} / {totalCount} Earned)
          </h3>
          <p className="mt-0.5 text-[12px] text-[#626879] dark:text-[#D4D7E5]">
            Badges unlock automatically when verified milestones are achieved.
          </p>
        </div>
        <div className="flex gap-1.5 text-[12px]">
          {[
            { id: "all", label: `All (${totalCount})` },
            { id: "earned", label: `Earned (${earnedCount})` },
            { id: "locked", label: `Locked (${totalCount - earnedCount})` }
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-lg px-3 py-1 font-semibold transition ${
                filter === f.id
                  ? "bg-[#1A7DF0] text-white"
                  : "border border-[#080B35]/12 text-[#10122F] dark:border-white/15 dark:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-3.5 text-[12px] sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((b) => (
          <div
            key={b.id}
            className={`rounded-xl border p-4 transition ${
              b.unlocked
                ? "border-[#080B35]/15 bg-[#F7F8FC] dark:border-[#15D4D9]/35 dark:bg-[#171D58]"
                : "border-[#080B35]/12 bg-[#F7F8FC] opacity-85 dark:border-white/15 dark:bg-[#080B35]"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]">{b.category}</span>
                <h4 className="mt-0.5 text-[14px] font-bold text-[#10122F] dark:text-white">{b.name}</h4>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                  b.unlocked
                    ? "bg-[#1A7DF0]/20 text-[#7957F5] dark:text-[#D4D7E5]"
                    : "bg-[#E8E8ED]/70 text-[#626879] dark:bg-[#080B35] dark:text-[#D4D7E5]"
                }`}
              >
                {b.unlocked ? "Unlocked" : "Locked"}
              </span>
            </div>
            <p className="mt-1.5 text-[12.5px] text-[#626879] dark:text-[#D4D7E5]">{b.description}</p>
            <div className="mt-3">
              <div className="flex justify-between text-[11px] font-semibold text-[#626879] dark:text-[#D4D7E5]">
                <span>{b.condition}</span>
                <span className="tabular-nums text-[#10122F] dark:text-white">
                  {b.unlocked
                    ? b.unlockedAt
                      ? `Earned ${formatActivityDate(b.unlockedAt)}`
                      : "Unlocked"
                    : `${b.currentValue} / ${b.target}`}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E8E8ED] dark:bg-[#080B35]">
                <div
                  className={`h-full rounded-full ${b.unlocked ? "bg-[#1A7DF0]" : "bg-[#1A7DF0]"}`}
                  style={{ width: `${b.progressPct}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
