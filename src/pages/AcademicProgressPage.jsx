import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Award, BookOpen, ClipboardCheck, FlaskConical, Target, TrendingUp } from "lucide-react";
import Breadcrumbs from "../components/Breadcrumbs";
import AcademicProfileBar from "../components/academic/AcademicProfileBar";
import { useAcademic } from "../context/AcademicContext";
import { useApp } from "../context/AppContext";
import { academicApi } from "../services/apiClient";

export default function AcademicProgressPage() {
  const { auth } = useApp();
  const { profile, versionLabel } = useAcademic();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth?.isAuthenticated) {
      setLoading(false);
      return;
    }
    academicApi.getSummary().then((res) => {
      if (res.ok) setSummary(res.data?.summary || null);
      setLoading(false);
    });
  }, [auth?.isAuthenticated, profile.syllabusVersionCode, profile.semester]);

  const chartData = summary
    ? [
        { name: "Theory Done", count: summary.theoryStats.completed },
        { name: "Labs Passed", count: summary.practicalStats.completed },
        { name: "Tests Taken", count: summary.assessmentStats.totalTaken },
        { name: "Assignments", count: summary.assignmentStats.submitted }
      ]
    : [];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "My Progress" }]} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7957F5]/15 px-3 py-1 text-xs font-bold text-[#5C3CD6] dark:text-[#CFC2FF]">
            <TrendingUp className="h-3.5 w-3.5" />
            Real-Time Academic Analytics ({versionLabel})
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-[#10122F] dark:text-white">
            My Academic Progress
          </h1>
          <p className="mt-1 text-sm text-[#555B70] dark:text-[#D4D7E5]">
            Live metrics computed strictly from your recorded theory lessons, lab submissions, assessments, and assignments.
          </p>
        </div>
        <Link
          to="/dashboard"
          className="rounded-xl border border-[#D4D9EC] px-4 py-2 text-xs font-bold hover:bg-[#F4F6FC] dark:border-white/15"
        >
          Career & Portal Dashboard →
        </Link>
      </div>

      <AcademicProfileBar />

      {!auth?.isAuthenticated ? (
        <div className="rounded-3xl border border-[#E4E7F2] bg-white p-10 text-center dark:border-white/10 dark:bg-[#0E1348]">
          <Award className="mx-auto h-10 w-10 text-[#7957F5]" />
          <h2 className="mt-3 text-xl font-black text-[#10122F] dark:text-white">
            Sign in to View Private Academic Analytics
          </h2>
          <p className="mt-2 text-sm text-[#555B70] dark:text-[#D4D7E5]">
            Student academic records are strictly isolated per account and never shown to other students.
          </p>
          <Link
            to="/login"
            className="mt-4 inline-flex items-center rounded-xl bg-[#7957F5] px-5 py-2.5 text-sm font-bold text-white"
          >
            Sign In / Register
          </Link>
        </div>
      ) : loading ? (
        <div className="py-12 text-center text-sm font-semibold text-[#555B70]">Loading academic summary...</div>
      ) : summary ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E4E7F2] bg-white p-5 dark:border-white/10 dark:bg-[#0E1348]">
              <BookOpen className="h-5 w-5 text-[#7957F5]" />
              <div className="mt-2 text-2xl font-black text-[#10122F] dark:text-white">
                {summary.theoryStats.completed}
              </div>
              <div className="text-xs font-bold text-[#626879]">
                Theory Topics Completed ({summary.theoryStats.opened} opened)
              </div>
            </div>
            <div className="rounded-2xl border border-[#E4E7F2] bg-white p-5 dark:border-white/10 dark:bg-[#0E1348]">
              <FlaskConical className="h-5 w-5 text-[#15D4D9]" />
              <div className="mt-2 text-2xl font-black text-[#10122F] dark:text-white">
                {summary.practicalStats.completed}
              </div>
              <div className="text-xs font-bold text-[#626879]">
                Labs Passed (Avg: {summary.practicalStats.averageScore ?? "—"}%)
              </div>
            </div>
            <div className="rounded-2xl border border-[#E4E7F2] bg-white p-5 dark:border-white/10 dark:bg-[#0E1348]">
              <ClipboardCheck className="h-5 w-5 text-emerald-500" />
              <div className="mt-2 text-2xl font-black text-[#10122F] dark:text-white">
                {summary.assessmentStats.averagePercentage ?? "—"}%
              </div>
              <div className="text-xs font-bold text-[#626879]">
                Practice Test Avg ({summary.assessmentStats.totalTaken} taken)
              </div>
            </div>
            <div className="rounded-2xl border border-[#E4E7F2] bg-white p-5 dark:border-white/10 dark:bg-[#0E1348]">
              <Target className="h-5 w-5 text-amber-500" />
              <div className="mt-2 text-2xl font-black text-[#10122F] dark:text-white">
                {summary.assignmentStats.submitted}/{summary.assignmentStats.total}
              </div>
              <div className="text-xs font-bold text-[#626879]">
                Assignments Submitted (Sem {summary.profile.semester}: {summary.semesterCourseCount} courses)
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-[#E4E7F2] bg-white p-6 dark:border-white/10 dark:bg-[#0E1348]">
              <h2 className="text-base font-black text-[#10122F] dark:text-white">
                Theory vs Practical vs Assessment Activity
              </h2>
              <div className="mt-4 h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="name" fontSize={12} />
                    <YAxis allowDecimals={false} fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#7957F5" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="space-y-4 rounded-3xl border border-[#E4E7F2] bg-white p-6 dark:border-white/10 dark:bg-[#0E1348]">
              <h2 className="text-base font-black text-[#10122F] dark:text-white">
                Personalized Learning Recommendations
              </h2>
              <p className="text-xs text-[#555B70] dark:text-[#D4D7E5]">
                Based on your actual recorded results, your recommended next focus course is{" "}
                <strong className="text-[#7957F5]">{summary.recommendedNextCourse}</strong>:
              </p>
              <ol className="space-y-2 text-xs text-[#3A4158] dark:text-[#D4D7E5]">
                <li>1. Revisit theory lessons for <strong>{summary.recommendedNextCourse}</strong>.</li>
                <li>2. Read & download the revision notes in Student or Exam Prep mode.</li>
                <li>3. Complete the linked interactive lab in the Practical Lab Centre.</li>
                <li>4. Attempt a 5-question quick test and review explanations.</li>
              </ol>
              <div className="flex flex-wrap gap-2 pt-2">
                <Link
                  to={`/theory?course=${encodeURIComponent(summary.recommendedNextCourse)}`}
                  className="rounded-xl bg-[#7957F5] px-4 py-2 text-xs font-bold text-white"
                >
                  Open Theory Lesson
                </Link>
                <Link
                  to={`/assessments?course=${encodeURIComponent(summary.recommendedNextCourse)}`}
                  className="rounded-xl border border-[#15D4D9] px-4 py-2 text-xs font-bold text-[#0B8F93] dark:text-[#15D4D9]"
                >
                  Take Topic Test
                </Link>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
