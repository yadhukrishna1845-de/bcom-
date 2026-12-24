import React from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  PlayCircle,
  Unlock
} from "lucide-react";
import { ROMAN_SEMESTERS } from "../../utils/syllabusHelpers";
import { getLabStatus, getLabStepStats } from "../../utils/practicalLabProgress";

const TIER_ACCENTS = {
  beginner: {
    pill: "bg-[#1A7DF0]/12 text-[#1A7DF0] border-[#1A7DF0]/25 dark:bg-[#1A7DF0]/25 dark:text-[#7BF2C0]",
    border: "border-[#1A7DF0]/20 dark:border-[#15D4D9]/25"
  },
  intermediate: {
    pill: "bg-[#7957F5]/12 text-[#7957F5] border-[#7957F5]/25 dark:bg-[#7957F5]/25 dark:text-[#D4D7E5]",
    border: "border-[#7957F5]/25 dark:border-[#7957F5]/35"
  },
  advanced: {
    pill: "bg-[#D92BEA]/12 text-[#9A1CA8] border-[#D92BEA]/25 dark:bg-[#D92BEA]/25 dark:text-[#F4EC00]",
    border: "border-[#D92BEA]/25 dark:border-[#D92BEA]/35"
  }
};

function StatusBadge({ status }) {
  if (status === "Completed") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#7BF2C0]/45 px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#080B35] dark:bg-[#7BF2C0]/20 dark:text-[#7BF2C0]">
        <CheckCircle2 className="h-3 w-3" />
        Completed
      </span>
    );
  }
  if (status === "In Progress") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#F4EC00]/45 px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#080B35] dark:bg-[#F4EC00]/20 dark:text-[#F4EC00]">
        <PlayCircle className="h-3 w-3" />
        In Progress
      </span>
    );
  }
  if (status === "Locked") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#080B35]/8 px-2.5 py-0.5 text-[10.5px] font-bold text-[#626879] dark:bg-white/10 dark:text-[#D4D7E5]">
        <Lock className="h-3 w-3" />
        Locked
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#15D4D9]/20 px-2.5 py-0.5 text-[10.5px] font-bold text-[#080B35] dark:bg-[#15D4D9]/20 dark:text-[#15D4D9]">
      Available
    </span>
  );
}

export default function TierSectionCard({
  tier,
  labs = [],
  stats,
  state,
  isUnlocked,
  onOpenLab
}) {
  const accent = TIER_ACCENTS[tier.id] || TIER_ACCENTS.beginner;

  return (
    <section
      id={`tier-${tier.id}`}
      aria-label={tier.title}
      className={`corp-card overflow-hidden p-5 sm:p-6 ${accent.border}`}
    >
      {/* Tier Header */}
      <div className="flex flex-col gap-3 border-b border-[#080B35]/10 pb-4 sm:flex-row sm:items-start sm:justify-between dark:border-white/10">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-0.5 text-[11px] font-extrabold ${accent.pill}`}
            >
              {isUnlocked ? (
                <Unlock className="h-3 w-3" />
              ) : (
                <Lock className="h-3 w-3" />
              )}
              {isUnlocked ? `Level ${tier.order} • Unlocked` : tier.badge}
            </span>
            <span className="rounded-full bg-[#F7F8FC] px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[#626879] ring-1 ring-[#080B35]/10 dark:bg-[#080B35] dark:text-[#D4D7E5] dark:ring-white/15">
              {stats.completed}/{stats.total} Verified ({stats.pct}%)
            </span>
          </div>
          <h2 className="mt-2 font-display text-[21px] font-extrabold text-[#10122F] sm:text-[23px] dark:text-white">
            {tier.title}
          </h2>
          <p className="mt-1 max-w-3xl text-[13.5px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
            {tier.description}
          </p>
        </div>
      </div>

      {/* Visible Lock Banner (strictly NO manual unlock button) */}
      {!isUnlocked && (
        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#080B35]/12 bg-[#F7F8FC] p-4 dark:border-white/15 dark:bg-[#080B35]/80">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#080B35]/8 text-[#626879] dark:bg-white/10 dark:text-[#D4D7E5]">
            <Lock className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[13.5px] font-extrabold text-[#10122F] dark:text-white">
              {tier.shortTitle} Practical Labs are Locked
            </p>
            <p className="mt-0.5 text-[12.5px] text-[#626879] dark:text-[#D4D7E5]">
              {tier.unlockRequirement}
            </p>
          </div>
        </div>
      )}

      {/* Lab Cards Grid */}
      {labs.length > 0 ? (
        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {labs.map((lab) => {
            const status = getLabStatus(lab, state);
            const stepStats = getLabStepStats(lab, state);
            const done = status === "Completed";
            return (
              <article
                key={lab.id}
                className={`relative flex flex-col justify-between rounded-[20px] border p-4 transition-all sm:p-5 ${
                  !isUnlocked
                    ? "border-[#080B35]/10 bg-[#F7F8FC]/75 opacity-90 dark:border-white/10 dark:bg-[#080B35]/55"
                    : done
                    ? "border-[#7BF2C0] bg-gradient-to-br from-white to-[#F4FEF8] dark:border-[#7BF2C0]/45 dark:from-[#111648] dark:to-[#132A4A]"
                    : status === "In Progress"
                    ? "border-[#F4EC00]/80 bg-white dark:border-[#F4EC00]/40 dark:bg-[#111648]"
                    : "border-[#080B35]/10 bg-white hover:border-[#15D4D9] hover:shadow-[0_12px_28px_rgba(8,11,53,0.08)] dark:border-white/12 dark:bg-[#111648]"
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[11.5px] font-bold text-[#080B35] dark:text-[#15D4D9]">
                        {lab.code}
                      </span>
                      {lab.altCode && (
                        <span className="rounded bg-[#080B35]/6 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#626879] dark:bg-white/10 dark:text-[#D4D7E5]">
                          / {lab.altCode}
                        </span>
                      )}
                    </div>
                    <StatusBadge status={status} />
                  </div>

                  <h3 className="mt-2.5 font-display text-[15px] font-extrabold leading-snug text-[#10122F] dark:text-white">
                    {lab.title}
                  </h3>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
                    {lab.summary}
                  </p>

                  {/* Per-lab step progress bar */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums text-[#626879] dark:text-[#D4D7E5]">
                      <span>Sem {ROMAN_SEMESTERS[lab.semester] || lab.semester}</span>
                      <span>
                        {stepStats.passed}/{stepStats.total} steps verified
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#E8E8ED] dark:bg-white/10">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          done ? "bg-[#10B981]" : "bg-[#1A7DF0]"
                        }`}
                        style={{ width: `${stepStats.pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#080B35]/8 pt-3.5 dark:border-white/10">
                  <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold tabular-nums text-[#626879] dark:text-[#D4D7E5]">
                    <Clock className="h-3.5 w-3.5" />
                    ~{lab.estimatedMinutes} min
                  </span>

                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => onOpenLab(lab)}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-bold transition ${
                        done
                          ? "border border-[#080B35]/12 bg-white text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#080B35] dark:text-white"
                          : "bg-[#1A7DF0] text-white hover:bg-[#7957F5]"
                      }`}
                    >
                      {done
                        ? "View Solution"
                        : status === "In Progress"
                        ? "Continue Lab"
                        : "Start Exercise"}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#080B35]/6 px-3 py-1 text-[11px] font-bold text-[#626879] dark:bg-white/10 dark:text-[#D4D7E5]">
                      <Lock className="h-3 w-3" />
                      Locked
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-5 rounded-2xl border border-dashed border-[#080B35]/15 p-6 text-center text-[13px] text-[#626879] dark:border-white/15 dark:text-[#D4D7E5]">
          No labs in this level matched your current search query.
        </div>
      )}
    </section>
  );
}
