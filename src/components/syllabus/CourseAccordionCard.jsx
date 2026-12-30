import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Clock,
  FlaskConical,
  Sparkles,
  Award
} from "lucide-react";
import {
  getCategoryBadgeClass,
  getModuleTypeBadgeClass
} from "../../utils/syllabusHelpers";
import labsData from "../../data/labs.json";
import departmentsData from "../../data/departments.json";

export default function CourseAccordionCard({
  course,
  isExpanded = false,
  onToggle = () => {},
  activeRevisionId
}) {
  if (!course) return null;
  const pattern = course.evaluationPattern || null;
  const modules = Array.isArray(course.modules) ? course.modules : [];
  const hasModules = modules.length > 0;
  const showAltCode =
    Boolean(course.altCode) && course.altCode !== course.code;
  const panelId = `course-panel-${course.id}`;
  const relatedLabs = (course.relatedLabIds || [])
    .map((id) => labsData.find((l) => l.id === id))
    .filter(Boolean);
  const relatedDepts = (course.relatedDeptIds || [])
    .map((id) => departmentsData.find((d) => d.id === id))
    .filter(Boolean);

  return (
    <article
      className={`corp-card overflow-hidden transition-all duration-200 ${
        isExpanded
          ? "border-[#15D4D9] shadow-[0_14px_34px_rgba(8,11,53,0.10)]"
          : "hover:border-[#15D4D9]/70"
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isExpanded}
        aria-controls={panelId}
        className="flex w-full items-start justify-between gap-3 p-4 text-left transition hover:bg-[#F7F8FC]/80 sm:items-center sm:p-5 dark:hover:bg-[#171D58]/60"
      >
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[12px] font-bold tracking-tight text-[#080B35] dark:text-[#15D4D9]">
              {course.displayCode || course.code}
            </span>
            {showAltCode && course.displayCode !== course.altCode && (
              <span className="rounded-md bg-[#F7F8FC] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#626879] ring-1 ring-[#080B35]/10 dark:bg-[#080B35] dark:text-[#D4D7E5] dark:ring-white/15">
                / {course.altCode}
              </span>
            )}
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getCategoryBadgeClass(
                course.category
              )}`}
            >
              {course.category}
            </span>
            {course.foundationType && (
              <span className="rounded-full bg-[#080B35]/8 px-2 py-0.5 text-[10.5px] font-bold text-[#080B35] dark:bg-white/15 dark:text-white">
                {course.foundationType}
              </span>
            )}
            {course.pathwayBadge && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                  course.isResearchCore
                    ? "bg-[#7957F5]/15 text-[#5B3BE0] ring-1 ring-[#7957F5]/30 dark:bg-[#7957F5]/30 dark:text-[#F4EC00] dark:ring-[#7957F5]/50"
                    : "bg-[#15D4D9]/18 text-[#080B35] ring-1 ring-[#15D4D9]/30 dark:bg-[#15D4D9]/20 dark:text-[#7BF2C0] dark:ring-[#15D4D9]/40"
                }`}
              >
                {course.pathwayBadge}
              </span>
            )}
            {course.activeRevisionNote && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#D92BEA]/12 px-2 py-0.5 text-[10.5px] font-bold text-[#9A1CA8] ring-1 ring-[#D92BEA]/30 dark:bg-[#D92BEA]/20 dark:text-[#F4EC00] dark:ring-[#D92BEA]/40">
                <Sparkles className="h-3 w-3" />
                Updated ({activeRevisionId})
              </span>
            )}
          </div>

          <h3 className="font-display text-[15.5px] font-extrabold leading-snug text-[#10122F] sm:text-[16.5px] dark:text-white">
            {course.title}
          </h3>

          {(course.note || course.groupLabel) && (
            <p className="text-[12.5px] text-[#626879] dark:text-[#D4D7E5]">
              {course.note || course.groupLabel}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3.5">
          <div className="hidden text-right sm:block">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#080B35]/6 px-3 py-1 text-[12px] font-bold tabular-nums text-[#080B35] dark:bg-white/10 dark:text-white">
              <Award className="h-3.5 w-3.5 text-[#7957F5] dark:text-[#7BF2C0]" />
              {course.credits} {course.credits === 1 ? "Credit" : "Credits"}
            </span>
            {course.totalHours > 0 && (
              <span className="mt-1 flex items-center justify-end gap-1 text-[11px] font-medium tabular-nums text-[#626879] dark:text-[#D4D7E5]">
                <Clock className="h-3 w-3" />
                {course.totalHours}h total
              </span>
            )}
          </div>

          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#080B35]/12 bg-white text-[#080B35] transition dark:border-white/15 dark:bg-[#111648] dark:text-white">
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${
                isExpanded ? "rotate-180" : ""
              }`}
            />
          </span>
        </div>
      </button>

      {/* Mobile Credit / Hours strip */}
      <div className="flex items-center gap-2 border-t border-[#080B35]/8 bg-[#F7F8FC]/60 px-4 py-2 text-[11.5px] font-semibold text-[#10122F] sm:hidden dark:border-white/10 dark:bg-[#080B35]/50 dark:text-white">
        <span className="tabular-nums">{course.credits} Credits</span>
        {course.totalHours > 0 && (
          <>
            <span className="text-[#626879]">•</span>
            <span className="tabular-nums text-[#626879] dark:text-[#D4D7E5]">
              {course.totalHours} Hours
            </span>
          </>
        )}
        {pattern && (
          <>
            <span className="text-[#626879]">•</span>
            <span className="tabular-nums text-[#7957F5] dark:text-[#15D4D9]">
              {pattern.totalMarks} Marks
            </span>
          </>
        )}
      </div>

      {isExpanded && (
        <div
          id={panelId}
          className="space-y-5 border-t border-[#080B35]/10 bg-[#F7F8FC]/55 p-4 sm:p-5 dark:border-white/10 dark:bg-[#080B35]/50"
        >
          {/* Revision Note Highlight */}
          {course.activeRevisionNote && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#D92BEA]/30 bg-[#D92BEA]/8 p-3.5 text-[13px] text-[#10122F] dark:border-[#D92BEA]/40 dark:bg-[#D92BEA]/15 dark:text-white">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#9A1CA8] dark:text-[#F4EC00]" />
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A1CA8] dark:text-[#F4EC00]">
                  Revision Update ({activeRevisionId})
                </p>
                <p className="mt-0.5 leading-relaxed">{course.activeRevisionNote}</p>
              </div>
            </div>
          )}

          {/* Evaluation Pattern */}
          {pattern && (
            <div className="grid gap-3 rounded-2xl border border-[#080B35]/10 bg-white p-4 sm:grid-cols-4 dark:border-white/12 dark:bg-[#111648]">
              <div className="sm:col-span-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]">
                  Evaluation Pattern
                </p>
                <p className="mt-0.5 text-[13.5px] font-bold text-[#10122F] dark:text-white">
                  {pattern.label}
                </p>
                <p className="mt-0.5 text-[12px] text-[#626879] dark:text-[#D4D7E5]">
                  {pattern.details}
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F8FC] p-3 text-center dark:bg-[#080B35]">
                <span className="block text-[10.5px] font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]">
                  Internal / External
                </span>
                <span className="mt-1 block font-display text-[15px] font-extrabold tabular-nums text-[#7957F5] dark:text-[#15D4D9]">
                  {pattern.internalMarks} + {pattern.externalMarks}
                </span>
              </div>
              <div className="rounded-xl bg-[#F7F8FC] p-3 text-center dark:bg-[#080B35]">
                <span className="block text-[10.5px] font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]">
                  Total Marks
                </span>
                <span className="mt-1 block font-display text-[15px] font-extrabold tabular-nums text-[#10122F] dark:text-white">
                  {pattern.totalMarks}
                </span>
              </div>
            </div>
          )}

          {/* Module Breakdown */}
          {hasModules ? (
            <div>
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <h4 className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-[#10122F] dark:text-white">
                  <BookOpen className="h-4 w-4 text-[#1A7DF0] dark:text-[#15D4D9]" />
                  Module-by-Module Breakdown
                </h4>
                {course.totalHours > 0 && (
                  <span className="text-[12px] font-semibold tabular-nums text-[#626879] dark:text-[#D4D7E5]">
                    {modules.length} {modules.length === 1 ? "Module" : "Modules"} &bull; {course.totalHours} Hours
                  </span>
                )}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {modules.map((mod) => (
                  <div
                    key={`${course.id}-mod-${mod.number}`}
                    className="flex flex-col justify-between rounded-2xl border border-[#080B35]/10 bg-white p-3.5 dark:border-white/12 dark:bg-[#111648]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7957F5] dark:text-[#15D4D9]">
                          Module {mod.number}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${getModuleTypeBadgeClass(
                            mod.type
                          )}`}
                        >
                          {mod.type}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[13.5px] font-bold leading-snug text-[#10122F] dark:text-white">
                        {mod.title}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center gap-1 text-[11.5px] font-semibold tabular-nums text-[#626879] dark:text-[#D4D7E5]">
                      <Clock className="h-3.5 w-3.5 text-[#1A7DF0] dark:text-[#7BF2C0]" />
                      {mod.hours} Hours
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#080B35]/18 bg-white/70 p-4 text-[13px] text-[#626879] dark:border-white/20 dark:bg-[#111648]/60 dark:text-[#D4D7E5]">
              Detailed unit-level modules and reference books for this track can be expanded in{" "}
              <code className="font-mono text-[12px] text-[#7957F5] dark:text-[#15D4D9]">
                src/data/syllabus.json
              </code>
              . Refer to the official University of Calicut syllabus PDF for variant titles.
            </div>
          )}

          {/* Cross-links to existing Practice Labs & Departments */}
          {(relatedLabs.length > 0 || relatedDepts.length > 0) && (
            <div className="flex flex-wrap items-center gap-2 border-t border-[#080B35]/10 pt-4 dark:border-white/10">
              <span className="inline-flex items-center gap-1 text-[11.5px] font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]">
                <FlaskConical className="h-3.5 w-3.5 text-[#1A7DF0] dark:text-[#7BF2C0]" />
                Apply on Portal:
              </span>
              {relatedLabs.map((lab) => (
                <Link
                  key={lab.id}
                  to={`/labs/${lab.id}`}
                  className="inline-flex items-center gap-1 rounded-full border border-[#15D4D9]/40 bg-[#15D4D9]/12 px-3 py-1 text-[12px] font-bold text-[#080B35] transition hover:bg-[#15D4D9] dark:border-[#15D4D9]/35 dark:bg-[#15D4D9]/15 dark:text-[#15D4D9] dark:hover:bg-[#15D4D9] dark:hover:text-[#080B35]"
                >
                  {lab.title}
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              ))}
              {relatedDepts.map((dept) => (
                <Link
                  key={dept.id}
                  to={`/departments/${dept.id}`}
                  className="inline-flex items-center gap-1 rounded-full border border-[#080B35]/12 bg-white px-3 py-1 text-[12px] font-semibold text-[#10122F] transition hover:border-[#7957F5] hover:text-[#7957F5] dark:border-white/15 dark:bg-[#111648] dark:text-white dark:hover:border-[#7BF2C0] dark:hover:text-[#7BF2C0]"
                >
                  {dept.shortName || dept.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
