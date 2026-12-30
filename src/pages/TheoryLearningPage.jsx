import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  FlaskConical,
  Languages,
  RefreshCw,
  Sparkles,
  Award
} from "lucide-react";
import Breadcrumbs from "../components/Breadcrumbs";
import AcademicProfileBar from "../components/academic/AcademicProfileBar";
import { EXPLANATION_MODES, LANGUAGE_OPTIONS, useAcademic } from "../context/AcademicContext";
import { useApp } from "../context/AppContext";
import { academicApi, syllabusApi } from "../services/apiClient";
import { getCourseConnections } from "../data/careerCourseMap";

function buildTopicLessonContent(course, mod, unit, topic, mode, lang) {
  const title = topic || unit?.content || mod?.title || "Topic";
  const courseTitle = course?.officialCourseTitle || course?.courseCode || "Course";
  const modLabel = `Module ${mod?.moduleNo || "I"} — ${mod?.title || ""}`;

  const langPrefix = {
    en: "",
    simple_en: "[Simple English] ",
    ml: "[മലയാളം സഹായ കുറിപ്പ് — സാങ്കേതിക പദങ്ങൾ ഇംഗ്ലീഷിൽ നിലനിർത്തിയിരിക്കുന്നു] ",
    en_ml: "[English + മലയാളം Mixed] "
  }[lang] || "";

  const mlNote =
    lang === "ml" || lang === "en_ml"
      ? `ഈ വിഷയം (${title}) ${courseTitle} എന്ന പേപ്പറിന്റെ ഭാഗമാണ്. പരീക്ഷയ്ക്ക് ഉത്തരം എഴുതുമ്പോൾ പ്രധാന നിർവചനം (Definition), ആശയങ്ങളുടെ പട്ടിക (Key Points), ഒരു ബിസിനസ് ഉദാഹരണം (Example), ഉപസംഹാരം (Conclusion) എന്നിവ വ്യക്തമായി ഉൾപ്പെടുത്തുക.`
      : "";

  const modeCopy = {
    beginner: {
      heading: "Simple Introduction (Beginner Level)",
      body: `${langPrefix}Start by thinking of "${title}" as one building block of ${courseTitle}. Before memorizing terms, ask: what business problem does this concept solve in daily life?`,
      points: [
        `Core idea: Understand the meaning of ${title} in 1–2 plain sentences.`,
        `Why it matters: Managers, accountants, and business owners use this concept to make smarter decisions.`,
        `Study tip: Link it to a familiar Kerala/Indian business such as a supermarket, bank, or startup.`
      ]
    },
    student: {
      heading: "University-Level Explanation (Student Mode)",
      body: `${langPrefix}Under the University of Calicut B.Com Honours syllabus (${modLabel}), "${title}" forms part of Unit ${unit?.unitNo || "1"}. Focus on conceptual clarity, official terminology, and logical sequence.`,
      points: [
        `Definition & Scope: Clearly state the academic meaning and boundaries of ${title}.`,
        `Key Components: Break the official syllabus unit into sub-points for structured revision.`,
        `Course Outcome Link: Connect this topic directly to the CO statements listed for ${course?.officialCourseCode}.`
      ]
    },
    detailed: {
      heading: "Comprehensive Academic Explanation (Detailed Mode)",
      body: `${langPrefix}Detailed coverage of "${title}" within ${courseTitle} requires connecting theoretical foundations, procedural steps, regulatory/standard alignment (where applicable), and analytical evaluation.`,
      points: [
        `Theoretical Foundation: Trace the origin, principles, and assumptions behind ${title}.`,
        `Step-by-Step Application: Map inputs, rules/methods, and expected outputs systematically.`,
        `Critical Evaluation: Identify strengths, limitations, and edge cases in Indian corporate context.`
      ]
    },
    practical: {
      heading: "Business & Workplace Application (Practical Mode)",
      body: `${langPrefix}In real workplaces, "${title}" is rarely a paragraph in a textbook — it is a spreadsheet model, decision memo, compliance check, or customer analysis task.`,
      points: [
        `Practical Scenario: Apply ${title} inside the paired Interactive Practical Lab for hands-on scoring.`,
        `Documentation: Record workings, formulas, or assumptions cleanly just like an audit/finance workpaper.`,
        `Industry Use: See the Career & Industry Connection panel below for exact job roles using this skill.`
      ]
    },
    exam_prep: {
      heading: "Exam Answer-Writing Strategy (Exam Prep Mode)",
      body: `${langPrefix}For University semester examinations, structure answers on "${title}" cleanly so evaluators can award full marks quickly.`,
      points: [
        `Introduction (2–3 lines): Define ${title} accurately using official syllabus terminology.`,
        `Main Body (Bullet Headings): Present 4–6 clear subheadings with brief explanations or comparison tables.`,
        `Example / Diagram & Conclusion: Add one crisp Indian business example or neat flowchart, then conclude in 2 lines.`
      ]
    }
  }[mode] || {};

  return { ...modeCopy, mlNote, title, modLabel };
}

function downloadStudyNotes(course, mod, topicContent, connections) {
  const lines = [
    `# ${course.officialCourseCode} — ${course.officialCourseTitle}`,
    `Official Source: ${course.sourcePdf} (PDF pp. ${course.pdfPageStart}–${course.pdfPageEnd}) | Version: ${course.versionLabel}`,
    `Module ${mod.moduleNo}: ${mod.title}`,
    "",
    `## Topic: ${topicContent.title}`,
    `### ${topicContent.heading}`,
    topicContent.body,
    topicContent.mlNote ? `\n${topicContent.mlNote}\n` : "",
    "### Key Study Points",
    ...topicContent.points.map((p) => `- ${p}`),
    "",
    "### Revision Notes",
    `- Unit Content (Official Syllabus): ${mod.units?.map((u) => `Unit ${u.unitNo}: ${u.content}`).join(" | ") || "-"}`,
    "",
    "### References (Official Syllabus)",
    ...(course.references || []).slice(0, 8).map((r, i) => `${i + 1}. ${r}`),
    "",
    "---",
    "### Additional Career Connection (Not Official Syllabus)",
    `Related Career Area: ${connections.deptName}`,
    `Skills: ${connections.skills.join(", ")}`,
    `Workplace Example: ${connections.workplaceExample}`
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${course.officialCourseCode}_Mod${mod.moduleNo}_Notes.md`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function TheoryLearningPage() {
  const { auth } = useApp();
  const { profile, versionLabel, updateProfile } = useAcademic();
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [selectedCode, setSelectedCode] = useState(searchParams.get("course") || "");
  const [courseDetail, setCourseDetail] = useState(null);
  const [activeModIdx, setActiveModIdx] = useState(0);
  const [activeUnitIdx, setActiveUnitIdx] = useState(0);
  const [activeTopicIdx, setActiveTopicIdx] = useState(0);
  const [lessonProgress, setLessonProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusToast, setStatusToast] = useState("");

  const mode = profile.explanationMode || "student";
  const lang = profile.learningLanguage || "en";

  useEffect(() => {
    syllabusApi.getCourses(profile.syllabusVersionCode, {}).then((res) => {
      if (res.ok && res.data?.courses?.length) {
        setCourses(res.data.courses);
        if (!selectedCode) {
          const semMatch = res.data.courses.find((c) => c.semester === profile.semester && c.category === "MAJOR");
          setSelectedCode(semMatch?.courseCode || res.data.courses[0].courseCode);
        }
      }
      setLoading(false);
    });
  }, [profile.syllabusVersionCode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!selectedCode) return;
    setLoading(true);
    syllabusApi.getCourse(profile.syllabusVersionCode, selectedCode).then((res) => {
      if (res.ok && res.data?.course) {
        setCourseDetail(res.data.course);
        setActiveModIdx(0);
        setActiveUnitIdx(0);
        setActiveTopicIdx(0);
      } else {
        setCourseDetail(null);
      }
      setLoading(false);
    });
    if (auth?.isAuthenticated) {
      academicApi.getLessons(profile.syllabusVersionCode, selectedCode).then((r) => {
        if (r.ok) setLessonProgress(r.data?.lessons || []);
      });
    }
  }, [profile.syllabusVersionCode, selectedCode, auth?.isAuthenticated]);

  const modules = courseDetail?.modules || [];
  const activeMod = modules[activeModIdx] || null;
  const units = activeMod?.units || [];
  const activeUnit = units[activeUnitIdx] || null;
  const topics = activeUnit?.topics?.length ? activeUnit.topics : activeUnit ? [activeUnit.content] : [];
  const activeTopic = topics[activeTopicIdx] || activeMod?.title || "";
  const topicKey = `u${activeUnit?.unitNo || activeUnitIdx + 1}_t${activeTopicIdx + 1}`;

  const progressEntry = useMemo(
    () =>
      lessonProgress.find(
        (l) =>
          l.course_code === courseDetail?.officialCourseCode &&
          String(l.module_no) === String(activeMod?.moduleNo || activeModIdx + 1) &&
          l.topic_key === topicKey
      ),
    [lessonProgress, courseDetail, activeMod, activeModIdx, topicKey]
  );

  const handleTrackLesson = async (status) => {
    if (!courseDetail || !activeMod) return;
    if (auth?.isAuthenticated) {
      const r = await academicApi.saveLessonProgress({
        versionCode: profile.syllabusVersionCode,
        courseId: courseDetail.id,
        courseCode: courseDetail.officialCourseCode,
        moduleNo: String(activeMod.moduleNo || activeModIdx + 1),
        topicKey,
        status,
        modeUsed: mode,
        languageUsed: lang
      });
      if (r.ok) setLessonProgress(r.data?.lessons || []);
    } else {
      const localKey = `commercia_guest_lessons_${profile.syllabusVersionCode}`;
      const list = JSON.parse(localStorage.getItem(localKey) || "[]");
      const entry = {
        course_code: courseDetail.officialCourseCode,
        module_no: String(activeMod.moduleNo || activeModIdx + 1),
        topic_key: topicKey,
        status: status === "revised" ? "completed" : status,
        revision_count: status === "revised" ? 1 : 0
      };
      const updated = [
        entry,
        ...list.filter(
          (x) => !(x.course_code === entry.course_code && x.module_no === entry.module_no && x.topic_key === entry.topic_key)
        )
      ];
      localStorage.setItem(localKey, JSON.stringify(updated));
      setLessonProgress(updated);
    }
    setStatusToast(status === "completed" ? "Marked topic as completed!" : "Added to revision history!");
    setTimeout(() => setStatusToast(""), 2500);
  };

  const askSanta = () => {
    const prompt = `Explain "${activeTopic}" from ${courseDetail?.officialCourseCode} (${courseDetail?.officialCourseTitle}) Module ${activeMod?.moduleNo} in ${mode} mode (${lang}). Include official source page reference.`;
    window.dispatchEvent(new CustomEvent("commercia:open-santa", { detail: { prompt } }));
  };

  const topicContent = useMemo(
    () => buildTopicLessonContent(courseDetail, activeMod, activeUnit, activeTopic, mode, lang),
    [courseDetail, activeMod, activeUnit, activeTopic, mode, lang]
  );

  const connections = useMemo(() => getCourseConnections(courseDetail), [courseDetail]);

  const handleSelectCourse = (code) => {
    setSelectedCode(code);
    const next = new URLSearchParams(searchParams);
    next.set("course", code);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs
        items={[
          { label: "Home", to: "/" },
          { label: "Subjects", to: "/subjects" },
          { label: "Theory Learning" }
        ]}
      />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7957F5]/15 px-3 py-1 text-xs font-bold text-[#5C3CD6] dark:text-[#CFC2FF]">
            <BookOpen className="h-3.5 w-3.5" />
            Syllabus-Driven Theory Learning ({versionLabel})
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-[#10122F] dark:text-white">
            Theory Learning Workspace
          </h1>
          <p className="mt-1 text-sm text-[#555B70] dark:text-[#D4D7E5]">
            Navigate Semester → Subject → Module → Unit → Topic → Lesson with 5 learning levels and multilingual support.
          </p>
        </div>

        <select
          value={selectedCode}
          onChange={(e) => handleSelectCourse(e.target.value)}
          className="max-w-md rounded-xl border border-[#D4D9EC] bg-white px-3.5 py-2 text-xs font-bold text-[#10122F] dark:border-white/15 dark:bg-[#0E1348] dark:text-white"
        >
          {courses.map((c) => (
            <option key={c.id} value={c.courseCode}>
              Sem {c.semester || "-"} | {c.courseCode} — {c.title}
            </option>
          ))}
        </select>
      </div>

      <AcademicProfileBar showModeAndLang />

      {loading && <div className="py-16 text-center text-sm font-semibold text-[#555B70]">Loading official syllabus module...</div>}

      {!loading && courseDetail && (
        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          {/* Left Module / Unit Tree */}
          <aside className="space-y-3 rounded-2xl border border-[#E4E7F2] bg-white p-4 dark:border-white/10 dark:bg-[#0E1348]">
            <div className="border-b border-[#ECEFF7] pb-3 dark:border-white/10">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#7957F5]">
                {courseDetail.officialCourseCode} • Sem {courseDetail.semester}
              </div>
              <h2 className="mt-1 text-sm font-black text-[#10122F] dark:text-white">
                {courseDetail.officialCourseTitle}
              </h2>
              <p className="mt-1 text-[11px] text-[#626879] dark:text-[#B8BFDF]">
                Official PDF p.{courseDetail.pdfPageStart}–{courseDetail.pdfPageEnd}
              </p>
            </div>

            {modules.length === 0 ? (
              <p className="text-xs text-[#626879] dark:text-[#B8BFDF]">
                This course is guideline-based or has no modular breakdown in the PDF. Refer to the Course Summary & Evaluation Rubric.
              </p>
            ) : (
              <div className="max-h-[580px] space-y-2 overflow-y-auto pr-1">
                {modules.map((m, mIdx) => (
                  <div key={mIdx} className="rounded-xl border border-[#ECEFF7] p-2 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveModIdx(mIdx);
                        setActiveUnitIdx(0);
                        setActiveTopicIdx(0);
                      }}
                      className={`w-full rounded-lg px-2 py-1.5 text-left text-xs font-extrabold transition ${
                        activeModIdx === mIdx
                          ? "bg-[#7957F5] text-white"
                          : "text-[#10122F] hover:bg-[#F3F5FC] dark:text-white dark:hover:bg-white/10"
                      }`}
                    >
                      Mod {m.moduleNo}: {m.title.slice(0, 56)}
                      {m.hours ? <span className="ml-1 opacity-75">({m.hours}h)</span> : null}
                    </button>
                    {activeModIdx === mIdx && (m.units || []).length > 0 && (
                      <div className="mt-1.5 space-y-1 pl-2">
                        {m.units.map((u, uIdx) => (
                          <button
                            key={uIdx}
                            type="button"
                            onClick={() => {
                              setActiveUnitIdx(uIdx);
                              setActiveTopicIdx(0);
                            }}
                            className={`block w-full rounded-md px-2 py-1 text-left text-[11px] font-semibold transition ${
                              activeUnitIdx === uIdx
                                ? "bg-[#15D4D9]/20 text-[#0B7C80] dark:text-[#15D4D9]"
                                : "text-[#555B70] hover:bg-[#F4F6FC] dark:text-[#C4CBE8] dark:hover:bg-white/5"
                            }`}
                          >
                            Unit {u.unitNo}: {u.content.slice(0, 55)}{u.content.length > 55 ? "…" : ""}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </aside>

          {/* Main Lesson Pane */}
          <div className="space-y-5">
            {/* Mode & Language Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4E7F2] bg-white p-4 dark:border-white/10 dark:bg-[#0E1348]">
              <div className="flex flex-wrap gap-1.5">
                {EXPLANATION_MODES.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => updateProfile({ explanationMode: m.value })}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                      mode === m.value
                        ? "bg-[#10122F] text-white dark:bg-[#15D4D9] dark:text-[#080B35]"
                        : "bg-[#F1F3FA] text-[#555B70] hover:bg-[#E4E7F2] dark:bg-white/10 dark:text-[#D4D7E5]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <Languages className="h-4 w-4 text-[#7957F5]" />
                <select
                  value={lang}
                  onChange={(e) => updateProfile({ learningLanguage: e.target.value })}
                  className="rounded-lg border border-[#D4D9EC] bg-[#F8F9FD] px-2.5 py-1 text-xs font-bold dark:border-white/15 dark:bg-[#080B35]"
                >
                  {LANGUAGE_OPTIONS.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Official Syllabus Topic Pills */}
            {topics.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {topics.map((t, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveTopicIdx(idx)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      activeTopicIdx === idx
                        ? "border-[#7957F5] bg-[#7957F5]/10 text-[#5C3CD6] dark:text-[#CFC2FF]"
                        : "border-[#E4E7F2] bg-white text-[#555B70] hover:border-[#7957F5]/40 dark:border-white/10 dark:bg-[#0E1348] dark:text-[#D4D7E5]"
                    }`}
                  >
                    {t.slice(0, 46)}{t.length > 46 ? "…" : ""}
                  </button>
                ))}
              </div>
            )}

            {/* Official Lesson Card */}
            <article className="space-y-5 rounded-3xl border border-[#E4E7F2] bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0E1348]">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#ECEFF7] pb-4 dark:border-white/10">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
                      Official Syllabus Source
                    </span>
                    <span className="text-[#626879] dark:text-[#B8BFDF]">
                      {courseDetail.sourcePdf} • pp. {courseDetail.pdfPageStart}–{courseDetail.pdfPageEnd}
                    </span>
                  </div>
                  <h2 className="mt-2 text-2xl font-black text-[#10122F] dark:text-white">
                    {topicContent.title}
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-[#7957F5] dark:text-[#CFC2FF]">
                    {topicContent.modLabel}
                  </p>
                </div>

                {progressEntry?.status === "completed" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Completed
                  </span>
                )}
              </div>

              {courseDetail.courseSummary && (
                <div className="rounded-2xl bg-[#F7F9FF] p-4 text-xs leading-relaxed text-[#383F55] dark:bg-[#080B35] dark:text-[#D4D7E5]">
                  <span className="font-black uppercase tracking-wider text-[#5C3CD6] dark:text-[#CFC2FF]">
                    Official Course Summary:{" "}
                  </span>
                  {courseDetail.courseSummary}
                </div>
              )}

              {activeUnit && (
                <div className="rounded-2xl border border-[#DCE2F5] bg-[#FAFBFF] p-4 dark:border-white/10 dark:bg-white/5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#555B70] dark:text-[#B8BFDF]">
                    Official Unit {activeUnit.unitNo} Syllabus Text
                  </div>
                  <p className="mt-1 text-sm font-semibold leading-relaxed text-[#10122F] dark:text-white">
                    {activeUnit.content}
                  </p>
                </div>
              )}

              <div className="space-y-3">
                <h3 className="text-base font-black text-[#10122F] dark:text-white">
                  {topicContent.heading}
                </h3>
                <p className="text-sm leading-relaxed text-[#3A4158] dark:text-[#D4D7E5]">
                  {topicContent.body}
                </p>
                {topicContent.mlNote && (
                  <p className="rounded-xl border border-[#15D4D9]/30 bg-[#15D4D9]/10 p-3 text-sm leading-relaxed text-[#0C5E61] dark:text-[#B4F6F8]">
                    {topicContent.mlNote}
                  </p>
                )}
                <ul className="space-y-2 pt-1">
                  {topicContent.points.map((pt, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 rounded-xl bg-[#F7F9FF] px-3.5 py-2.5 text-sm text-[#1F243B] dark:bg-white/5 dark:text-[#E2E6F7]"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#7957F5] text-[10px] font-black text-white">
                        {i + 1}
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Action Buttons connecting Theory -> Practical -> Assessment -> SANTA */}
              <div className="flex flex-wrap items-center gap-2.5 border-t border-[#ECEFF7] pt-4 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => handleTrackLesson("completed")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Mark Complete
                </button>
                <button
                  type="button"
                  onClick={() => handleTrackLesson("revised")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4D9EC] px-3.5 py-2 text-xs font-bold text-[#10122F] hover:bg-[#F4F6FC] dark:border-white/15 dark:text-white"
                >
                  <RefreshCw className="h-4 w-4" />
                  Log Revision
                </button>
                <button
                  type="button"
                  onClick={askSanta}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#7957F5] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#6442E2]"
                >
                  <Sparkles className="h-4 w-4" />
                  Ask SANTA AI
                </button>
                <Link
                  to={`/practical-labs?lab=${encodeURIComponent(connections.labId)}&course=${encodeURIComponent(courseDetail.officialCourseCode)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#15D4D9] px-3.5 py-2 text-xs font-bold text-[#080B35] hover:opacity-90"
                >
                  <FlaskConical className="h-4 w-4" />
                  Open Practical Lab
                </Link>
                <Link
                  to={`/assessments?course=${encodeURIComponent(courseDetail.officialCourseCode)}&module=${encodeURIComponent(activeMod?.moduleNo || "I")}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#7957F5] px-3.5 py-2 text-xs font-bold text-[#5C3CD6] hover:bg-[#7957F5]/10 dark:text-[#CFC2FF]"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  Take Topic Test
                </Link>
                {activeMod && (
                  <button
                    type="button"
                    onClick={() => downloadStudyNotes(courseDetail, activeMod, topicContent, connections)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4D9EC] px-3 py-2 text-xs font-bold text-[#10122F] hover:bg-[#F4F6FC] dark:border-white/15 dark:text-white"
                  >
                    <Download className="h-4 w-4" />
                    Download Notes
                  </button>
                )}
              </div>

              {statusToast && (
                <div className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                  {statusToast}
                </div>
              )}
            </article>

            {/* Course Outcomes & Official References */}
            <div className="grid gap-4 md:grid-cols-2">
              <section className="rounded-2xl border border-[#E4E7F2] bg-white p-5 dark:border-white/10 dark:bg-[#0E1348]">
                <h3 className="flex items-center gap-2 text-sm font-black text-[#10122F] dark:text-white">
                  <FileText className="h-4 w-4 text-[#7957F5]" />
                  Official Course Outcomes ({courseDetail.courseOutcomes?.length || 0})
                </h3>
                <ul className="mt-3 space-y-2 text-xs text-[#4A5068] dark:text-[#D4D7E5]">
                  {(courseDetail.courseOutcomes || []).slice(0, 6).map((co, i) => (
                    <li key={i} className="rounded-lg bg-[#F7F9FF] p-2.5 dark:bg-white/5">
                      <span className="font-black text-[#5C3CD6] dark:text-[#CFC2FF]">{co.coCode}: </span>
                      {co.statement}
                    </li>
                  ))}
                  {(!courseDetail.courseOutcomes || courseDetail.courseOutcomes.length === 0) && (
                    <li className="italic text-[#7E859C]">No separate CO rows printed for this record in the source PDF.</li>
                  )}
                </ul>
              </section>

              <section className="rounded-2xl border border-[#E4E7F2] bg-white p-5 dark:border-white/10 dark:bg-[#0E1348]">
                <h3 className="flex items-center gap-2 text-sm font-black text-[#10122F] dark:text-white">
                  <Award className="h-4 w-4 text-[#15D4D9]" />
                  Official Prescribed References ({courseDetail.references?.length || 0})
                </h3>
                <ol className="mt-3 list-decimal space-y-1.5 pl-4 text-xs text-[#4A5068] dark:text-[#D4D7E5]">
                  {(courseDetail.references || []).slice(0, 8).map((ref, i) => (
                    <li key={i}>{ref}</li>
                  ))}
                  {(!courseDetail.references || courseDetail.references.length === 0) && (
                    <li className="list-none italic text-[#7E859C]">No prescribed references extracted for this component.</li>
                  )}
                </ol>
              </section>
            </div>

            {/* Clearly separated Career & Industry Connection */}
            <section className="rounded-2xl border border-[#15D4D9]/35 bg-[#F2FEFE] p-5 dark:border-[#15D4D9]/30 dark:bg-[#0B1E3E]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-black text-[#0B5D60] dark:text-[#8DF3F5]">
                  <Briefcase className="h-4 w-4" />
                  Additional Career & Industry Learning (Outside Official Syllabus)
                </h3>
                <Link
                  to={`/departments/${connections.deptId}`}
                  className="text-xs font-bold text-[#0B7C80] underline dark:text-[#15D4D9]"
                >
                  Explore {connections.deptName} →
                </Link>
              </div>
              <p className="mt-2 text-xs text-[#2B4E52] dark:text-[#D0EBF0]">
                <strong>Workplace Application:</strong> {connections.workplaceExample}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {connections.skills.map((s) => (
                  <span key={s} className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#0B5D60] shadow-sm dark:bg-white/10 dark:text-[#B4F6F8]">
                    {s}
                  </span>
                ))}
                {connections.certifications.map((c) => (
                  <span key={c} className="rounded-full bg-[#7957F5]/15 px-2.5 py-1 text-[11px] font-bold text-[#5C3CD6] dark:text-[#CFC2FF]">
                    Cert: {c}
                  </span>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
