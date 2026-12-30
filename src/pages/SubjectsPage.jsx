import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BookOpen, FileText, FlaskConical, Search, Sparkles, ArrowRight, ClipboardCheck, Layers } from "lucide-react";
import Breadcrumbs from "../components/Breadcrumbs";
import AcademicProfileBar from "../components/academic/AcademicProfileBar";
import { useAcademic } from "../context/AcademicContext";
import { syllabusApi } from "../services/apiClient";
import { getCourseConnections } from "../data/careerCourseMap";

const CATEGORIES = [
  { id: "all", label: "All Categories" },
  { id: "MAJOR", label: "Major" },
  { id: "MAJOR_ELECTIVE", label: "Major Elective" },
  { id: "MINOR", label: "Minor" },
  { id: "VOCATIONAL_MINOR", label: "Vocational Minor" },
  { id: "SEC", label: "SEC" },
  { id: "MDC", label: "MDC" },
  { id: "VAC", label: "VAC" },
  { id: "INTERNSHIP_PROJECT", label: "Internship / Project" }
];

export default function SubjectsPage() {
  const { profile, versionLabel } = useAcademic();
  const [searchParams, setSearchParams] = useSearchParams();
  const [semFilter, setSemFilter] = useState(searchParams.get("sem") || String(profile.semester || "all"));
  const [catFilter, setCatFilter] = useState(searchParams.get("cat") || "all");
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    syllabusApi
      .getCourses(profile.syllabusVersionCode, {
        semester: semFilter,
        category: catFilter,
        q: query
      })
      .then((res) => {
        if (res.ok) {
          setCourses(res.data?.courses || []);
        } else {
          setError(res.error?.message || "Unable to load syllabus courses from backend.");
        }
        setLoading(false);
      });
  }, [profile.syllabusVersionCode, semFilter, catFilter, query]);

  const groupedBySem = useMemo(() => {
    const m = {};
    for (const c of courses) {
      const s = c.semester || 0;
      m[s] = m[s] || [];
      m[s].push(c);
    }
    return Object.entries(m).sort((a, b) => Number(a[0]) - Number(b[0]));
  }, [courses]);

  const handleSem = (val) => {
    setSemFilter(val);
    const next = new URLSearchParams(searchParams);
    if (val === "all") next.delete("sem");
    else next.set("sem", val);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Subjects Catalogue" }]} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#15D4D9]/15 px-3 py-1 text-xs font-bold text-[#0B8F93] dark:text-[#15D4D9]">
            <Layers className="h-3.5 w-3.5" />
            Verified Official Course Catalogue ({versionLabel})
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-[#10122F] dark:text-white">
            B.Com Honours Subjects
          </h1>
          <p className="mt-1 text-sm text-[#555B70] dark:text-[#D4D7E5]">
            Browse every extracted course from your locked syllabus version — Major, Electives, Minors, SEC, MDC, VAC, Internship, and Projects.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/syllabus"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4D9EC] px-3.5 py-2 text-xs font-bold text-[#10122F] hover:bg-[#F4F6FC] dark:border-white/15 dark:text-white"
          >
            <FileText className="h-4 w-4 text-[#7957F5]" />
            Programme Structure
          </Link>
          <Link
            to="/exam-prep"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#10122F] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1E2258] dark:bg-[#15D4D9] dark:text-[#080B35]"
          >
            <ClipboardCheck className="h-4 w-4" />
            Exam Prep & Model Papers
          </Link>
        </div>
      </div>

      <AcademicProfileBar />

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E4E7F2] bg-white p-4 dark:border-white/10 dark:bg-[#0E1348]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSem("all")}
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
              semFilter === "all"
                ? "bg-[#10122F] text-white dark:bg-[#15D4D9] dark:text-[#080B35]"
                : "bg-[#F1F3FA] text-[#555B70] hover:bg-[#E4E7F2] dark:bg-white/10 dark:text-[#D4D7E5]"
            }`}
          >
            All Semesters
          </button>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => handleSem(String(s))}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                semFilter === String(s)
                  ? "bg-[#7957F5] text-white"
                  : "bg-[#F1F3FA] text-[#555B70] hover:bg-[#E4E7F2] dark:bg-white/10 dark:text-[#D4D7E5]"
              }`}
            >
              Sem {s}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7E859C]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search course code, title, or minor group..."
              className="w-full rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] py-2 pl-9 pr-3 text-xs font-medium dark:border-white/15 dark:bg-[#080B35]"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] px-3 py-2 text-xs font-bold dark:border-white/15 dark:bg-[#080B35]"
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <span className="text-xs font-bold text-[#555B70] dark:text-[#B8BFDF]">
            {loading ? "Loading..." : `${courses.length} courses`}
          </span>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
          {error} Make sure the backend server is running (`npm run dev:server`).
        </div>
      )}

      {!loading && !error && courses.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[#CBD2E6] p-10 text-center text-sm text-[#555B70] dark:border-white/20 dark:text-[#B8BFDF]">
          No courses match your filters in syllabus version {versionLabel}.
        </div>
      )}

      <div className="space-y-8">
        {groupedBySem.map(([sem, list]) => (
          <section key={sem} className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-black text-[#10122F] dark:text-white">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#7957F5]/15 text-xs font-black text-[#5C3CD6] dark:text-[#CFC2FF]">
                {sem === "0" ? "—" : sem}
              </span>
              {sem === "0" ? "Other / Unassigned Semester" : `Semester ${sem}`}
              <span className="text-xs font-semibold text-[#7E859C]">({list.length} courses)</span>
            </h2>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {list.map((course) => {
                const conn = getCourseConnections(course);
                return (
                  <div
                    key={course.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#E4E7F2] bg-white p-4 transition hover:border-[#7957F5]/50 hover:shadow-md dark:border-white/10 dark:bg-[#0E1348]"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-md bg-[#10122F] px-2 py-0.5 text-[11px] font-bold text-white dark:bg-[#15D4D9] dark:text-[#080B35]">
                          {course.courseCode}
                        </span>
                        <span className="rounded-full bg-[#F1F3FA] px-2 py-0.5 text-[10px] font-bold uppercase text-[#555B70] dark:bg-white/10 dark:text-[#D4D7E5]">
                          {course.category.replace(/_/g, " ")}
                        </span>
                      </div>
                      <h3 className="mt-2.5 line-clamp-2 text-sm font-extrabold leading-snug text-[#10122F] dark:text-white">
                        {course.title}
                      </h3>
                      {course.specializationOrGroup && (
                        <p className="mt-1 text-[11px] font-semibold text-[#7957F5] dark:text-[#CFC2FF]">
                          {course.specializationOrGroup}
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold text-[#626879] dark:text-[#B8BFDF]">
                        {course.credits != null && <span>{course.credits} Credits</span>}
                        {course.totalHours != null && <span>• {course.totalHours} Hrs</span>}
                        <span>• {course.moduleCount} Modules</span>
                        {course.pdfPageStart && <span>• PDF p.{course.pdfPageStart}–{course.pdfPageEnd}</span>}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#ECEFF7] pt-3 dark:border-white/10">
                      <Link
                        to={`/theory?course=${encodeURIComponent(course.courseCode)}`}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#7957F5] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#6442E2]"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        Theory
                      </Link>
                      <Link
                        to={`/practical-labs?lab=${encodeURIComponent(conn.labId)}&course=${encodeURIComponent(course.courseCode)}`}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#15D4D9] px-2.5 py-1.5 text-xs font-bold text-[#0B8F93] hover:bg-[#15D4D9]/10 dark:text-[#15D4D9]"
                        title="Open related practical lab"
                      >
                        <FlaskConical className="h-3.5 w-3.5" />
                        Lab
                      </Link>
                      <Link
                        to={`/assessments?course=${encodeURIComponent(course.courseCode)}`}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#D4D9EC] px-2.5 py-1.5 text-xs font-bold text-[#10122F] hover:bg-[#F4F6FC] dark:border-white/15 dark:text-white"
                        title="Take topic test"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Test
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
