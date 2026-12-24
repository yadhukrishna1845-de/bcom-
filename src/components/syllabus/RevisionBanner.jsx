import React, { useState } from "react";
import { ChevronDown, FileText, Info, Sparkles } from "lucide-react";

export default function RevisionBanner({
  revisions = [],
  activeRevisionId,
  onSelectRevision
}) {
  const [changelogOpen, setChangelogOpen] = useState(true);
  if (!Array.isArray(revisions) || revisions.length === 0) return null;
  const activeRevision =
    revisions.find((r) => r.id === activeRevisionId) || revisions[0];

  if (!activeRevision) return null;

  return (
    <section
      aria-label="Syllabus Revision Selector and Changelog"
      className="corp-card overflow-hidden p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7957F5]/12 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#7957F5] dark:bg-[#7957F5]/25 dark:text-[#7BF2C0]">
              <FileText className="h-3.5 w-3.5" />
              {activeRevision.orderNumber}
            </span>
            <span className="rounded-full bg-[#F7F8FC] px-2.5 py-1 text-[11px] font-semibold text-[#626879] ring-1 ring-[#080B35]/10 dark:bg-[#080B35] dark:text-[#D4D7E5] dark:ring-white/15">
              Dated {activeRevision.orderDate}
            </span>
            <span className="rounded-full bg-[#F7F8FC] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#10122F] ring-1 ring-[#080B35]/10 dark:bg-[#080B35] dark:text-[#15D4D9] dark:ring-white/15">
              {activeRevision.sourceDocument}
            </span>
            {activeRevision.status === "Latest" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#7BF2C0]/35 px-2.5 py-1 text-[11px] font-extrabold text-[#080B35] dark:bg-[#7BF2C0]/20 dark:text-[#7BF2C0]">
                <Sparkles className="h-3 w-3" />
                Latest Revision
              </span>
            )}
          </div>
          <p className="text-[13.5px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
            {activeRevision.summary}
            {activeRevision.references ? ` ${activeRevision.references}` : ""}
          </p>
        </div>

        {/* Revision Toggle */}
        <div
          className="inline-flex shrink-0 rounded-full border border-[#080B35]/12 bg-[#F7F8FC] p-1 dark:border-white/15 dark:bg-[#080B35]"
          role="tablist"
          aria-label="Select Syllabus Revision"
        >
          {revisions.map((rev) => {
            const active = rev.id === activeRevisionId;
            return (
              <button
                key={rev.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectRevision(rev.id)}
                className={`min-h-[38px] whitespace-nowrap rounded-full px-4 py-1.5 text-[12.5px] font-bold transition ${
                  active
                    ? "bg-[#1A7DF0] text-white shadow-sm"
                    : "text-[#10122F]/80 hover:bg-white hover:text-[#080B35] dark:text-white/80 dark:hover:bg-[#171D58] dark:hover:text-white"
                }`}
              >
                {rev.shortLabel}
                {rev.status === "Latest" ? " ★" : ""}
              </button>
            );
          })}
        </div>
      </div>

      {/* Changelog Drawer */}
      <div className="mt-4 border-t border-[#080B35]/10 pt-3.5 dark:border-white/10">
        <button
          type="button"
          onClick={() => setChangelogOpen((v) => !v)}
          aria-expanded={changelogOpen}
          className="flex w-full items-center justify-between gap-2 text-left text-[12.5px] font-bold text-[#10122F] transition hover:text-[#7957F5] dark:text-white dark:hover:text-[#15D4D9]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-4 w-4 text-[#1A7DF0] dark:text-[#15D4D9]" />
            Revision Changelog &amp; Updates ({activeRevision.changelog?.length || 0})
          </span>
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-200 ${
              changelogOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {changelogOpen && (
          <div className="mt-3 grid gap-2.5 md:grid-cols-2 lg:grid-cols-3">
            {(activeRevision.changelog || []).map((entry, idx) => (
              <div
                key={`${activeRevision.id}-log-${idx}`}
                className="rounded-2xl border border-[#080B35]/10 bg-[#F7F8FC]/85 p-3.5 dark:border-white/12 dark:bg-[#080B35]/70"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[11.5px] font-bold text-[#7957F5] dark:text-[#15D4D9]">
                    {entry.courseCode}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                      entry.type === "Added"
                        ? "bg-[#7BF2C0]/40 text-[#080B35] dark:bg-[#7BF2C0]/20 dark:text-[#7BF2C0]"
                        : entry.type === "Replaced"
                        ? "bg-[#F4EC00]/40 text-[#080B35] dark:bg-[#F4EC00]/20 dark:text-[#F4EC00]"
                        : "bg-[#15D4D9]/25 text-[#080B35] dark:bg-[#15D4D9]/20 dark:text-[#15D4D9]"
                    }`}
                  >
                    {entry.type}
                  </span>
                </div>
                <p className="mt-1 text-[13px] font-bold text-[#10122F] dark:text-white">
                  {entry.courseTitle}
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
                  {entry.description}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
