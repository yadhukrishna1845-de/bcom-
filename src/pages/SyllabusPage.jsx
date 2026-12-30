import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  KeyRound,
  RotateCcw,
  Search,
  ChevronDown,
  ChevronUp,
  Sparkles
} from "lucide-react";
import Breadcrumbs from "../components/Breadcrumbs";
import RevisionBanner from "../components/syllabus/RevisionBanner";
import CourseAccordionCard from "../components/syllabus/CourseAccordionCard";
import {
  ElectiveSpecialisationsGrid,
  EvaluationPatternsGrid,
  MinorGroupsGrid
} from "../components/syllabus/MinorAndElectivePanels";
import {
  ROMAN_SEMESTERS,
  SYLLABUS_FILTER_PILLS,
  buildUnifiedSemesterEntries,
  filterSyllabusEntries,
  getMinorGroupsForRevision,
  getPathwayById,
  getSyllabusData,
  getUpcomingMinorGroups,
  groupEntriesBySemester
} from "../utils/syllabusHelpers";

export default function SyllabusPage() {
  const data = getSyllabusData();
  const programme = data?.programme || {};
  const revisions = Array.isArray(programme.revisions) ? programme.revisions : [];
  const pathways = Array.isArray(programme.pathways) ? programme.pathways : [];
  const courses = Array.isArray(data?.courses) ? data.courses : [];
  const electiveSpecialisations = Array.isArray(data?.electiveSpecialisations)
    ? data.electiveSpecialisations
    : [];

  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get("q") || "";
  const urlRev = searchParams.get("rev") || "";
  const urlPathway = searchParams.get("pathway") || "";
  const validUrlRev = revisions.some((r) => r.id === urlRev) ? urlRev : "";
  const validUrlPathway = pathways.some((p) => p.id === urlPathway) ? urlPathway : "";

  const [activeRevisionId, setActiveRevisionId] = useState(
    validUrlRev || programme.defaultRevisionId || "2026-27"
  );
  const [selectedPathwayId, setSelectedPathwayId] = useState(
    validUrlPathway || "honours-4yr"
  );
  const [semesterFilter, setSemesterFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [query, setQuery] = useState(urlQuery);
  const [expandedIds, setExpandedIds] = useState(() => new Set(["com2cj101"]));

  useEffect(() => {
    if (urlQuery) {
      setQuery(urlQuery);
    }
  }, [urlQuery]);

  useEffect(() => {
    if (validUrlRev && validUrlRev !== activeRevisionId) {
      setActiveRevisionId(validUrlRev);
    }
  }, [validUrlRev, activeRevisionId]);

  useEffect(() => {
    if (validUrlPathway && validUrlPathway !== selectedPathwayId) {
      setSelectedPathwayId(validUrlPathway);
    }
  }, [validUrlPathway, selectedPathwayId]);

  const activePathway = useMemo(
    () => getPathwayById(selectedPathwayId) || pathways[1] || pathways[0] || null,
    [selectedPathwayId, pathways]
  );

  const availableSemesters = useMemo(
    () => (Array.isArray(activePathway?.semesters) && activePathway.semesters.length > 0
      ? activePathway.semesters
      : [1, 2, 3, 4, 5, 6, 7, 8]),
    [activePathway]
  );

  const syncUrlParams = (patch) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([k, v]) => {
      if (v) next.set(k, v);
      else next.delete(k);
    });
    setSearchParams(next, { replace: true });
  };

  const handleSelectRevision = (revId) => {
    setActiveRevisionId(revId);
    syncUrlParams({ rev: revId });
  };

  const handleSelectPathway = (pathwayId) => {
    setSelectedPathwayId(pathwayId);
    syncUrlParams({ pathway: pathwayId });
    const target = getPathwayById(pathwayId);
    const maxSem = target?.semesters ? Math.max(...target.semesters) : 8;
    if (semesterFilter !== "all" && Number(semesterFilter) > maxSem) {
      setSemesterFilter("all");
    }
    if (pathwayId === "honours-research-4yr") {
      setExpandedIds((prev) => new Set([...prev, "com6cj306", "com8cj489", "com8cj449"]));
    } else if (pathwayId === "degree-3yr") {
      setExpandedIds((prev) => new Set([...prev, "com6cj349"]));
    }
  };

  const handleJumpToSearch = (nextQuery, nextCategory = "All") => {
    setCategoryFilter(nextCategory);
    setSemesterFilter("all");
    setQuery(nextQuery);
    const listEl = document.getElementById("syllabus-courses-list");
    if (listEl) listEl.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const majorCoreCount = useMemo(
    () => courses.filter((c) => c.category === "Major Core").length,
    [courses]
  );

  const unifiedEntries = useMemo(
    () => buildUnifiedSemesterEntries(activeRevisionId, selectedPathwayId),
    [activeRevisionId, selectedPathwayId]
  );

  const filteredEntries = useMemo(
    () =>
      filterSyllabusEntries(unifiedEntries, {
        semester: semesterFilter,
        category: categoryFilter,
        query
      }),
    [unifiedEntries, semesterFilter, categoryFilter, query]
  );

  const groupedBySemester = useMemo(
    () => groupEntriesBySemester(filteredEntries),
    [filteredEntries]
  );

  const visibleMinorGroups = useMemo(
    () => getMinorGroupsForRevision(activeRevisionId),
    [activeRevisionId]
  );

  const upcomingMinorGroups = useMemo(
    () => getUpcomingMinorGroups(activeRevisionId),
    [activeRevisionId]
  );

  const generalElectives = useMemo(
    () => courses.filter((c) => c.category === "Elective" && c.semester === 8),
    [courses]
  );

  const toggleExpanded = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAllVisible = () => {
    setExpandedIds(new Set(filteredEntries.map((item) => item.id)));
  };

  const collapseAll = () => {
    setExpandedIds(new Set());
  };

  const resetFilters = () => {
    setSemesterFilter("all");
    setCategoryFilter("All");
    setQuery("");
  };

  const hasActiveFilters =
    semesterFilter !== "all" || categoryFilter !== "All" || query.trim() !== "";

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs
        items={[
          { label: "Home", to: "/" },
          { label: "B.Com Honours Syllabus" }
        ]}
      />

      {/* Bento Hero & Pathways Summary */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="corp-bento-ice flex min-w-0 flex-col justify-between p-5 sm:p-8 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1 text-[12px] font-bold text-[#7957F5] shadow-sm dark:bg-[#111648] dark:text-[#15D4D9]">
                <GraduationCap className="h-3.5 w-3.5" />
                {programme.university}
              </span>
              <span className="rounded-full bg-[#7BF2C0]/35 px-3 py-1 text-[11.5px] font-extrabold text-[#080B35] dark:bg-[#7BF2C0]/20 dark:text-[#7BF2C0]">
                {programme.framework}
              </span>
            </div>

            <h1 className="type-page mt-3 text-[#10122F] dark:text-white">
              {programme.name} Syllabus Explorer
            </h1>
            <p className="mt-2.5 max-w-2xl text-[14.5px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
              Department of {programme.department} curriculum structured across
              Semesters I–VIII with Major Core modules, Elective specialisations,
              Minor &amp; Vocational Minor groups, General Foundation courses,
              and official University Order revision tracking.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5 text-[12px] font-bold">
            <span className="rounded-full border border-[#080B35]/10 bg-white px-3.5 py-1.5 text-[#10122F] dark:border-white/15 dark:bg-[#111648] dark:text-white">
              {majorCoreCount} Major Core Entries
            </span>
            <span className="rounded-full border border-[#080B35]/10 bg-white px-3.5 py-1.5 text-[#10122F] dark:border-white/15 dark:bg-[#111648] dark:text-white">
              {electiveSpecialisations.length} Elective Specialisations
            </span>
            <span className="rounded-full border border-[#080B35]/10 bg-white px-3.5 py-1.5 text-[#10122F] dark:border-white/15 dark:bg-[#111648] dark:text-white">
              {visibleMinorGroups.length} Minor Groups
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#7BF2C0] bg-[#7BF2C0]/25 px-3.5 py-1.5 text-[#080B35] dark:bg-[#7BF2C0]/15 dark:text-[#7BF2C0]">
              <Sparkles className="h-3.5 w-3.5" />
              Revision: {activeRevisionId}
            </span>
            <Link
              to="/syllabus/labs"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1A7DF0] px-4 py-1.5 text-white shadow-sm transition hover:bg-[#7957F5]"
            >
              <KeyRound className="h-3.5 w-3.5" />
              3-Tier Practical Labs
            </Link>
          </div>
        </div>

        {/* 3 Selectable Programme Pathway Cards */}
        <div
          className="grid gap-3 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1"
          role="group"
          aria-label="Select B.Com Programme Pathway"
        >
          {pathways.map((pathway) => {
            const isSelected = pathway.id === selectedPathwayId;
            return (
              <button
                key={pathway.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelectPathway(pathway.id)}
                className={`group flex w-full cursor-pointer items-center justify-between gap-4 rounded-[22px] p-4 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15D4D9] focus-visible:ring-offset-2 sm:p-5 ${
                  isSelected
                    ? "corp-bento-sapphire ring-2 ring-[#7BF2C0]/70"
                    : "corp-card hover:-translate-y-0.5 hover:border-[#15D4D9]"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p
                      className={`text-[11px] font-bold uppercase tracking-wider ${
                        isSelected
                          ? "text-[#7BF2C0]"
                          : "text-[#7957F5] dark:text-[#15D4D9]"
                      }`}
                    >
                      {pathway.duration}
                    </p>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#7BF2C0] px-2 py-0.5 text-[10px] font-extrabold text-[#080B35]">
                        <CheckCircle2 className="h-3 w-3" />
                        Selected
                      </span>
                    )}
                  </div>
                  <h2
                    className={`mt-0.5 font-display text-[15px] font-extrabold leading-snug ${
                      isSelected
                        ? "text-white"
                        : "text-[#10122F] group-hover:text-[#1A7DF0] dark:text-white dark:group-hover:text-[#15D4D9]"
                    }`}
                  >
                    {pathway.title}
                  </h2>
                  <p
                    className={`mt-1 text-[11.5px] leading-snug ${
                      isSelected
                        ? "text-white/85"
                        : "text-[#626879] dark:text-[#D4D7E5]"
                    }`}
                  >
                    {pathway.description}
                  </p>
                </div>
                <div
                  className={`shrink-0 rounded-2xl px-3.5 py-2.5 text-center ${
                    isSelected
                      ? "bg-white/15 text-white ring-1 ring-white/25"
                      : "bg-[#F7F8FC] text-[#080B35] ring-1 ring-[#080B35]/10 dark:bg-[#080B35] dark:text-white dark:ring-white/15"
                  }`}
                >
                  <span className="block font-display text-[22px] font-extrabold leading-none tabular-nums">
                    {pathway.credits}
                  </span>
                  <span className="mt-1 block text-[10px] font-bold uppercase tracking-wider opacity-80">
                    Credits
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Programme Summary Strip */}
      {activePathway && (
        <section
          aria-label="Selected Programme Summary"
          className="flex flex-col gap-3 rounded-2xl border border-[#15D4D9]/40 bg-[#F2FCFD] p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#15D4D9]/35 dark:bg-[#111648]"
        >
          <div className="min-w-0 space-y-0.5">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1A7DF0] dark:text-[#7BF2C0]">
              Active Programme Curriculum
            </p>
            <p className="text-[14.5px] font-extrabold text-[#10122F] dark:text-white">
              {activePathway.title} &mdash; {availableSemesters.length} Semesters (I&ndash;
              {ROMAN_SEMESTERS[availableSemesters[availableSemesters.length - 1]]}) &bull;{" "}
              {activePathway.credits} Credits
            </p>
            <p className="text-[12.5px] text-[#626879] dark:text-[#D4D7E5]">
              {activePathway.id === "degree-3yr"
                ? "Showing Semesters I–VI curriculum exit option including mandatory 2-credit Major Internship (COM6CJ349). Semesters VII–VIII excluded."
                : activePathway.id === "honours-research-4yr"
                ? "Showing Semesters I–VIII research track highlighting COM6CJ306 (Research Foundation), COM8CJ489 (Advanced Methodology), and mandatory 12-credit dissertation (COM8CJ499)."
                : "Showing Semesters I–VIII Honours curriculum with optional 12-credit Project (COM8CJ449) or Core Courses COM8CJ406–408 plus Sem VIII electives."}
            </p>
          </div>
          {activePathway.id === "honours-research-4yr" && (
            <button
              type="button"
              onClick={() => handleJumpToSearch("", "Research")}
              className="shrink-0 rounded-full bg-[#7957F5] px-4 py-2 text-[12px] font-bold text-white transition hover:bg-[#1A7DF0]"
            >
              Show Research Courses
            </button>
          )}
        </section>
      )}

      {/* Revision Selector & Changelog Banner */}
      <RevisionBanner
        revisions={revisions}
        activeRevisionId={activeRevisionId}
        onSelectRevision={handleSelectRevision}
      />

      {/* Search & Filter Toolbar */}
      <section
        aria-label="Filter syllabus courses"
        className="corp-card space-y-4 p-4 sm:p-5"
      >
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <label htmlFor="syllabus-search" className="sr-only">
              Search courses by code or title
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#626879]" />
            <input
              id="syllabus-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by course code (COM2CJ101), title, or module..."
              className="corp-input min-h-[44px] w-full rounded-full py-2.5 pl-10 pr-4 text-[13.5px]"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="syllabus-semester" className="sr-only">
              Filter by semester
            </label>
            <select
              id="syllabus-semester"
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              className="corp-input min-h-[44px] w-full rounded-full px-4 py-2.5 text-[13.5px] font-semibold"
            >
              <option value="all">
                All Semesters (I–{ROMAN_SEMESTERS[availableSemesters[availableSemesters.length - 1]] || "VIII"})
              </option>
              {availableSemesters.map((sem) => (
                <option key={sem} value={String(sem)}>
                  Semester {ROMAN_SEMESTERS[sem]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 md:col-span-3">
            <button
              type="button"
              onClick={expandAllVisible}
              className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1 rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-[12px] font-semibold text-[#10122F] transition hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white dark:hover:bg-[#171D58]"
            >
              <ChevronDown className="h-3.5 w-3.5" />
              Expand
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1 rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-[12px] font-semibold text-[#10122F] transition hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white dark:hover:bg-[#171D58]"
            >
              <ChevronUp className="h-3.5 w-3.5" />
              Collapse
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                title="Clear filters"
                className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-full border border-[#080B35]/12 bg-[#F7F8FC] px-3 py-2 text-[12px] font-semibold text-[#10122F] transition hover:bg-[#E8E8ED] dark:border-white/15 dark:bg-[#080B35] dark:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Course category filter">
            {[
              ...SYLLABUS_FILTER_PILLS,
              ...(selectedPathwayId === "honours-research-4yr" ? ["Research"] : [])
            ].map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategoryFilter(cat)}
                  className={`min-h-[36px] rounded-full px-3.5 py-1.5 text-[12px] font-bold transition ${
                    active
                      ? "bg-[#1A7DF0] text-white shadow-sm"
                      : "border border-[#080B35]/12 bg-white text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white dark:hover:bg-[#171D58]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
          <p className="text-[12px] font-semibold tabular-nums text-[#626879] dark:text-[#D4D7E5]">
            Showing <strong className="text-[#10122F] dark:text-white">{filteredEntries.length}</strong>{" "}
            {filteredEntries.length === 1 ? "course entry" : "course entries"}
          </p>
        </div>
      </section>

      {/* Semester-wise Course Listing */}
      <section id="syllabus-courses-list" aria-label="Semester-wise Syllabus" className="scroll-mt-6 space-y-8">
        {groupedBySemester.length > 0 ? (
          groupedBySemester.map((group) => (
            <div key={`sem-${group.semester}`} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#080B35]/10 pb-2.5 dark:border-white/10">
                <h2 className="font-display text-[20px] font-extrabold text-[#10122F] sm:text-[22px] dark:text-white">
                  Semester {group.roman}
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F7F8FC] px-3 py-1 text-[12px] font-bold tabular-nums text-[#626879] ring-1 ring-[#080B35]/10 dark:bg-[#111648] dark:text-[#D4D7E5] dark:ring-white/15">
                  <BookOpen className="h-3.5 w-3.5 text-[#1A7DF0] dark:text-[#15D4D9]" />
                  {group.items.length} {group.items.length === 1 ? "item" : "items"}
                </span>
              </div>

              <div className="space-y-3">
                {group.items.map((course) => (
                  <CourseAccordionCard
                    key={course.id}
                    course={course}
                    isExpanded={expandedIds.has(course.id)}
                    onToggle={() => toggleExpanded(course.id)}
                    activeRevisionId={activeRevisionId}
                  />
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="corp-card p-10 text-center">
            <p className="text-[14px] font-semibold text-[#10122F] dark:text-white">
              No syllabus courses matched your search or filters.
            </p>
            <p className="mt-1 text-[13px] text-[#626879] dark:text-[#D4D7E5]">
              Try searching another course code (e.g., COM2CJ101, Auditing, GST) or reset filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#1A7DF0] px-5 py-2.5 text-[13px] font-bold text-white transition hover:bg-[#7957F5]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filters
            </button>
          </div>
        )}
      </section>

      {/* Evaluation Pattern Overview */}
      <EvaluationPatternsGrid evaluationPatterns={programme.evaluationPatterns} />

      {/* Elective Specialisation Tracks */}
      <ElectiveSpecialisationsGrid
        specialisations={electiveSpecialisations}
        generalElectives={selectedPathwayId === "degree-3yr" || selectedPathwayId === "honours-research-4yr" ? [] : generalElectives}
        onSelectSpecialisation={(specName) => handleJumpToSearch(specName, "Elective")}
      />

      {/* Minor & Vocational Minor Groups */}
      <MinorGroupsGrid
        groups={visibleMinorGroups}
        activeRevisionId={activeRevisionId}
        upcomingGroups={upcomingMinorGroups}
        onSelectRevision={handleSelectRevision}
        onSelectCourse={(code) => handleJumpToSearch(code, "Minor")}
      />
    </div>
  );
}
