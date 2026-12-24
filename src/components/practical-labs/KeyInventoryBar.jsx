import React from "react";
import { CheckCircle2, Lock, RotateCcw, Unlock } from "lucide-react";

export default function KeyInventoryBar({
  statsByTier,
  state,
  onOpenReset
}) {
  const beg = statsByTier.beginner || { completed: 0, total: 6, pct: 0, isComplete: false };
  const int = statsByTier.intermediate || { completed: 0, total: 6, pct: 0, isComplete: false };
  const adv = statsByTier.advanced || { completed: 0, total: 6, pct: 0, isComplete: false };

  const intUnlocked = Boolean(state?.unlockedLevels?.intermediate);
  const advUnlocked = Boolean(state?.unlockedLevels?.advanced);

  const items = [
    {
      id: "beginner",
      label: "Level 1 • Beginner",
      statusText: beg.isComplete ? "Completed" : "Available",
      statusTone: beg.isComplete
        ? "bg-[#7BF2C0]/40 text-[#080B35] border-[#7BF2C0] dark:bg-[#7BF2C0]/20 dark:text-[#7BF2C0] dark:border-[#7BF2C0]/40"
        : "bg-[#1A7DF0]/12 text-[#1A7DF0] border-[#1A7DF0]/30 dark:bg-[#1A7DF0]/25 dark:text-[#15D4D9] dark:border-[#15D4D9]/35",
      icon: beg.isComplete ? CheckCircle2 : Unlock,
      ratio: `${beg.completed}/${beg.total}`,
      pct: beg.pct,
      barColor: "bg-[#1A7DF0]"
    },
    {
      id: "intermediate",
      label: "Level 2 • Intermediate",
      statusText: int.isComplete
        ? "Completed"
        : intUnlocked
        ? "Key Earned • Unlocked"
        : "Locked",
      statusTone: int.isComplete || intUnlocked
        ? "bg-[#7BF2C0]/35 text-[#080B35] border-[#7BF2C0] dark:bg-[#7BF2C0]/20 dark:text-[#7BF2C0] dark:border-[#7BF2C0]/40"
        : "bg-[#F7F8FC] text-[#626879] border-[#080B35]/12 dark:bg-[#080B35] dark:text-[#D4D7E5] dark:border-white/15",
      icon: int.isComplete ? CheckCircle2 : intUnlocked ? Unlock : Lock,
      ratio: `${int.completed}/${int.total}`,
      pct: int.pct,
      barColor: "bg-[#7957F5]"
    },
    {
      id: "advanced",
      label: "Level 3 • Advanced",
      statusText: adv.isComplete
        ? "Completed"
        : advUnlocked
        ? "Key Earned • Unlocked"
        : "Locked",
      statusTone: adv.isComplete || advUnlocked
        ? "bg-[#7BF2C0]/35 text-[#080B35] border-[#7BF2C0] dark:bg-[#7BF2C0]/20 dark:text-[#7BF2C0] dark:border-[#7BF2C0]/40"
        : "bg-[#F7F8FC] text-[#626879] border-[#080B35]/12 dark:bg-[#080B35] dark:text-[#D4D7E5] dark:border-white/15",
      icon: adv.isComplete ? CheckCircle2 : advUnlocked ? Unlock : Lock,
      ratio: `${adv.completed}/${adv.total}`,
      pct: adv.pct,
      barColor: "bg-[#D92BEA]"
    }
  ];

  return (
    <section
      aria-label="Verified Tier Progression Summary"
      className="corp-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[17px] font-extrabold text-[#10122F] dark:text-white">
            Verified Unlock Keys &amp; Level Progression
          </h2>
          <p className="mt-0.5 text-[12.5px] text-[#626879] dark:text-[#D4D7E5]">
            Keys are awarded and next levels unlock <strong>automatically</strong> once all practical exercises in the prior tier are validated.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenReset}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#080B35]/12 bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#10122F] transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-white/15 dark:bg-[#111648] dark:text-white dark:hover:border-rose-500/40 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Progress
        </button>
      </div>

      <div className="mt-4 grid gap-3.5 md:grid-cols-3">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className="rounded-2xl border border-[#080B35]/10 bg-[#F7F8FC]/80 p-4 dark:border-white/12 dark:bg-[#080B35]/70"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-extrabold text-[#10122F] dark:text-white">
                  {item.label}
                </span>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${item.statusTone}`}
                >
                  <Icon className="h-3 w-3" />
                  {item.statusText}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between text-[12px] font-semibold tabular-nums text-[#626879] dark:text-[#D4D7E5]">
                <span>Verified Labs</span>
                <span className="text-[#10122F] dark:text-white">
                  {item.ratio} ({item.pct}%)
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E8E8ED] dark:bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${item.barColor}`}
                  style={{ width: `${item.pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
