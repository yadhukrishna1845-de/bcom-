import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ClipboardList, Plus, ShieldAlert, Users } from "lucide-react";
import Breadcrumbs from "../components/Breadcrumbs";
import { useApp } from "../context/AppContext";
import { facultyApi } from "../services/apiClient";

export default function FacultyDashboardPage() {
  const { auth } = useApp();
  const userRole = auth?.isAuthenticated ? String(auth?.user?.role || "student").toLowerCase() : null;
  const isAuthorized = userRole === "faculty" || userRole === "admin";
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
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
    }
  }, [isAuthorized]);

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
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Faculty Dashboard" }]} />

      <div>
        <h1 className="text-3xl font-black tracking-tight text-[#10122F] dark:text-white">
          Faculty Management Dashboard
        </h1>
        <p className="mt-1 text-sm text-[#555B70] dark:text-[#D4D7E5]">
          Create syllabus-linked assignments, review student submissions, assign feedback & marks, and monitor cohort progress.
        </p>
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
        <div className="rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">{msg}</div>
      )}

      {overview && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Create Assignment */}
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

          {/* Cohort Progress */}
          <div className="space-y-3 rounded-3xl border border-[#E4E7F2] bg-white p-6 dark:border-white/10 dark:bg-[#0E1348]">
            <h2 className="flex items-center gap-2 text-base font-black text-[#10122F] dark:text-white">
              <Users className="h-4 w-4 text-[#15D4D9]" />
              Enrolled Students ({overview.studentCount})
            </h2>
            <div className="max-h-72 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#ECEFF7] text-[10px] uppercase text-[#7E859C]">
                  <tr>
                    <th className="py-2">Student</th>
                    <th className="py-2">Batch</th>
                    <th className="py-2">Sem</th>
                    <th className="py-2">Tests</th>
                    <th className="py-2">Labs</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.students.map((s) => (
                    <tr key={s.id} className="border-b border-[#F3F5FA] dark:border-white/5">
                      <td className="py-2 font-bold">{s.displayName}</td>
                      <td className="py-2">{s.admissionYear}</td>
                      <td className="py-2">{s.semester}</td>
                      <td className="py-2">{s.assessmentsTaken} ({s.avgScore ?? "—"}%)</td>
                      <td className="py-2">{s.labsCompleted}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Submissions Review */}
          <div className="space-y-3 rounded-3xl border border-[#E4E7F2] bg-white p-6 lg:col-span-2 dark:border-white/10 dark:bg-[#0E1348]">
            <h2 className="flex items-center gap-2 text-base font-black text-[#10122F] dark:text-white">
              <ClipboardList className="h-4 w-4 text-emerald-500" />
              Student Submissions ({overview.submissions.length})
            </h2>
            {overview.submissions.length === 0 ? (
              <p className="text-xs text-[#626879]">No student assignment submissions yet.</p>
            ) : (
              <div className="space-y-3">
                {overview.submissions.map((sub) => (
                  <div key={sub.id} className="rounded-2xl bg-[#F7F9FF] p-4 text-xs dark:bg-[#080B35]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong>{sub.studentName} — {sub.assignmentTitle} ({sub.courseCode})</strong>
                      <span className="font-bold text-[#7957F5]">Status: {sub.status}</span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-[#3A4158] dark:text-[#D4D7E5]">{sub.contentText}</p>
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
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
