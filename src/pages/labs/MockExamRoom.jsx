import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, ArrowLeft, CheckCircle2, Download, Flag, Play, RotateCcw } from "lucide-react";
import mockData from "../../data/mockExams.json";
import { getQuestionsForExam, getRemainingSeconds, gradeExamAttempt } from "../../utils/examEngine";
import {
  clearActiveExamAttempt,
  loadActiveExamAttempt,
  loadExamHistory,
  saveActiveExamAttempt,
  saveCompletedExamResult
} from "../../utils/examPersistence";
import { buildExamAnalytics } from "../../utils/examAnalytics";
import { saveLabAttempt } from "../../utils/labProgress";
import { recordActivity } from "../../services/dashboardStorage";
import { useApp } from "../../context/AppContext";
import { downloadTextPdf } from "../../utils/pdfExport";
import ValidationMessage from "../../components/labs/ValidationMessage";

export default function MockExamRoom({ lab, examIdParam }) {
  const { recordLabScore } = useApp();

  const [selectedExamId, setSelectedExamId] = useState(
    () => examIdParam || mockData.exams[0].id
  );
  const [difficulty, setDifficulty] = useState("all");
  const [mode, setMode] = useState("timed"); // "timed" | "practice"
  const [activeAttempt, setActiveAttempt] = useState(() => loadActiveExamAttempt());
  const [remainingSec, setRemainingSec] = useState(() => {
    const saved = loadActiveExamAttempt();
    return saved ? getRemainingSeconds(saved.deadlineMs) : 0;
  });
  const [submittedResult, setSubmittedResult] = useState(null);
  const [history, setHistory] = useState(() => loadExamHistory());
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [practiceReveal, setPracticeReveal] = useState(false);

  const selectedExam = useMemo(
    () => mockData.exams.find((e) => e.id === (activeAttempt?.examId || selectedExamId)) || mockData.exams[0],
    [activeAttempt, selectedExamId]
  );

  const examQuestions = useMemo(
    () =>
      getQuestionsForExam(
        selectedExam,
        mockData.questions,
        activeAttempt?.difficulty || difficulty
      ),
    [selectedExam, activeAttempt, difficulty]
  );

  const finalizeExam = (attemptObj) => {
    if (!attemptObj || attemptObj.status === "submitted") return;
    const examCfg = mockData.exams.find((e) => e.id === attemptObj.examId) || selectedExam;
    const qs = getQuestionsForExam(examCfg, mockData.questions, attemptObj.difficulty);
    const graded = gradeExamAttempt({
      examConfig: examCfg,
      questions: qs,
      answers: attemptObj.answers,
      attemptStatus: attemptObj.status
    });
    if (!graded.valid) return;

    const timeSpentSec = Math.max(
      1,
      Math.round((Date.now() - Number(attemptObj.startedAtMs)) / 1000)
    );
    const record = {
      attemptId: attemptObj.attemptId,
      examId: examCfg.id,
      examName: examCfg.name,
      mode: attemptObj.mode,
      netScore: graded.netScore,
      maxMarks: graded.maxMarks,
      accuracyPct: graded.accuracyPct,
      normalizedPct: graded.normalizedPct,
      correctCount: graded.correctCount,
      incorrectCount: graded.incorrectCount,
      unattemptedCount: graded.unattemptedCount,
      negativeMarksDeducted: graded.negativeMarksDeducted,
      timeSpentSec,
      submittedAt: new Date().toISOString()
    };

    clearActiveExamAttempt();
    const nextHist = saveCompletedExamResult(record);
    setHistory(nextHist);
    setActiveAttempt(null);
    setConfirmSubmitOpen(false);
    setSubmittedResult({ graded, record, examCfg, qs, analytics: buildExamAnalytics(graded) });

    // Sync with LabShell progress & AppContext
    const labTier = attemptObj.difficulty === "all" ? "medium" : attemptObj.difficulty;
    saveLabAttempt({
      labId: lab?.id || "government-mock-exam",
      labName: lab?.title || "Timed Government Mock Exam Room",
      difficulty: labTier,
      score: graded.normalizedPct,
      accuracy: graded.accuracyPct,
      completionPct: 100,
      hintsUsed: 0,
      timeTakenSec: timeSpentSec
    });
    recordLabScore(lab?.id || "government-mock-exam", graded.normalizedPct);
    recordActivity({
      type: "mock_exam_submitted",
      entityId: examCfg.id,
      title: examCfg.name,
      category: "Government Sector",
      deptId: "government",
      score: graded.normalizedPct,
      status: "Submitted",
      path: "/labs/mock-exam"
    });
  };

  // Authoritative deadline timer (auto-submits at 0, immune to drift/reload)
  useEffect(() => {
    if (!activeAttempt || activeAttempt.mode !== "timed") return;
    const tick = () => {
      const rem = getRemainingSeconds(activeAttempt.deadlineMs);
      setRemainingSec(rem);
      if (rem <= 0) {
        finalizeExam(activeAttempt);
      }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAttempt]);

  const persistAttempt = (updated) => {
    setActiveAttempt(updated);
    saveActiveExamAttempt(updated);
  };

  const handleStartExam = (chosenMode) => {
    const durationMin = selectedExam.practiceSprintMinutes || 15;
    const now = Date.now();
    const firstQ = examQuestions[0]?.id;
    const attempt = {
      attemptId: `ATT-${now}`,
      examId: selectedExam.id,
      mode: chosenMode,
      difficulty,
      startedAtMs: now,
      deadlineMs: now + durationMin * 60 * 1000,
      currentIdx: 0,
      answers: {},
      visited: firstQ ? [firstQ] : [],
      marked: [],
      status: "in_progress"
    };
    setSubmittedResult(null);
    setShowReview(false);
    setPracticeReveal(false);
    setMode(chosenMode);
    setRemainingSec(durationMin * 60);
    persistAttempt(attempt);
  };

  const handleSelectOption = (qId, optIdx) => {
    if (!activeAttempt || activeAttempt.status === "submitted") return;
    persistAttempt({
      ...activeAttempt,
      answers: { ...activeAttempt.answers, [qId]: optIdx }
    });
  };

  const handleClearResponse = (qId) => {
    if (!activeAttempt) return;
    const nextAns = { ...activeAttempt.answers };
    delete nextAns[qId];
    persistAttempt({ ...activeAttempt, answers: nextAns });
  };

  const handleToggleMark = (qId) => {
    if (!activeAttempt) return;
    const isMarked = activeAttempt.marked.includes(qId);
    const nextMarked = isMarked
      ? activeAttempt.marked.filter((id) => id !== qId)
      : [...activeAttempt.marked, qId];
    persistAttempt({ ...activeAttempt, marked: nextMarked });
  };

  const handleJumpQuestion = (idx) => {
    if (!activeAttempt || idx < 0 || idx >= examQuestions.length) return;
    const qId = examQuestions[idx].id;
    const visited = activeAttempt.visited.includes(qId)
      ? activeAttempt.visited
      : [...activeAttempt.visited, qId];
    setPracticeReveal(false);
    persistAttempt({ ...activeAttempt, currentIdx: idx, visited });
  };

  const handleAbandonAttempt = () => {
    clearActiveExamAttempt();
    setActiveAttempt(null);
  };

  const handleDownloadResultPdf = () => {
    if (!submittedResult) return;
    const { graded, record, examCfg } = submittedResult;
    downloadTextPdf(`${examCfg.id}_Result.pdf`, `Mock Exam Result — ${examCfg.name}`, [
      {
        heading: "Score & Marking Summary",
        lines: [
          `Examination: ${examCfg.name} (${examCfg.authority})`,
          `Marking Scheme: +${examCfg.positiveMarks} / -${examCfg.negativeMarks} (Verification: ${examCfg.verificationStatus})`,
          `Net Score: ${graded.netScore} / ${graded.maxMarks} (${graded.normalizedPct}%)`,
          `Correct: ${graded.correctCount} | Incorrect: ${graded.incorrectCount} | Unattempted: ${graded.unattemptedCount}`,
          `Negative Marks Deducted: ${graded.negativeMarksDeducted} | Accuracy: ${graded.accuracyPct}% | Time: ${record.timeSpentSec}s`
        ]
      }
    ]);
  };

  const fmtTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  // --- ACTIVE EXAMINATION SCREEN ---
  if (activeAttempt && examQuestions.length > 0) {
    const curQ = examQuestions[activeAttempt.currentIdx] || examQuestions[0];
    const answeredCount = Object.keys(activeAttempt.answers).length;
    const unattemptedCount = examQuestions.length - answeredCount;
    const markedCount = activeAttempt.marked.length;
    const selectedAns = activeAttempt.answers[curQ.id];

    return (
      <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        <div className="corp-card flex flex-wrap items-center justify-between gap-3 border-t-4 border-t-[#7957F5] p-4 sm:p-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#7957F5] dark:text-[#15D4D9]">
              {selectedExam.name} • {activeAttempt.mode === "timed" ? "Timed Mock (Reload-Safe)" : "Practice Mode"}
            </span>
            <p className="mt-0.5 text-[12px] text-[#626879] dark:text-[#D4D7E5]">
              +{selectedExam.positiveMarks} / -{selectedExam.negativeMarks} Marking • Attempted: {answeredCount} | Marked: {markedCount}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {activeAttempt.mode === "timed" && (
              <div
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 font-mono text-sm font-extrabold ${
                  remainingSec < 120
                    ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                    : "bg-[#1A7DF0] text-white dark:bg-[#171D58]"
                }`}
              >
                {fmtTimer(remainingSec)}
              </div>
            )}
            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(true)}
              className="rounded-full bg-[#1A7DF0] px-4 py-2 text-[12px] font-bold text-white transition hover:bg-[#7957F5]"
            >
              Submit Exam
            </button>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Question Panel */}
          <div className="corp-card min-w-0 p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#080B35]/12 pb-3 text-[12px] dark:border-white/15">
              <span className="font-bold text-[#10122F] dark:text-white">
                Question {activeAttempt.currentIdx + 1} of {examQuestions.length}
              </span>
              <span className="rounded-full bg-[#F7F8FC] px-3 py-0.5 font-bold text-[#7957F5] dark:bg-[#171D58] dark:text-[#15D4D9]">
                {curQ.subject} • {curQ.topic}
              </span>
            </div>

            <p className="mt-4 text-[15px] font-semibold leading-relaxed text-[#10122F] dark:text-white">
              {curQ.question}
            </p>

            <div className="mt-4 space-y-2.5">
              {curQ.options.map((opt, oIdx) => {
                const isSelected = selectedAns === oIdx;
                return (
                  <button
                    key={oIdx}
                    type="button"
                    onClick={() => handleSelectOption(curQ.id, oIdx)}
                    className={`flex w-full items-center gap-3 rounded-xl border-2 p-3.5 text-left text-[13px] font-medium transition ${
                      isSelected
                        ? "border-[#15D4D9] bg-[#F7F8FC] text-[#10122F] dark:border-[#15D4D9]/45 dark:bg-[#171D58] dark:text-white"
                        : "border-[#080B35]/12 hover:border-[#15D4D9]/40 hover:bg-[#F3F4F8] dark:border-white/15 dark:hover:bg-[#171D58]"
                    }`}
                  >
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[11px] font-bold ${isSelected ? "border-[#15D4D9] bg-[#1A7DF0] text-white" : "border-current"}`}>
                      {String.fromCharCode(65 + oIdx)}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            {activeAttempt.mode === "practice" && selectedAns !== undefined && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => setPracticeReveal((r) => !r)}
                  className="text-[12px] font-bold text-[#7957F5] underline dark:text-[#15D4D9]"
                >
                  {practiceReveal ? "Hide Practice Explanation" : "Check Answer & Explanation"}
                </button>
                {practiceReveal && (
                  <div className="mt-2">
                    <ValidationMessage
                      type={selectedAns === curQ.correctIndex ? "success" : "error"}
                      message={`Answer: Option ${String.fromCharCode(65 + curQ.correctIndex)}. ${curQ.explanation}`}
                    />
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#080B35]/12 pt-4 dark:border-white/15">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleMark(curQ.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#080B35]/15 bg-[#F7F8FC] px-3 py-2 text-[12px] font-semibold text-[#7957F5] dark:border-[#15D4D9]/35 dark:bg-[#171D58] dark:text-[#D4D7E5]"
                >
                  <Flag className="h-3.5 w-3.5" />
                  {activeAttempt.marked.includes(curQ.id) ? "Unmark Review" : "Mark for Review"}
                </button>
                <button
                  type="button"
                  onClick={() => handleClearResponse(curQ.id)}
                  className="rounded-full border border-[#080B35]/12 px-3 py-2 text-[12px] font-semibold text-[#626879] hover:bg-[#F3F4F8] dark:border-white/15 dark:text-[#D4D7E5]"
                >
                  Clear Response
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={activeAttempt.currentIdx === 0}
                  onClick={() => handleJumpQuestion(activeAttempt.currentIdx - 1)}
                  className="rounded-full border border-[#080B35]/12 px-3.5 py-2 text-[12px] font-semibold text-[#10122F] disabled:opacity-40 dark:border-white/15 dark:text-white"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={activeAttempt.currentIdx >= examQuestions.length - 1}
                  onClick={() => handleJumpQuestion(activeAttempt.currentIdx + 1)}
                  className="rounded-full bg-[#1A7DF0] px-4 py-2 text-[12px] font-bold text-white transition hover:bg-[#7957F5] disabled:opacity-40"
                >
                  Save &amp; Next
                </button>
              </div>
            </div>
          </div>

          {/* Question Palette */}
          <aside className="min-w-0 space-y-4 lg:col-span-4">
            <div className="corp-card p-5">
              <h3 className="text-[14px] font-bold text-[#10122F] dark:text-white">Question Palette</h3>
              <div className="mt-3 grid grid-cols-5 gap-2">
                {examQuestions.map((q, idx) => {
                  const ans = activeAttempt.answers[q.id] !== undefined;
                  const vis = activeAttempt.visited.includes(q.id);
                  const mrk = activeAttempt.marked.includes(q.id);
                  let cls = "bg-[#F7F8FC] text-[#10122F] dark:bg-[#171D58] dark:text-[#D4D7E5]"; // Not Visited
                  if (ans && mrk) cls = "bg-[#1A7DF0] text-white ring-2 ring-[#E8E8ED]";
                  else if (mrk) cls = "bg-[#1A7DF0] text-[#10122F]";
                  else if (ans) cls = "bg-[#1A7DF0] text-white";
                  else if (vis) cls = "bg-rose-500 text-white";
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => handleJumpQuestion(idx)}
                      className={`min-h-[40px] rounded-lg py-2 text-[12px] font-bold transition ${cls} ${
                        idx === activeAttempt.currentIdx ? "ring-2 ring-[#080B35] dark:ring-[#15D4D9]" : ""
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] text-[#626879] dark:text-[#D4D7E5]">
                <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-[#1A7DF0]" /> Answered ({answeredCount})</span>
                <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-rose-500" /> Not Answered</span>
                <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-[#1A7DF0]" /> Marked ({markedCount})</span>
                <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-[#F7F8FC] dark:bg-[#171D58]" /> Not Visited ({unattemptedCount})</span>
              </div>

              <button
                type="button"
                onClick={handleAbandonAttempt}
                className="mt-4 inline-flex w-full items-center justify-center gap-1 rounded-full border border-rose-200 py-2 text-[12px] font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-300"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Abandon Attempt
              </button>
            </div>
          </aside>
        </div>

        {/* Confirm Submit Modal */}
        {confirmSubmitOpen && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-[#1A7DF0]/65 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
            <div className="corp-card w-full max-w-md p-6 shadow-2xl">
              <h3 className="type-card text-[#10122F] dark:text-white">Submit Final Examination?</h3>
              <p className="mt-2 text-[13px] text-[#626879] dark:text-[#D4D7E5]">
                Answered: {answeredCount} | Unattempted: {unattemptedCount} | Marked for Review: {markedCount}. Once submitted, answers lock permanently.
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button type="button" onClick={() => setConfirmSubmitOpen(false)} className="rounded-full border border-[#080B35]/12 px-4 py-2 text-[12px] font-semibold text-[#10122F] dark:border-white/15 dark:text-white">
                  Continue Exam
                </button>
                <button type="button" onClick={() => finalizeExam(activeAttempt)} className="rounded-full bg-[#1A7DF0] px-4 py-2 text-[12px] font-bold text-white hover:bg-[#7957F5]">
                  Confirm Submit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- POST-EXAM RESULT & ANALYTICS ---
  if (submittedResult) {
    const { graded, examCfg, qs, analytics } = submittedResult;
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="corp-card border-t-4 border-t-[#080B35] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[12px] font-bold uppercase tracking-wider text-[#7957F5] dark:text-[#15D4D9]">
                Examination Submitted &amp; Graded
              </span>
              <h1 className="type-page mt-1 text-[#10122F] dark:text-white">{examCfg.name}</h1>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleDownloadResultPdf} className="inline-flex items-center gap-1.5 rounded-full border border-[#080B35]/12 bg-white px-3.5 py-2 text-[12px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#171D58] dark:text-white">
                <Download className="h-3.5 w-3.5" /> Download Result PDF
              </button>
              <button type="button" onClick={() => setSubmittedResult(null)} className="rounded-full bg-[#1A7DF0] px-4 py-2 text-[12px] font-bold text-white hover:bg-[#7957F5]">
                Retake / Choose Exam
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-3 text-[12px] sm:grid-cols-4">
            <div className="rounded-full border border-[#080B35]/12 bg-[#F7F8FC] p-4 dark:border-white/15 dark:bg-[#080B35]"><span className="text-[#626879]">Net Score</span><strong className="mt-1 block font-display text-xl tabular-nums text-[#10122F] dark:text-white">{graded.netScore} / {graded.maxMarks}</strong></div>
            <div className="rounded-xl border border-[#080B35]/15 bg-[#F7F8FC] p-4 dark:bg-[#171D58]"><span className="text-[#7957F5] dark:text-[#15D4D9]">Accuracy</span><strong className="mt-1 block font-display text-xl tabular-nums text-[#7957F5] dark:text-[#15D4D9]">{graded.accuracyPct}%</strong></div>
            <div className="rounded-full border border-[#080B35]/12 bg-[#F7F8FC] p-4 dark:border-white/15 dark:bg-[#080B35]"><span className="text-[#626879]">Correct / Wrong</span><strong className="mt-1 block font-display text-xl tabular-nums text-[#10122F] dark:text-white">{graded.correctCount} / {graded.incorrectCount}</strong></div>
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-900/50 dark:bg-rose-950/30"><span className="text-rose-700 dark:text-rose-300">Negative Deducted</span><strong className="mt-1 block font-display text-xl tabular-nums text-rose-700 dark:text-rose-400">-{graded.negativeMarksDeducted}</strong></div>
          </div>

          {analytics && (
            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              <div>
                <h3 className="text-[14px] font-bold text-[#10122F] dark:text-white">Subject-Wise Performance</h3>
                <div className="mt-2 h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.subjectChart}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="subject" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="correct" name="Correct" fill="#080B35" />
                      <Bar dataKey="incorrect" name="Incorrect" fill="#e11d48" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="space-y-2 text-[12px]">
                <h3 className="text-[14px] font-bold text-[#10122F] dark:text-white">Topic &amp; Weak-Area Diagnosis</h3>
                <p className="text-[#626879] dark:text-[#D4D7E5]">
                  Weak Topics Flagged: {analytics.weakTopics.length > 0 ? analytics.weakTopics.join(", ") : "None! Strong coverage across attempted topics."}
                </p>
                <div className="table-scroll">
                  <table className="min-w-full text-left">
                    <thead><tr className="border-b dark:border-white/15 text-[#626879]"><th className="py-1.5">Subject</th><th className="py-1.5 text-right">Marks</th><th className="py-1.5 text-right">Accuracy</th></tr></thead>
                    <tbody className="divide-y dark:divide-[#080B35] tabular-nums">
                      {analytics.subjectChart.map((s) => (
                        <tr key={s.subject}><td className="py-1.5 font-medium">{s.subject}</td><td className="py-1.5 text-right">{s.marks}</td><td className="py-1.5 text-right">{s.accuracyPct}%</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowReview((v) => !v)}
            className="mt-5 rounded-full border border-[#080B35]/12 px-4 py-2 text-[12px] font-bold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:text-white"
          >
            {showReview ? "Hide Question Review" : "Review Answers & Explanations"}
          </button>

          {showReview && (
            <div className="mt-4 space-y-3">
              {qs.map((q, i) => {
                const row = graded.breakdown.find((b) => b.questionId === q.id);
                return (
                  <div key={q.id} className="rounded-full border border-[#080B35]/12 bg-[#F7F8FC] p-4 text-[13px] dark:border-white/15 dark:bg-[#080B35]">
                    <p className="font-bold text-[#10122F] dark:text-white">Q{i + 1}. {q.question}</p>
                    <p className="mt-1">
                      <strong>Correct:</strong> {q.options[q.correctIndex]} | <strong>Your Status:</strong> {row?.status} ({row?.marks} marks)
                    </p>
                    <p className="mt-1 text-[#626879] dark:text-[#D4D7E5]">{q.explanation}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- EXAMINATION LOBBY DASHBOARD ---
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="corp-card border-t-4 border-t-[#7957F5] p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link to="/labs" className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#7957F5] hover:underline dark:text-[#15D4D9]">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Practice Labs
            </Link>
            <h1 className="type-page mt-2 text-[#10122F] dark:text-white">
              Timed Government Mock Exam Room
            </h1>
            <p className="mt-1 text-[13px] text-[#626879] dark:text-[#D4D7E5]">
              {mockData.metadata.note}
            </p>
          </div>
          <span className="rounded-full bg-[#F7F8FC] px-3 py-1 text-[12px] font-bold text-[#7957F5] dark:bg-[#171D58] dark:text-[#15D4D9]">
            Reload-Safe Deadline Engine
          </span>
        </div>
      </div>

      {/* Exam Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {mockData.exams.map((exam) => {
          const picked = selectedExam.id === exam.id;
          return (
            <button
              key={exam.id}
              type="button"
              onClick={() => setSelectedExamId(exam.id)}
              className={`rounded-2xl border-2 p-5 text-left transition ${
                picked
                  ? "border-[#15D4D9] bg-[#F7F8FC] shadow-elevated dark:border-[#15D4D9]/45 dark:bg-[#171D58]"
                  : "border-[#080B35]/12 bg-white hover:border-[#15D4D9]/40 dark:border-white/15 dark:bg-[#111648]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#F7F8FC] px-2.5 py-0.5 text-[11px] font-bold text-[#10122F] dark:bg-[#171D58] dark:text-white">
                  {exam.category}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    exam.verificationStatus === "official-source"
                      ? "bg-[#F7F8FC] text-[#7957F5] dark:bg-[#171D58] dark:text-[#15D4D9]"
                      : "bg-[#F7F8FC] text-[#7957F5] dark:bg-[#171D58] dark:text-[#D4D7E5]"
                  }`}
                >
                  {exam.verificationStatus === "official-source" ? "Official Pattern" : "Sample Config"}
                </span>
              </div>
              <h2 className="type-card mt-3 text-[#10122F] dark:text-white">{exam.name}</h2>
              <p className="mt-1 text-[12px] text-[#626879] dark:text-[#D4D7E5]">{exam.authority}</p>
              <div className="mt-3 grid grid-cols-2 gap-1.5 text-[12px] text-[#10122F] dark:text-white">
                <span>Official Qs: <strong>{exam.officialQuestions}</strong></span>
                <span>Total Marks: <strong>{exam.officialTotalMarks}</strong></span>
                <span>Duration: <strong>{exam.officialDurationMinutes} min</strong></span>
                <span>Marking: <strong>+{exam.positiveMarks} / -{exam.negativeMarks}</strong></span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Exam Launch Panel */}
      <div className="corp-card p-6">
        <h2 className="type-card text-[#10122F] dark:text-white">
          Configuration: {selectedExam.name}
        </h2>
        <div className="mt-3 grid gap-3 text-[12px] sm:grid-cols-4">
          {selectedExam.sections.map((s) => (
            <div key={s.subject} className="rounded-full border border-[#080B35]/12 bg-[#F7F8FC] p-3.5 dark:border-white/15 dark:bg-[#080B35]">
              <strong className="block text-[#10122F] dark:text-white">{s.subject}</strong>
              <span className="text-[#626879] dark:text-[#D4D7E5]">{s.officialQuestions} Qs • {s.officialMarks} Marks</span>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#080B35]/12 pt-4 dark:border-white/15">
          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <span className="font-bold text-[#10122F] dark:text-white">Difficulty Filter:</span>
            {["all", "easy", "medium", "hard"].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDifficulty(d)}
                className={`rounded-lg px-3 py-1.5 font-semibold uppercase transition ${
                  difficulty === d
                    ? "bg-[#1A7DF0] text-white dark:bg-[#1A7DF0]"
                    : "border border-[#080B35]/12 text-[#626879] hover:text-[#10122F] dark:border-white/15 dark:text-[#D4D7E5]"
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleStartExam("practice")}
              className="rounded-full border border-[#15D4D9]/40 bg-white px-4 py-2.5 text-[12px] font-bold text-[#7957F5] hover:bg-[#F3F4F8] dark:border-[#15D4D9]/35 dark:bg-[#111648] dark:text-[#15D4D9]"
            >
              Start Practice Mode
            </button>
            <button
              type="button"
              onClick={() => handleStartExam("timed")}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1A7DF0] px-5 py-2.5 text-[12px] font-bold text-white transition hover:bg-[#7957F5]"
            >
              <Play className="h-3.5 w-3.5" />
              Start Timed Mock ({selectedExam.practiceSprintMinutes} min Sprint • {examQuestions.length} Qs)
            </button>
          </div>
        </div>
      </div>

      {/* Exam History */}
      {history.length > 0 && (
        <div className="corp-card p-6">
          <h3 className="type-card text-[#10122F] dark:text-white">Recent Exam Attempts ({history.length})</h3>
          <div className="table-scroll mt-3">
            <table className="min-w-full text-left text-[12px]">
              <thead><tr className="border-b dark:border-white/15 text-[#626879]"><th className="py-2">Exam</th><th className="py-2">Mode</th><th className="py-2 text-right">Score</th><th className="py-2 text-right">Accuracy</th></tr></thead>
              <tbody className="divide-y dark:divide-[#080B35] tabular-nums">
                {history.slice(0, 8).map((h) => (
                  <tr key={h.attemptId}>
                    <td className="py-2 font-medium text-[#10122F] dark:text-white">{h.examName}</td>
                    <td className="py-2 capitalize">{h.mode}</td>
                    <td className="py-2 text-right font-bold">{h.netScore}/{h.maxMarks} ({h.normalizedPct}%)</td>
                    <td className="py-2 text-right font-semibold text-[#7957F5]">{h.accuracyPct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
