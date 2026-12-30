import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FlaskConical,
  Play,
  RotateCcw,
  XCircle
} from "lucide-react";
import Breadcrumbs from "../components/Breadcrumbs";
import AcademicProfileBar from "../components/academic/AcademicProfileBar";
import { useAcademic } from "../context/AcademicContext";
import { useApp } from "../context/AppContext";
import { academicApi, syllabusApi } from "../services/apiClient";
import { getCourseConnections } from "../data/careerCourseMap";

function generateSyllabusQuestions(courseDetail, count = 5, mode = "topic_test") {
  const qs = [];
  const code = courseDetail?.officialCourseCode || "COM1CJ101";
  const title = courseDetail?.officialCourseTitle || "Commerce Course";
  const mods = courseDetail?.modules || [];
  const cos = courseDetail?.courseOutcomes || [];

  mods.forEach((m, i) => {
    const otherTitles = mods.filter((_, idx) => idx !== i).map((x) => x.title.slice(0, 65));
    const opts = [m.title.slice(0, 65), ...otherTitles.slice(0, 3)];
    while (opts.length < 4) opts.push(`General Commerce Topic ${opts.length + 1}`);
    qs.push({
      id: `q-mod-${i}`,
      source: "COMMERCIA Practice Question (Syllabus-Derived — Not Official University Paper)",
      moduleNo: m.moduleNo,
      type: "MCQ",
      question: `Which of the following is the official focus of Module ${m.moduleNo} in ${code} (${title})?`,
      options: opts,
      correctIdx: 0,
      explanation: `In the official University of Calicut syllabus (PDF p.${courseDetail?.pdfPageStart}), Module ${m.moduleNo} covers: "${m.title}".`
    });

    (m.units || []).slice(0, 2).forEach((u, uIdx) => {
      qs.push({
        id: `q-unit-${i}-${uIdx}`,
        source: "COMMERCIA Practice Question (Syllabus-Derived — Not Official University Paper)",
        moduleNo: m.moduleNo,
        type: "True / False",
        question: `True or False: Unit ${u.unitNo} of Module ${m.moduleNo} in ${code} includes "${u.content.slice(0, 80)}".`,
        options: ["True", "False"],
        correctIdx: 0,
        explanation: `Verified directly from Module ${m.moduleNo}, Unit ${u.unitNo} of ${courseDetail?.sourcePdf} (pp. ${courseDetail?.pdfPageStart}–${courseDetail?.pdfPageEnd}).`
      });
    });
  });

  if (cos.length > 0) {
    qs.push({
      id: "q-co-1",
      source: "COMMERCIA Practice Question (Syllabus-Derived — Not Official University Paper)",
      moduleNo: "I",
      type: "MCQ",
      question: `What does ${cos[0].coCode} of ${code} require students to demonstrate?`,
      options: [
        cos[0].statement.slice(0, 90),
        "Unrelated laboratory chemistry techniques",
        "Mechanical engineering CAD drafting",
        "Clinical medical diagnostics"
      ],
      correctIdx: 0,
      explanation: `Official ${cos[0].coCode}: "${cos[0].statement}"`
    });
  }

  // Fallback general commerce practice questions if course has fewer modules
  const extras = [
    {
      id: "q-gen-1",
      source: "COMMERCIA Practice Question (Core Commerce)",
      moduleNo: "I",
      type: "MCQ",
      question: "Under double-entry bookkeeping, every transaction affects:",
      options: ["At least two accounts with equal Dr and Cr", "Only Cash account", "Only Assets", "Only Revenue"],
      correctIdx: 0,
      explanation: "Dual aspect concept ensures total Debits equal total Credits."
    },
    {
      id: "q-gen-2",
      source: "COMMERCIA Practice Question (Core Commerce)",
      moduleNo: "II",
      type: "MCQ",
      question: "Break-Even Point (in units) equals:",
      options: ["Fixed Cost ÷ Contribution per unit", "Sales ÷ Profit", "Variable Cost ÷ Fixed Cost", "Total Cost ÷ Units"],
      correctIdx: 0,
      explanation: "At BEP, total contribution exactly covers fixed costs (zero profit, zero loss)."
    }
  ];

  const pool = [...qs, ...extras];
  const limit = mode === "semester_mock" ? Math.min(pool.length, Math.max(count, 10)) : Math.min(pool.length, count);
  return pool.slice(0, limit).map((q, idx) => {
    // Rotate options deterministically so correct answer isn't always index 0
    if (q.options.length === 4) {
      const rot = idx % 4;
      const rotated = q.options.map((_, k) => q.options[(k + rot) % 4]);
      const newCorrect = rotated.indexOf(q.options[q.correctIdx]);
      return { ...q, options: rotated, correctIdx: newCorrect };
    }
    return q;
  });
}

export default function AssessmentCentrePage() {
  const { auth } = useApp();
  const { profile, versionLabel } = useAcademic();
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [selectedCode, setSelectedCode] = useState(searchParams.get("course") || "");
  const [courseDetail, setCourseDetail] = useState(null);
  const [assessmentType, setAssessmentType] = useState("topic_test");
  const [qCount, setQCount] = useState(5);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [started, setStarted] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    syllabusApi.getCourses(profile.syllabusVersionCode, {}).then((res) => {
      if (res.ok && res.data?.courses?.length) {
        setCourses(res.data.courses);
        if (!selectedCode) {
          const match = res.data.courses.find((c) => c.semester === profile.semester && c.category === "MAJOR");
          setSelectedCode(match?.courseCode || res.data.courses[0].courseCode);
        }
      }
    });
  }, [profile.syllabusVersionCode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!selectedCode) return;
    syllabusApi.getCourse(profile.syllabusVersionCode, selectedCode).then((res) => {
      if (res.ok) setCourseDetail(res.data?.course || null);
    });
  }, [profile.syllabusVersionCode, selectedCode]);

  useEffect(() => {
    if (auth?.isAuthenticated) {
      academicApi.getAssessments(profile.syllabusVersionCode).then((res) => {
        if (res.ok) setHistory(res.data?.assessments || []);
      });
    }
  }, [auth?.isAuthenticated, profile.syllabusVersionCode]);

  useEffect(() => {
    if (!started || submitted || timeLeft <= 0) return undefined;
    const t = setInterval(() => setTimeLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [started, submitted, timeLeft]);

  const startTest = () => {
    const built = generateSyllabusQuestions(courseDetail, qCount, assessmentType);
    setQuestions(built);
    setAnswers({});
    setResult(null);
    setSubmitted(false);
    setStarted(true);
    setTimeLeft(built.length * 60);
  };

  const submitTest = async () => {
    let correct = 0;
    let incorrect = 0;
    let unanswered = 0;
    const weakMods = {};
    const breakdown = [];
    for (const q of questions) {
      const picked = answers[q.id];
      if (picked === undefined) {
        unanswered += 1;
        weakMods[q.moduleNo] = (weakMods[q.moduleNo] || 0) + 1;
        breakdown.push({ ...q, picked: null, ok: false });
      } else if (picked === q.correctIdx) {
        correct += 1;
        breakdown.push({ ...q, picked, ok: true });
      } else {
        incorrect += 1;
        weakMods[q.moduleNo] = (weakMods[q.moduleNo] || 0) + 1;
        breakdown.push({ ...q, picked, ok: false });
      }
    }
    const totalMarks = questions.length;
    const percentage = totalMarks ? Math.round((correct / totalMarks) * 100) : 0;
    const weakModules = Object.keys(weakMods);
    const resObj = { totalMarks, marksObtained: correct, percentage, correct, incorrect, unanswered, weakModules, breakdown };
    setResult(resObj);
    setSubmitted(true);

    if (auth?.isAuthenticated) {
      const saved = await academicApi.saveAssessment({
        versionCode: profile.syllabusVersionCode,
        assessmentType,
        courseCode: courseDetail?.officialCourseCode || selectedCode,
        moduleNo: searchParams.get("module") || "ALL",
        title: `${courseDetail?.officialCourseCode || selectedCode} ${assessmentType.replace(/_/g, " ").toUpperCase()}`,
        totalMarks,
        marksObtained: correct,
        correctCount: correct,
        incorrectCount: incorrect,
        unansweredCount: unanswered,
        breakdown: { weakModules },
        sourceLabel: "COMMERCIA Practice Assessment (Not Official University Marks)",
        timeSpentSec: Math.max(0, questions.length * 60 - timeLeft)
      });
      if (saved.ok) setHistory(saved.data?.assessments || []);
    }
  };

  const conn = useMemo(() => getCourseConnections(courseDetail), [courseDetail]);
  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Assessment Centre" }]} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7957F5]/15 px-3 py-1 text-xs font-bold text-[#5C3CD6] dark:text-[#CFC2FF]">
            <ClipboardCheck className="h-3.5 w-3.5" />
            COMMERCIA Practice Assessments ({versionLabel}) — Not Official University Marks
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-[#10122F] dark:text-white">
            Assessment & Test Centre
          </h1>
          <p className="mt-1 text-sm text-[#555B70] dark:text-[#D4D7E5]">
            Topic tests, module quizzes, and timed semester mock tests built from verified syllabus data.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/exam-prep" className="rounded-xl border border-[#D4D9EC] px-3.5 py-2 text-xs font-bold hover:bg-[#F4F6FC] dark:border-white/15">
            Official Model Question Papers →
          </Link>
          <Link to="/labs/mock-exam" className="rounded-xl bg-[#10122F] px-3.5 py-2 text-xs font-bold text-white dark:bg-[#15D4D9] dark:text-[#080B35]">
            Govt Mock Exam Lab →
          </Link>
        </div>
      </div>

      <AcademicProfileBar />

      {!started && (
        <div className="grid gap-5 rounded-3xl border border-[#E4E7F2] bg-white p-6 md:grid-cols-2 dark:border-white/10 dark:bg-[#0E1348]">
          <div className="space-y-4">
            <label className="block space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-[#555B70] dark:text-[#B8BFDF]">
                Select Course ({versionLabel})
              </span>
              <select
                value={selectedCode}
                onChange={(e) => setSelectedCode(e.target.value)}
                className="w-full rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] px-3 py-2.5 text-xs font-bold dark:border-white/15 dark:bg-[#080B35]"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.courseCode}>
                    Sem {c.semester} | {c.courseCode} — {c.title}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[#555B70] dark:text-[#B8BFDF]">
                  Assessment Type
                </span>
                <select
                  value={assessmentType}
                  onChange={(e) => setAssessmentType(e.target.value)}
                  className="w-full rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] px-3 py-2.5 text-xs font-bold dark:border-white/15 dark:bg-[#080B35]"
                >
                  <option value="topic_test">Topic-wise Test</option>
                  <option value="module_test">Module Assessment</option>
                  <option value="semester_mock">Timed Semester Mock</option>
                  <option value="custom">Custom Practice Test</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[#555B70] dark:text-[#B8BFDF]">
                  Question Count
                </span>
                <select
                  value={qCount}
                  onChange={(e) => setQCount(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] px-3 py-2.5 text-xs font-bold dark:border-white/15 dark:bg-[#080B35]"
                >
                  <option value={5}>5 Questions (Quick)</option>
                  <option value={10}>10 Questions (Standard)</option>
                  <option value={20}>20 Questions (Extended)</option>
                </select>
              </label>
            </div>

            <button
              type="button"
              onClick={startTest}
              className="inline-flex items-center gap-2 rounded-xl bg-[#7957F5] px-5 py-3 text-sm font-bold text-white hover:bg-[#6442E2]"
            >
              <Play className="h-4 w-4" />
              Start Practice Assessment
            </button>
          </div>

          <div className="space-y-3 rounded-2xl bg-[#F7F9FF] p-5 dark:bg-[#080B35]">
            <h2 className="flex items-center gap-2 text-sm font-black text-[#10122F] dark:text-white">
              <Award className="h-4 w-4 text-[#15D4D9]" />
              Recent Practice Results ({history.length})
            </h2>
            {history.length === 0 ? (
              <p className="text-xs text-[#626879] dark:text-[#B8BFDF]">
                {auth?.isAuthenticated
                  ? "No assessments saved yet. Complete your first practice test!"
                  : "Sign in at /login to save your assessment history privately to SQLite."}
              </p>
            ) : (
              <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
                {history.slice(0, 6).map((h) => (
                  <div key={h.attemptId} className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs dark:bg-white/5">
                    <div>
                      <div className="font-bold text-[#10122F] dark:text-white">{h.title}</div>
                      <div className="text-[10px] text-[#7E859C]">{h.correctCount}/{h.totalMarks} • {h.assessmentType}</div>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 font-black ${h.percentage >= 70 ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {h.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {started && !submitted && (
        <div className="space-y-5 rounded-3xl border border-[#E4E7F2] bg-white p-6 dark:border-white/10 dark:bg-[#0E1348]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEFF7] pb-3 dark:border-white/10">
            <div className="text-sm font-black text-[#10122F] dark:text-white">
              {courseDetail?.officialCourseCode} — {questions.length} Questions
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-900">
              <Clock className="h-3.5 w-3.5" />
              {formatTime(timeLeft)} remaining
            </div>
          </div>

          <div className="space-y-5">
            {questions.map((q, idx) => (
              <div key={q.id} className="rounded-2xl border border-[#ECEFF7] p-4 dark:border-white/10">
                <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase text-[#7957F5]">
                  <span>Q{idx + 1} • Module {q.moduleNo} • {q.type}</span>
                  <span className="text-[#7E859C]">{q.source}</span>
                </div>
                <p className="text-sm font-bold text-[#10122F] dark:text-white">{q.question}</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, oIdx) => (
                    <button
                      key={oIdx}
                      type="button"
                      onClick={() => setAnswers({ ...answers, [q.id]: oIdx })}
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                        answers[q.id] === oIdx
                          ? "border-[#7957F5] bg-[#7957F5] text-white"
                          : "border-[#D4D9EC] bg-[#FAFBFF] text-[#10122F] hover:border-[#7957F5]/40 dark:border-white/15 dark:bg-[#080B35] dark:text-white"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={submitTest}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-4 w-4" />
              Submit & View Analytics
            </button>
            <button
              type="button"
              onClick={() => setStarted(false)}
              className="rounded-xl border border-[#D4D9EC] px-4 py-2.5 text-xs font-bold dark:border-white/15"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {submitted && result && (
        <div className="space-y-5 rounded-3xl border border-[#E4E7F2] bg-white p-6 dark:border-white/10 dark:bg-[#0E1348]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ECEFF7] pb-4 dark:border-white/10">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#7957F5]">
                Practice Result (Not Official University Marks)
              </div>
              <h2 className="mt-1 text-3xl font-black text-[#10122F] dark:text-white">
                {result.marksObtained} / {result.totalMarks} ({result.percentage}%)
              </h2>
              <p className="mt-1 text-xs font-semibold text-[#555B70] dark:text-[#D4D7E5]">
                Correct: {result.correct} • Incorrect: {result.incorrect} • Unanswered: {result.unanswered}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to={`/theory?course=${encodeURIComponent(selectedCode)}`}
                className="inline-flex items-center gap-1 rounded-xl border border-[#7957F5] px-3 py-2 text-xs font-bold text-[#5C3CD6] dark:text-[#CFC2FF]"
              >
                <BookOpen className="h-3.5 w-3.5" /> Revisit Theory
              </Link>
              <Link
                to={`/practical-labs?lab=${encodeURIComponent(conn.labId)}`}
                className="inline-flex items-center gap-1 rounded-xl bg-[#15D4D9] px-3 py-2 text-xs font-bold text-[#080B35]"
              >
                <FlaskConical className="h-3.5 w-3.5" /> Practice Lab
              </Link>
              <button
                type="button"
                onClick={() => setStarted(false)}
                className="inline-flex items-center gap-1 rounded-xl bg-[#10122F] px-3 py-2 text-xs font-bold text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" /> New Test
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {result.breakdown.map((b, i) => (
              <div
                key={b.id}
                className={`rounded-xl border p-3.5 text-xs ${
                  b.ok
                    ? "border-emerald-200 bg-emerald-50/70 dark:border-emerald-800/40 dark:bg-emerald-950/20"
                    : "border-rose-200 bg-rose-50/70 dark:border-rose-800/40 dark:bg-rose-950/20"
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  {b.ok ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <XCircle className="h-4 w-4 text-rose-600" />}
                  Q{i + 1}: {b.question}
                </div>
                <p className="mt-1 text-[#4A5068] dark:text-[#D4D7E5]">
                  <strong>Correct Answer:</strong> {b.options[b.correctIdx]} — {b.explanation}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
