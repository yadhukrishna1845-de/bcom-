import React from "react";
import { ClipboardCheck, Layers, Sparkles, Compass } from "lucide-react";

export function EvaluationPatternsGrid({ evaluationPatterns }) {
  const list = Object.values(evaluationPatterns || {});
  if (list.length === 0) return null;

  return (
    <section aria-label="Evaluation Patterns" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="type-section flex items-center gap-2 text-[#10122F] dark:text-white">
          <ClipboardCheck className="h-5 w-5 text-[#1A7DF0] dark:text-[#15D4D9]" />
          Evaluation Pattern
        </h2>
        <span className="text-[12px] font-semibold text-[#626879] dark:text-[#D4D7E5]">
          CUFYUGP 2024 Internal + External Weighting
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {list.map((pat) => (
          <div
            key={pat.id}
            className="corp-card flex flex-col justify-between p-4 sm:p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#1A7DF0]/12 px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[#1A7DF0] dark:bg-[#1A7DF0]/25 dark:text-[#7BF2C0]">
                  {pat.credits} Cr
                </span>
                <span className="text-[12px] font-extrabold tabular-nums text-[#10122F] dark:text-white">
                  {pat.totalMarks} Marks
                </span>
              </div>
              <h3 className="mt-2.5 text-[13.5px] font-extrabold leading-snug text-[#10122F] dark:text-white">
                {pat.label}
              </h3>
              <p className="mt-1.5 text-[12px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
                {pat.details}
              </p>
            </div>
            <div className="mt-3.5 flex items-center justify-between border-t border-[#080B35]/10 pt-2.5 text-[11.5px] font-bold tabular-nums dark:border-white/10">
              <span className="text-[#7957F5] dark:text-[#15D4D9]">
                Int: {pat.internalMarks}
              </span>
              <span className="text-[#626879] dark:text-[#D4D7E5]">
                Ext: {pat.externalMarks}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ElectiveSpecialisationsGrid({
  specialisations = [],
  generalElectives = [],
  onSelectSpecialisation
}) {
  return (
    <section aria-label="Major Elective Specialisations" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="type-section flex items-center gap-2 text-[#10122F] dark:text-white">
          <Compass className="h-5 w-5 text-[#7957F5] dark:text-[#15D4D9]" />
          Major Elective Specialisations (Sem V–VI)
        </h2>
        <span className="text-[12px] font-semibold text-[#626879] dark:text-[#D4D7E5]">
          {specialisations.length} Specialisation Tracks &bull; 4 Credits Each
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {specialisations.map((spec) =>
          onSelectSpecialisation ? (
            <button
              key={spec.id}
              type="button"
              onClick={() => onSelectSpecialisation(spec.name)}
              className="corp-card corp-card-hover flex w-full cursor-pointer flex-col items-start p-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15D4D9] sm:p-5"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#7957F5]/12 text-[12px] font-extrabold text-[#7957F5] dark:bg-[#7957F5]/25 dark:text-[#7BF2C0]">
                {spec.number}
              </span>
              <h3 className="mt-2.5 font-display text-[15px] font-extrabold text-[#10122F] dark:text-white">
                {spec.name}
              </h3>
              <p className="mt-1 font-mono text-[11.5px] font-semibold text-[#626879] dark:text-[#15D4D9]">
                {spec.rangeLabel}
              </p>
              <p className="mt-2 text-[11.5px] font-semibold text-[#1A7DF0] dark:text-[#7BF2C0]">
                Sem V–VI &bull; {spec.creditsEach} Credits &rarr; Filter
              </p>
            </button>
          ) : (
            <div key={spec.id} className="corp-card p-4 sm:p-5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#7957F5]/12 text-[12px] font-extrabold text-[#7957F5] dark:bg-[#7957F5]/25 dark:text-[#7BF2C0]">
                {spec.number}
              </span>
              <h3 className="mt-2.5 font-display text-[15px] font-extrabold text-[#10122F] dark:text-white">
                {spec.name}
              </h3>
              <p className="mt-1 font-mono text-[11.5px] font-semibold text-[#626879] dark:text-[#15D4D9]">
                {spec.rangeLabel}
              </p>
              <p className="mt-2 text-[11.5px] font-semibold text-[#626879] dark:text-[#D4D7E5]">
                Sem V–VI &bull; {spec.creditsEach} Credits each
              </p>
            </div>
          )
        )}
      </div>

      {generalElectives.length > 0 && (
        <div className="corp-card p-4 sm:p-5">
          <h3 className="text-[12px] font-extrabold uppercase tracking-wider text-[#7957F5] dark:text-[#15D4D9]">
            No Specialisation — Semester VIII General Electives (4 Credits Each)
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {generalElectives.map((el) => (
              <div
                key={el.id}
                className="rounded-2xl border border-[#080B35]/10 bg-[#F7F8FC]/80 p-3.5 dark:border-white/12 dark:bg-[#080B35]/70"
              >
                <span className="font-mono text-[11.5px] font-bold text-[#1A7DF0] dark:text-[#7BF2C0]">
                  {el.code}
                </span>
                <p className="mt-1 text-[13.5px] font-bold text-[#10122F] dark:text-white">
                  {el.title}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function MinorGroupsGrid({
  groups = [],
  activeRevisionId,
  upcomingGroups = [],
  onSelectRevision,
  onSelectCourse
}) {
  return (
    <section aria-label="Minor and Vocational Minor Groups" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="type-section flex items-center gap-2 text-[#10122F] dark:text-white">
          <Layers className="h-5 w-5 text-[#1A7DF0] dark:text-[#7BF2C0]" />
          Minor &amp; Vocational Minor Groups
        </h2>
        <span className="text-[12px] font-semibold text-[#626879] dark:text-[#D4D7E5]">
          {groups.length} Groups available in {activeRevisionId} revision
        </span>
      </div>

      {upcomingGroups.length > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#7BF2C0]/70 bg-[#F4FEF8] p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#7BF2C0]/35 dark:bg-[#132A4A]">
          <div className="text-[13px] text-[#080B35] dark:text-white">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-[#080B35] dark:text-[#7BF2C0]">
              <Sparkles className="h-4 w-4" />
              Added in 2026–27 Revision:
            </span>{" "}
            {upcomingGroups.map((g) => g.name).join(", ")} (not included in the{" "}
            {activeRevisionId} admission revision).
          </div>
          {onSelectRevision && (
            <button
              type="button"
              onClick={() => onSelectRevision("2026-27")}
              className="shrink-0 rounded-full bg-[#1A7DF0] px-4 py-2 text-[12px] font-bold text-white transition hover:bg-[#7957F5]"
            >
              View 2026–27 Revision
            </button>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((group) => {
          const isNew = group.isNewInRevision === activeRevisionId;
          return (
            <div
              key={group.id}
              className={`corp-card flex flex-col justify-between p-5 ${
                isNew
                  ? "border-[#7BF2C0] bg-gradient-to-br from-white via-[#F4FEF8] to-[#7BF2C0]/20 dark:from-[#111648] dark:via-[#112447] dark:to-[#133A4A]"
                  : ""
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-[#080B35]/8 px-2.5 py-0.5 text-[11px] font-extrabold text-[#080B35] dark:bg-white/15 dark:text-white">
                    {group.code}
                  </span>
                  <span className="rounded-full bg-[#15D4D9]/18 px-2.5 py-0.5 text-[10.5px] font-bold text-[#080B35] dark:bg-[#15D4D9]/20 dark:text-[#15D4D9]">
                    {group.kind}
                  </span>
                  {isNew && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#7BF2C0] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#080B35]">
                      <Sparkles className="h-3 w-3" />
                      New in 2026–27
                    </span>
                  )}
                </div>

                <h3 className="mt-2.5 font-display text-[16px] font-extrabold text-[#10122F] dark:text-white">
                  {group.name}
                </h3>

                <div className="mt-3 space-y-2">
                  {(group.tracks || []).map((track) => (
                    <div
                      key={`${group.id}-${track.code}`}
                      className="rounded-xl border border-[#080B35]/10 bg-white/85 p-3 dark:border-white/12 dark:bg-[#080B35]/65"
                    >
                      <p className="text-[12.5px] font-bold text-[#10122F] dark:text-white">
                        <span className="mr-1.5 font-mono text-[#7957F5] dark:text-[#7BF2C0]">
                          {track.code}
                        </span>
                        {track.name}
                      </p>
                      {track.courses?.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {track.courses.map((c) =>
                            onSelectCourse ? (
                              <button
                                key={c.code}
                                type="button"
                                onClick={() => onSelectCourse(c.code)}
                                title={`Filter syllabus to ${c.title || c.code}`}
                                className="cursor-pointer rounded-md bg-[#F7F8FC] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#10122F] ring-1 ring-[#080B35]/10 transition hover:bg-[#1A7DF0] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15D4D9] dark:bg-[#111648] dark:text-[#15D4D9] dark:ring-white/15 dark:hover:bg-[#15D4D9] dark:hover:text-[#080B35]"
                              >
                                {c.code}
                              </button>
                            ) : (
                              <span
                                key={c.code}
                                title={c.title || c.code}
                                className="rounded-md bg-[#F7F8FC] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#10122F] ring-1 ring-[#080B35]/10 dark:bg-[#111648] dark:text-[#15D4D9] dark:ring-white/15"
                              >
                                {c.code}
                              </span>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
