import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  FlaskConical,
  Plus,
  Search,
  ShieldAlert,
  User,
  Users,
  X
} from "lucide-react";
import Breadcrumbs from "../components/Breadcrumbs";
import { useApp } from "../context/AppContext";
import { facultyApi } from "../services/apiClient";

function fmtDate(val) {
  if (!val) return "—";
  try {
    return new Date(val).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  } catch {
    return String(val).slice(0, 10);
  }
}

export default function FacultyDashboardPage() {
  const { auth } = useApp();
  const userRole = auth?.isAuthenticated ? String(auth?.user?.role || "student").toLowerCase() : null;
  const isAuthorized = userRole === "faculty" || userRole === "admin";

  const [overview, setOverview] = useState(null);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [semFilter, setSemFilter] = useState("all");

  // Individual student review state
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [studentReport, setStudentReport] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportTab, setReportTab] = useState("overview");

  // Assignment creation & grading
  const [form, setForm] = useState({
    versionCode: "uoc-bcom-hons-2026-27",
    courseCode: "COM1CJ101",
    moduleNo: "I",
    title: "",
    assignmentType: "case_study",
    instructions: "",
    maxMarks: 20
  });
  const [reviewMarks, setReviewMarks] = useState({});
  const [reviewNotes, setReviewNotes] = useState({});

  const load = () => {
    facultyApi.getOverview().then((res) => {
      if (res.ok) {
        setOverview(res.data?.overview || null);
        setError("");
      } else {
        setError(res.error?.message || "Faculty or Admin access required.");
      }
    });
  };

  useEffect(() => {
    if (isAuthorized) {
      load();
    } else {
      setOverview(null);
      setSelectedStudentId(null);
      setStudentReport(null);
    }
  }, [isAuthorized]);

  const loadStudentReport = async (studentId) => {
    setSelectedStudentId(studentId);
    setLoadingReport(true);
    setReportTab("overview");
    const res = await facultyApi.getStudentReport(studentId);
    setLoadingReport(false);
    if (res.ok) {
      setStudentReport(res.data?.report || null);
    } else {
      setStudentReport(null);
      setMsg(res.error?.message || "Could not load student report.");
    }
  };

  const filteredStudents = useMemo(() => {
    const list = overview?.students || [];
    const q = searchQuery.trim().toLowerCase();
    return list.filter((s) => {
      if (semFilter !== "all" && String(s.semester) !== String(semFilter)) return false;
      if (!q) return true;
      return (
        String(s.displayName || "").toLowerCase().includes(q) ||
        String(s.email || "").toLowerCase().includes(q) ||
        String(s.admissionYear || "").toLowerCase().includes(q)
      );
    });
  }, [overview?.students, searchQuery, semFilter]);

  const currentStudentIdx = useMemo(
    () => filteredStudents.findIndex((s) => s.id === selectedStudentId),
    [filteredStudents, selectedStudentId]
  );

  const handleStepStudent = (delta) => {
    if (filteredStudents.length === 0) return;
    const nextIdx =
      currentStudentIdx === -1
        ? 0
        : (currentStudentIdx + delta + filteredStudents.length) % filteredStudents.length;
    loadStudentReport(filteredStudents[nextIdx].id);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const res = await facultyApi.createAssignment(form);
    if (res.ok) {
      setMsg("Assignment published successfully.");
      setForm({ ...form, title: "", instructions: "" });
      load();
    } else {
      setMsg(res.error?.message || "Could not create assignment.");
    }
  };

  const handleReview = async (subId) => {
    const res = await facultyApi.reviewSubmission(subId, {
      marksAwarded: Number(reviewMarks[subId] ?? 0),
      instructorFeedback: reviewNotes[subId] || "Reviewed by faculty."
    });
    if (res.ok) {
      setMsg("Submission graded and feedback saved.");
      load();
      if (selectedStudentId) loadStudentReport(selectedStudentId);
    }
  };

  if (auth?.loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm font-semibold text-[#555B70] dark:text-[#D4D7E5]">
        Checking account permissions...
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Faculty Dashboard" }]} />
        <div className="flex flex-col items-start gap-4 rounded-3xl border border-amber-300 bg-amber-50 p-8 text-amber-950 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-100">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-7 w-7 shrink-0 text-amber-600 dark:text-amber-400" />
            <h1 className="text-2xl font-black">Access Restricted</h1>
          </div>
          <p className="text-sm leading-relaxed">
            The <strong>Faculty Dashboard</strong> is restricted to authorized faculty and administrator accounts.
            {auth?.isAuthenticated
              ? " Your current account does not have permission to view this section."
              : " Please sign in with an authorized faculty or admin account to continue."}
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            {!auth?.isAuthenticated && (
              <Link
                to="/login"
                className="rounded-xl bg-[#7957F5] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#6442E2]"
              >
                Sign In
              </Link>
            )}
            <Link
              to="/"
              className="rounded-xl border border-amber-400 px-5 py-2.5 text-xs font-bold text-amber-900 hover:bg-amber-100 dark:text-amber-100 dark:hover:bg-amber-900/40"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Faculty Dashboard" }]} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7957F5]/15 px-3 py-1 text-xs font-bold text-[#5C3CD6] dark:text-[#CFC2FF]">
            Role: {userRole.toUpperCase()} &bull; Protected Console
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-[#10122F] dark:text-white">
            Faculty &amp; Student Assessment Console
          </h1>
          <p className="mt-1 text-sm text-[#555B70] dark:text-[#D4D7E5]">
            Assess each student&apos;s academic details and progress one by one, publish assignments, and grade submissions.
          </p>
        </div>
        {userRole === "admin" && (
          <Link
            to="/admin"
            className="rounded-xl border border-[#D4D9EC] px-4 py-2 text-xs font-bold text-[#10122F] hover:bg-[#F4F6FC] dark:border-white/15 dark:text-white"
          >
            Open Admin Governance &rarr;
          </Link>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-200">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">Unable to Load Faculty Console</p>
            <p className="mt-1 text-xs">{error}</p>
          </div>
        </div>
      )}

      {msg && (
        <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
          <span>{msg}</span>
          <button type="button" onClick={() => setMsg("")} className="opacity-70 hover:opacity-100">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {overview && (
        <div className="space-y-6">
          {/* Enrolled Students Roster */}
          <section className="space-y-4 rounded-3xl border border-[#E4E7F2] bg-white p-6 dark:border-white/10 dark:bg-[#0E1348]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-black text-[#10122F] dark:text-white">
                <Users className="h-5 w-5 text-[#15D4D9]" />
                Enrolled Students ({filteredStudents.length} / {overview.studentCount})
              </h2>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7E859C]" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, email, batch..."
                    className="rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] py-1.5 pl-8 pr-3 text-xs font-medium dark:border-white/15 dark:bg-[#080B35]"
                  />
                </div>
                <select
                  value={semFilter}
                  onChange={(e) => setSemFilter(e.target.value)}
                  className="rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] px-3 py-1.5 text-xs font-bold dark:border-white/15 dark:bg-[#080B35]"
                >
                  <option value="all">All Semesters</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={String(n)}>
                      Sem {n}
                    </option>
                  ))}
                </select>
                {filteredStudents.length > 0 && (
                  <button
                    type="button"
                    onClick={() => loadStudentReport(filteredStudents[0].id)}
                    className="rounded-xl bg-[#7957F5] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#6442E2]"
                  >
                    Start 1-by-1 Review
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#ECEFF7] text-[10px] uppercase text-[#7E859C] dark:border-white/10">
                  <tr>
                    <th className="py-2.5 pr-3">Student</th>
                    <th className="py-2.5 pr-3">Batch / Version</th>
                    <th className="py-2.5 pr-3">Sem</th>
                    <th className="py-2.5 pr-3">Theory</th>
                    <th className="py-2.5 pr-3">Labs Passed</th>
                    <th className="py-2.5 pr-3">Tests (Avg)</th>
                    <th className="py-2.5 pr-3">Assignments</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((s) => {
                    const isSelected = s.id === selectedStudentId;
                    return (
                      <tr
                        key={s.id}
                        className={`border-b border-[#F3F5FA] transition dark:border-white/5 ${
                          isSelected ? "bg-[#7957F5]/10" : "hover:bg-[#F8F9FD] dark:hover:bg-white/5"
                        }`}
                      >
                        <td className="py-2.5 pr-3">
                          <div className="font-bold text-[#10122F] dark:text-white">{s.displayName}</div>
                          <div className="text-[10.5px] text-[#626879] dark:text-[#B8BFDF]">{s.email}</div>
                        </td>
                        <td className="py-2.5 pr-3 font-medium">
                          {s.admissionYear}
                          <div className="text-[10px] text-[#7E859C]">
                            {String(s.versionCode || "").replace("uoc-bcom-hons-", "")}
                          </div>
                        </td>
                        <td className="py-2.5 pr-3 font-bold">Sem {s.semester}</td>
                        <td className="py-2.5 pr-3">{s.lessonsCompleted ?? 0} done</td>
                        <td className="py-2.5 pr-3">{s.labsCompleted}</td>
                        <td className="py-2.5 pr-3">
                          {s.assessmentsTaken}{" "}
                          <span className="font-bold text-[#5C3CD6] dark:text-[#CFC2FF]">
                            ({s.avgScore != null ? `${s.avgScore}%` : "—"})
                          </span>
                        </td>
                        <td className="py-2.5 pr-3">{s.submissionsCount ?? 0}</td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => loadStudentReport(s.id)}
                            className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                              isSelected
                                ? "bg-[#10122F] text-white dark:bg-[#15D4D9] dark:text-[#080B35]"
                                : "bg-[#7957F5]/15 text-[#5C3CD6] hover:bg-[#7957F5] hover:text-white dark:text-[#CFC2FF]"
                            }`}
                          >
                            {isSelected ? "Viewing" : "Assess Progress →"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredStudents.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-6 text-center text-xs text-[#626879]">
                        No students match your current search or filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Individual Student Progress Report Panel */}
          {selectedStudentId && (
            <section className="space-y-5 rounded-3xl border-2 border-[#7957F5]/40 bg-white p-6 shadow-md dark:border-[#15D4D9]/40 dark:bg-[#0E1348]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEFF7] pb-4 dark:border-white/10">
                <div className="flex items-center gap-3">
                  <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#7957F5]/15 text-[#5C3CD6] dark:text-[#CFC2FF]">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-[10.5px] font-black uppercase tracking-wider text-[#7957F5] dark:text-[#15D4D9]">
                      Individual Student Assessment ({currentStudentIdx + 1} of {filteredStudents.length})
                    </div>
                    <h2 className="text-xl font-black text-[#10122F] dark:text-white">
                      {loadingReport
                        ? "Loading student record..."
                        : studentReport?.student?.displayName || "Student Report"}
                    </h2>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleStepStudent(-1)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#D4D9EC] px-3 py-1.5 text-xs font-bold hover:bg-[#F4F6FC] dark:border-white/15"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepStudent(1)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#D4D9EC] px-3 py-1.5 text-xs font-bold hover:bg-[#F4F6FC] dark:border-white/15"
                  >
                    Next <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStudentId(null);
                      setStudentReport(null);
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#D4D9EC] hover:bg-[#F4F6FC] dark:border-white/15"
                    aria-label="Close student report"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {loadingReport ? (
                <div className="py-10 text-center text-sm font-semibold text-[#555B70]">
                  Fetching private student details and progress...
                </div>
              ) : studentReport ? (
                <>
                  {/* Full Student Details Grid */}
                  <div className="grid gap-3 rounded-2xl bg-[#F7F9FF] p-4 text-xs sm:grid-cols-2 lg:grid-cols-4 dark:bg-[#080B35]">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#7E859C]">Email / Account</span>
                      <div className="mt-0.5 font-bold text-[#10122F] dark:text-white">{studentReport.student.email}</div>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#7E859C]">Primary Track</span>
                      <div className="mt-0.5 font-bold text-[#10122F] dark:text-white">{studentReport.student.primaryTrack}</div>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#7E859C]">Batch &amp; Locked Syllabus</span>
                      <div className="mt-0.5 font-bold text-[#10122F] dark:text-white">
                        {studentReport.profile.admissionYear} &bull; {studentReport.profile.syllabusVersionCode}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#7E859C]">Semester / Pathway</span>
                      <div className="mt-0.5 font-bold text-[#10122F] dark:text-white">
                        Sem {studentReport.profile.semester} &bull; {studentReport.profile.pathwayId}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#7E859C]">Major / Minor</span>
                      <div className="mt-0.5 font-bold text-[#10122F] dark:text-white">
                        {studentReport.profile.majorSubject}
                        {studentReport.profile.minorGroup ? ` / ${studentReport.profile.minorGroup}` : ""}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#7E859C]">Language &amp; Mode</span>
                      <div className="mt-0.5 font-bold text-[#10122F] dark:text-white">
                        {studentReport.profile.learningLanguage} &bull; {studentReport.profile.explanationMode}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#7E859C]">Joined Date</span>
                      <div className="mt-0.5 font-bold text-[#10122F] dark:text-white">
                        {fmtDate(studentReport.student.createdAt)}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#7E859C]">Recommended Focus</span>
                      <div className="mt-0.5 font-bold text-[#7957F5] dark:text-[#15D4D9]">
                        {studentReport.stats.recommendedNextCourse}
                      </div>
                    </div>
                  </div>

                  {/* KPI Summary */}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-[#E4E7F2] p-4 dark:border-white/10">
                      <BookOpen className="h-4 w-4 text-[#7957F5]" />
                      <div className="mt-1.5 text-2xl font-black">{studentReport.stats.theoryStats.completed}</div>
                      <div className="text-[11px] font-semibold text-[#626879]">
                        Theory Completed ({studentReport.stats.theoryStats.opened} opened)
                      </div>
                    </div>
                    <div className="rounded-2xl border border-[#E4E7F2] p-4 dark:border-white/10">
                      <FlaskConical className="h-4 w-4 text-[#15D4D9]" />
                      <div className="mt-1.5 text-2xl font-black">{studentReport.stats.practicalStats.completed}</div>
                      <div className="text-[11px] font-semibold text-[#626879]">
                        Labs Passed (Avg: {studentReport.stats.practicalStats.averageScore ?? "—"}%)
                      </div>
                    </div>
                    <div className="rounded-2xl border border-[#E4E7F2] p-4 dark:border-white/10">
                      <ClipboardCheck className="h-4 w-4 text-emerald-500" />
                      <div className="mt-1.5 text-2xl font-black">
                        {studentReport.stats.assessmentStats.averagePercentage ?? "—"}%
                      </div>
                      <div className="text-[11px] font-semibold text-[#626879]">
                        Test Avg ({studentReport.stats.assessmentStats.totalTaken} taken)
                      </div>
                    </div>
                    <div className="rounded-2xl border border-[#E4E7F2] p-4 dark:border-white/10">
                      <ClipboardList className="h-4 w-4 text-amber-500" />
                      <div className="mt-1.5 text-2xl font-black">
                        {studentReport.stats.assignmentStats.submitted}/{studentReport.stats.assignmentStats.total}
                      </div>
                      <div className="text-[11px] font-semibold text-[#626879]">Assignments Submitted</div>
                    </div>
                  </div>

                  {/* Report Detail Tabs */}
                  <div className="flex flex-wrap gap-2 border-b border-[#ECEFF7] pb-2 dark:border-white/10">
                    {[
                      { id: "overview", label: "Weak / Strong Areas" },
                      { id: "lessons", label: `Theory (${studentReport.lessons.length})` },
                      { id: "labs", label: `Practical Labs (${studentReport.labAttempts.length})` },
                      { id: "assessments", label: `Assessments (${studentReport.assessments.length})` },
                      { id: "assignments", label: `Assignments (${studentReport.submissions.length})` },
                      { id: "activity", label: `Career Labs & Activity (${studentReport.careerLabs.length + studentReport.mockExams.length})` }
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setReportTab(t.id)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                          reportTab === t.id
                            ? "bg-[#7957F5] text-white"
                            : "bg-[#F1F3FA] text-[#555B70] hover:bg-[#E4E7F2] dark:bg-white/10 dark:text-[#D4D7E5]"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {/* Tab Contents */}
                  {reportTab === "overview" && (
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="rounded-2xl bg-rose-50/70 p-4 text-xs dark:bg-rose-950/25">
                        <h3 className="font-black text-rose-800 dark:text-rose-200">Weak Courses (&lt;60%)</h3>
                        {studentReport.stats.weakCourses.length === 0 ? (
                          <p className="mt-1 text-[#555B70] dark:text-[#D4D7E5]">No weak courses flagged yet.</p>
                        ) : (
                          <ul className="mt-2 space-y-1">
                            {studentReport.stats.weakCourses.map((c) => (
                              <li key={c.courseCode} className="font-bold">
                                {c.courseCode}: {c.avgScore}% average
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <div className="rounded-2xl bg-emerald-50/70 p-4 text-xs dark:bg-emerald-950/25">
                        <h3 className="font-black text-emerald-800 dark:text-emerald-200">Strong Courses (&ge;75%)</h3>
                        {studentReport.stats.strongCourses.length === 0 ? (
                          <p className="mt-1 text-[#555B70] dark:text-[#D4D7E5]">No strong courses recorded yet.</p>
                        ) : (
                          <ul className="mt-2 space-y-1">
                            {studentReport.stats.strongCourses.map((c) => (
                              <li key={c.courseCode} className="font-bold">
                                {c.courseCode}: {c.avgScore}% average
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  )}

                  {reportTab === "lessons" && (
                    <div className="max-h-72 space-y-2 overflow-y-auto text-xs">
                      {studentReport.lessons.length === 0 ? (
                        <p className="text-[#626879]">No theory lessons opened yet.</p>
                      ) : (
                        studentReport.lessons.map((l, i) => (
                          <div key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F7F9FF] px-3.5 py-2 dark:bg-[#080B35]">
                            <div>
                              <strong>{l.courseCode}</strong> &bull; Mod {l.moduleNo} &bull; {l.topicKey}
                              <span className="ml-2 text-[10px] text-[#7E859C]">
                                ({l.modeUsed}, {l.languageUsed})
                              </span>
                            </div>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${l.status === "completed" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                              {l.status}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {reportTab === "labs" && (
                    <div className="max-h-72 space-y-2 overflow-y-auto text-xs">
                      {studentReport.labAttempts.length === 0 ? (
                        <p className="text-[#626879]">No practical lab attempts yet.</p>
                      ) : (
                        studentReport.labAttempts.map((l) => (
                          <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F7F9FF] px-3.5 py-2 dark:bg-[#080B35]">
                            <div>
                              <strong>{l.labId}</strong> ({l.courseCode || "—"}) &bull; {l.difficulty} &bull; Try #{l.attemptNo}
                              <span className="ml-2 text-[10px] text-[#7E859C]">{fmtDate(l.completedAt)}</span>
                            </div>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${l.passed ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>
                              {l.score}% {l.passed ? "Passed" : "Retry"}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {reportTab === "assessments" && (
                    <div className="max-h-72 space-y-2 overflow-y-auto text-xs">
                      {studentReport.assessments.length === 0 ? (
                        <p className="text-[#626879]">No practice assessments taken yet.</p>
                      ) : (
                        studentReport.assessments.map((a) => (
                          <div key={a.attemptId} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F7F9FF] px-3.5 py-2 dark:bg-[#080B35]">
                            <div>
                              <strong>{a.title}</strong> ({a.assessmentType}) &bull; {a.marksObtained}/{a.totalMarks}
                              <span className="ml-2 text-[10px] text-[#7E859C]">{fmtDate(a.submittedAt)}</span>
                            </div>
                            <span className="font-black text-[#5C3CD6] dark:text-[#CFC2FF]">{a.percentage}%</span>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {reportTab === "assignments" && (
                    <div className="space-y-3 text-xs">
                      {studentReport.submissions.length === 0 ? (
                        <p className="text-[#626879]">No assignment submissions yet.</p>
                      ) : (
                        studentReport.submissions.map((sub) => (
                          <div key={sub.id} className="rounded-2xl bg-[#F7F9FF] p-4 dark:bg-[#080B35]">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <strong>
                                {sub.assignmentTitle} ({sub.courseCode}) &bull; Mod {sub.moduleNo}
                              </strong>
                              <span className="font-bold text-[#7957F5]">
                                {sub.status === "reviewed"
                                  ? `Graded: ${sub.marksAwarded}/${sub.maxMarks}`
                                  : "Pending Review"}
                              </span>
                            </div>
                            <p className="mt-2 whitespace-pre-wrap text-[#3A4158] dark:text-[#D4D7E5]">
                              {sub.contentText}
                            </p>
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <input
                                type="number"
                                max={sub.maxMarks}
                                min={0}
                                placeholder={`Marks / ${sub.maxMarks}`}
                                value={reviewMarks[sub.id] ?? sub.marksAwarded ?? ""}
                                onChange={(e) => setReviewMarks({ ...reviewMarks, [sub.id]: e.target.value })}
                                className="w-28 rounded-lg border border-[#D4D9EC] bg-white px-2 py-1.5 text-xs dark:bg-[#0E1348]"
                              />
                              <input
                                type="text"
                                placeholder="Faculty feedback..."
                                value={reviewNotes[sub.id] ?? sub.instructorFeedback ?? ""}
                                onChange={(e) => setReviewNotes({ ...reviewNotes, [sub.id]: e.target.value })}
                                className="flex-1 rounded-lg border border-[#D4D9EC] bg-white px-3 py-1.5 text-xs dark:bg-[#0E1348]"
                              />
                              <button
                                type="button"
                                onClick={() => handleReview(sub.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Save Grade
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {reportTab === "activity" && (
                    <div className="grid gap-4 md:grid-cols-2 text-xs">
                      <div className="space-y-2">
                        <h3 className="font-black text-[#10122F] dark:text-white">
                          Career Practice Labs ({studentReport.careerLabs.length})
                        </h3>
                        {studentReport.careerLabs.length === 0 ? (
                          <p className="text-[#626879]">No career practice lab attempts yet.</p>
                        ) : (
                          studentReport.careerLabs.slice(0, 10).map((c, i) => (
                            <div key={i} className="flex justify-between rounded-xl bg-[#F7F9FF] px-3 py-2 dark:bg-[#080B35]">
                              <span><strong>{c.lab_name}</strong> ({c.difficulty})</span>
                              <span className="font-bold">{c.score}%</span>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="space-y-2">
                        <h3 className="font-black text-[#10122F] dark:text-white">
                          Mock Exams ({studentReport.mockExams.length})
                        </h3>
                        {studentReport.mockExams.length === 0 ? (
                          <p className="text-[#626879]">No mock exams submitted yet.</p>
                        ) : (
                          studentReport.mockExams.slice(0, 10).map((e, i) => (
                            <div key={i} className="flex justify-between rounded-xl bg-[#F7F9FF] px-3 py-2 dark:bg-[#080B35]">
                              <span><strong>{e.exam_name}</strong> ({e.mode})</span>
                              <span className="font-bold">{e.normalized_pct}%</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </>
              ) : null}
            </section>
          )}

          {/* Create Assignment & All Submissions */}
          <div className="grid gap-6 lg:grid-cols-2">
            <form
              onSubmit={handleCreate}
              className="space-y-3 rounded-3xl border border-[#E4E7F2] bg-white p-6 dark:border-white/10 dark:bg-[#0E1348]"
            >
              <h2 className="flex items-center gap-2 text-base font-black text-[#10122F] dark:text-white">
                <Plus className="h-4 w-4 text-[#7957F5]" />
                Publish New Assignment
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={form.versionCode}
                  onChange={(e) => setForm({ ...form, versionCode: e.target.value })}
                  className="rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] px-3 py-2 text-xs font-bold dark:bg-[#080B35]"
                >
                  <option value="uoc-bcom-hons-2024-25">2024-25 Syllabus</option>
                  <option value="uoc-bcom-hons-2026-27">2026-27 Syllabus</option>
                </select>
                <input
                  value={form.courseCode}
                  onChange={(e) => setForm({ ...form, courseCode: e.target.value })}
                  placeholder="Course Code (e.g. COM1CJ101)"
                  className="rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] px-3 py-2 text-xs font-bold dark:bg-[#080B35]"
                />
              </div>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Assignment title"
                className="w-full rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] px-3 py-2 text-xs font-bold dark:bg-[#080B35]"
              />
              <textarea
                required
                rows={3}
                value={form.instructions}
                onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                placeholder="Instructions & evaluation expectations..."
                className="w-full rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] p-3 text-xs dark:bg-[#080B35]"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#7957F5] px-4 py-2 text-xs font-bold text-white hover:bg-[#6442E2]"
              >
                Publish Assignment
              </button>
            </form>

            <div className="space-y-3 rounded-3xl border border-[#E4E7F2] bg-white p-6 dark:border-white/10 dark:bg-[#0E1348]">
              <h2 className="flex items-center gap-2 text-base font-black text-[#10122F] dark:text-white">
                <ClipboardList className="h-4 w-4 text-emerald-500" />
                Recent Submissions Queue ({overview.submissions.length})
              </h2>
              {overview.submissions.length === 0 ? (
                <p className="text-xs text-[#626879]">No student assignment submissions yet.</p>
              ) : (
                <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                  {overview.submissions.map((sub) => (
                    <div key={sub.id} className="rounded-2xl bg-[#F7F9FF] p-3.5 text-xs dark:bg-[#080B35]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong>
                          {sub.studentName} &mdash; {sub.assignmentTitle} ({sub.courseCode})
                        </strong>
                        <span className="font-bold text-[#7957F5]">{sub.status}</span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[#3A4158] dark:text-[#D4D7E5]">{sub.contentText}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          max={sub.maxMarks}
                          min={0}
                          placeholder={`/ ${sub.maxMarks}`}
                          value={reviewMarks[sub.id] ?? sub.marksAwarded ?? ""}
                          onChange={(e) => setReviewMarks({ ...reviewMarks, [sub.id]: e.target.value })}
                          className="w-20 rounded-lg border border-[#D4D9EC] bg-white px-2 py-1 text-xs dark:bg-[#0E1348]"
                        />
                        <input
                          type="text"
                          placeholder="Feedback..."
                          value={reviewNotes[sub.id] ?? sub.instructorFeedback ?? ""}
                          onChange={(e) => setReviewNotes({ ...reviewNotes, [sub.id]: e.target.value })}
                          className="flex-1 rounded-lg border border-[#D4D9EC] bg-white px-2.5 py-1 text-xs dark:bg-[#0E1348]"
                        />
                        <button
                          type="button"
                          onClick={() => handleReview(sub.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white"
                        >
                          <CheckCircle2 className="h-3 w-3" /> Save
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
