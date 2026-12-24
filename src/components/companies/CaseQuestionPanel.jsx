import React, { useState } from "react";
import ValidationMessage from "../labs/ValidationMessage";
import { recordActivity } from "../../services/dashboardStorage";
import { apiRequest, hasAuthToken } from "../../services/apiClient.js";

const PROGRESS_KEY = "bcom_company_case_progress_v1";

function loadCompanyCaseStats(companyId) {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return null;
    const all = JSON.parse(raw);
    return all?.[companyId] || null;
  } catch {
    return null;
  }
}

function saveCompanyCaseStats(companyId, scorePct, correctCount, totalCount) {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    const all = raw ? JSON.parse(raw) : {};
    const prev = all[companyId] || { attempts: 0, bestScore: 0 };
    all[companyId] = {
      bestScore: Math.max(Number(prev.bestScore) || 0, scorePct),
      latestScore: scorePct,
      correctCount,
      totalCount,
      attempts: (Number(prev.attempts) || 0) + 1,
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(all));
    return all[companyId];
  } catch {
    return null;
  }
}

export default function CaseQuestionPanel({ companyId, companyName, questions = [] }) {
  const [mode, setMode] = useState("assessment");
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [err, setErr] = useState("");
  const [savedStats, setSavedStats] = useState(() => loadCompanyCaseStats(companyId));

  const handleSubmit = () => {
    setErr("");
    const missing = questions.filter((q) => answers[q.id] === undefined);
    if (missing.length > 0) {
      setErr(`Please select an answer for all ${questions.length} case questions (${missing.length} remaining).`);
      return;
    }
    let right = 0;
    for (const q of questions) {
      if (Number(answers[q.id]) === Number(q.correctIndex)) right += 1;
    }
    const pct = Math.round((right / questions.length) * 100);
    setSubmitted(true);
    const updated = saveCompanyCaseStats(companyId, pct, right, questions.length);
    if (updated) setSavedStats(updated);
    if (hasAuthToken()) {
      apiRequest(`/api/student/companies/${encodeURIComponent(companyId)}/cases`, {
        method: "POST",
        body: {
          companyName,
          score: pct,
          correctCount: right,
          totalCount: questions.length
        }
      }).catch(() => {});
    }
    recordActivity({
      type: "company_case_completed",
      entityId: companyId,
      title: `Case Questions: ${companyName}`,
      category: "Company Library",
      score: pct,
      status: "Completed",
      path: `/companies/${companyId}`
    });
  };

  const handleRetake = () => {
    setAnswers({});
    setSubmitted(false);
    setErr("");
  };

  return (
    <div className="space-y-4 text-[13px]">
      <div className="corp-card flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h3 className="type-card text-[#10122F] dark:text-white">
            Case Study &amp; Practical Questions — {companyName} ({questions.length} Questions)
          </h3>
          <p className="mt-0.5 text-[12px] text-[#626879] dark:text-[#D4D7E5]">
            {savedStats
              ? `Best Score: ${savedStats.bestScore}% | Latest: ${savedStats.latestScore}% (${savedStats.attempts} attempt(s) saved in browser)`
              : "Answers stay hidden in Assessment Mode until submission."}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode("assessment")}
            className={`rounded-[10px] px-3.5 py-2 text-[12px] font-bold transition ${
              mode === "assessment"
                ? "bg-[#1A7DF0] text-white dark:bg-[#1A7DF0]"
                : "border border-[#080B35]/12 text-[#10122F] dark:border-white/15 dark:text-white"
            }`}
          >
            Assessment Mode
          </button>
          <button
            type="button"
            onClick={() => setMode("learning")}
            className={`rounded-[10px] px-3.5 py-2 text-[12px] font-bold transition ${
              mode === "learning"
                ? "bg-[#1A7DF0] text-white"
                : "border border-[#080B35]/12 text-[#10122F] dark:border-white/15 dark:text-white"
            }`}
          >
            Learning Mode (Show Explanations)
          </button>
        </div>
      </div>

      <ValidationMessage type="error" message={err} />

      <div className="space-y-4">
        {questions.map((q, idx) => {
          const picked = answers[q.id];
          const reveal = mode === "learning" || submitted;
          const isCorrect = Number(picked) === Number(q.correctIndex);

          return (
            <div key={q.id} className="corp-card p-6">
              <p className="text-[15px] font-bold text-[#10122F] dark:text-white">
                Case Q{idx + 1}. {q.question}
              </p>
              <div className="mt-3.5 grid gap-2.5">
                {q.options.map((opt, oIdx) => {
                  const selected = picked === oIdx;
                  let cls = selected
                    ? "border-[#15D4D9] bg-[#F7F8FC] dark:bg-[#171D58]"
                    : "border-[#080B35]/12 hover:border-[#15D4D9]/40 dark:border-white/15";
                  if (reveal) {
                    if (oIdx === q.correctIndex) cls = "border-[#080B35]/12 bg-[#F7F8FC] dark:bg-[#171D58]";
                    else if (selected && !isCorrect) cls = "border-rose-500 bg-rose-50 dark:bg-rose-950/30";
                  }
                  return (
                    <button
                      key={oIdx}
                      type="button"
                      disabled={submitted}
                      onClick={() => setAnswers((p) => ({ ...p, [q.id]: oIdx }))}
                      className={`rounded-xl border-2 p-3.5 text-left text-[13px] transition ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {reveal && (
                <div className="mt-3.5 rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-3.5 text-[13px] text-[#10122F] dark:border-white/15 dark:bg-[#080B35] dark:text-white">
                  <strong className="text-[#10122F] dark:text-[#15D4D9]">Explanation:</strong> {q.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        {!submitted ? (
          <button
            type="button"
            onClick={handleSubmit}
            className="rounded-[10px] bg-[#1A7DF0] px-5 py-2.5 text-[13px] font-bold text-white transition hover:bg-[#7957F5]"
          >
            Submit Answers ({questions.length} Questions)
          </button>
        ) : (
          <button
            type="button"
            onClick={handleRetake}
            className="rounded-[10px] bg-[#1A7DF0] px-5 py-2.5 text-[13px] font-bold text-white transition hover:bg-[#7957F5]"
          >
            Retake Case Quiz
          </button>
        )}
      </div>
    </div>
  );
}
