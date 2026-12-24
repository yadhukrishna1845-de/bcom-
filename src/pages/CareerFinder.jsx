import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, RotateCcw } from "lucide-react";
import quizQuestions from "../data/quiz.json";
import CareerResults from "./CareerResults";
import CareerFilters, { DEFAULT_CAREER_FILTERS } from "../components/CareerFilters";
import RoleCard from "../components/RoleCard";
import ProgressBar from "../components/ProgressBar";
import { computeCareerMatches } from "../utils/careerMatching";
import { getAllCertifications, getAllDepartments, getAllRoles } from "../utils/dataHelpers";
import { recordActivity, saveCareerFinderSummary } from "../services/dashboardStorage";

const SESSION_KEY = "bcom_career_finder_session_v1";

function loadSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return { currentIdx: 0, answers: {}, completed: false };
    const parsed = JSON.parse(raw);
    return {
      currentIdx: Number.isInteger(parsed.currentIdx) ? Math.max(0, Math.min(quizQuestions.length - 1, parsed.currentIdx)) : 0,
      answers: parsed.answers && typeof parsed.answers === "object" ? parsed.answers : {},
      completed: Boolean(parsed.completed)
    };
  } catch {
    return { currentIdx: 0, answers: {}, completed: false };
  }
}

export default function CareerFinder() {
  const departments = getAllDepartments();
  const roles = getAllRoles();
  const certifications = getAllCertifications();
  const [searchParams] = useSearchParams();
  const deptParam = searchParams.get("dept");

  const [mode, setMode] = useState(deptParam ? "browse" : "quiz");
  const [browseFilters, setBrowseFilters] = useState(() => ({
    ...DEFAULT_CAREER_FILTERS,
    dept: deptParam && departments.some((d) => d.id === deptParam) ? deptParam : "all"
  }));
  const [session, setSession] = useState(loadSession);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (deptParam && departments.some((d) => d.id === deptParam)) {
      setMode("browse");
      setBrowseFilters((prev) => ({ ...prev, dept: deptParam }));
    }
  }, [deptParam, departments]);

  const browseOptions = useMemo(() => {
    const industries = Array.from(new Set(roles.flatMap((r) => r.industrySectors || []))).sort();
    const skills = Array.from(new Set(roles.flatMap((r) => r.technicalSkills || []))).sort();
    const interests = Array.from(new Set(quizQuestions.map((q) => q.category)));
    return { industries, skills, interests };
  }, [roles]);

  const browseFilteredRoles = useMemo(() => {
    const levelRank = { Entry: 1, Intermediate: 2, Senior: 3 };
    const list = roles.filter((r) => {
      if (browseFilters.dept !== "all" && r.deptId !== browseFilters.dept) return false;
      if (browseFilters.careerLevel !== "all" && r.careerLevel !== browseFilters.careerLevel) return false;
      if (r.minSalaryINR < browseFilters.minSalary) return false;
      if (browseFilters.industry !== "all" && !(r.industrySectors || []).includes(browseFilters.industry)) return false;
      if (browseFilters.skill !== "all" && !(r.technicalSkills || []).includes(browseFilters.skill)) return false;
      if (browseFilters.certification !== "all" && !(r.certificationIds || []).includes(browseFilters.certification)) return false;
      return true;
    });
    const sorted = [...list];
    if (browseFilters.sortBy === "salary") {
      sorted.sort((a, b) => b.minSalaryINR - a.minSalaryINR || a.id.localeCompare(b.id));
    } else if (browseFilters.sortBy === "level") {
      sorted.sort((a, b) => (levelRank[a.careerLevel] || 9) - (levelRank[b.careerLevel] || 9));
    }
    return sorted;
  }, [roles, browseFilters]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage failures
    }
  }, [session]);

  const currentQ = quizQuestions[session.currentIdx];
  const answeredCount = quizQuestions.filter((q) => Boolean(session.answers[q.id])).length;
  const progressPct = Math.round(((session.currentIdx + 1) / quizQuestions.length) * 100);

  const results = React.useMemo(() => {
    if (!session.completed) return null;
    try {
      return computeCareerMatches(quizQuestions, session.answers, departments, roles, certifications);
    } catch {
      return null;
    }
  }, [session.completed, session.answers, departments, roles, certifications]);

  useEffect(() => {
    if (session.completed && results) {
      saveCareerFinderSummary({
        topRoles: results.topRoles.map((r) => ({ id: r.id, title: r.title, deptId: r.deptId, matchPct: r.matchPct })),
        topDepartments: results.topDepartments.map((d) => ({ id: d.id, title: d.title, matchPct: d.matchPct }))
      });
      recordActivity({
        type: "career_finder_completed",
        entityId: "career-finder-15q",
        title: "Career Finder (15-Question Assessment)",
        category: "Career Discovery",
        deptId: results.topDepartments[0]?.id || "",
        status: "Completed",
        path: "/career-finder"
      });
    }
  }, [session.completed, results]);

  const handleSelectOption = (optId) => {
    setErrorMsg("");
    setSession((prev) => ({
      ...prev,
      answers: { ...prev.answers, [currentQ.id]: optId }
    }));
  };

  const handleNext = () => {
    if (!session.answers[currentQ.id]) {
      setErrorMsg("Please select an option before moving to the next question.");
      return;
    }
    setErrorMsg("");
    if (session.currentIdx < quizQuestions.length - 1) {
      setSession((prev) => ({ ...prev, currentIdx: prev.currentIdx + 1 }));
    } else {
      const firstUnanswered = quizQuestions.findIndex((q) => !session.answers[q.id]);
      if (firstUnanswered !== -1) {
        setErrorMsg(`Please answer Question ${firstUnanswered + 1} before viewing results.`);
        setSession((prev) => ({ ...prev, currentIdx: firstUnanswered }));
        return;
      }
      setSession((prev) => ({ ...prev, completed: true }));
    }
  };

  const handlePrev = () => {
    setErrorMsg("");
    if (session.currentIdx > 0) {
      setSession((prev) => ({ ...prev, currentIdx: prev.currentIdx - 1 }));
    }
  };

  const handleJump = (idx) => {
    setErrorMsg("");
    setSession((prev) => ({ ...prev, currentIdx: idx }));
  };

  const handleRestart = () => {
    setErrorMsg("");
    setSession({ currentIdx: 0, answers: {}, completed: false });
  };

  if (mode === "browse") {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        <div className="corp-card flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#7957F5] dark:text-[#15D4D9]">
              Role Discovery Explorer
            </p>
            <h1 className="type-page mt-1 text-[#10122F] dark:text-white">
              Explore &amp; Filter All {roles.length} B.Com Roles
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setMode("quiz")}
            className="rounded-[10px] bg-[#1A7DF0] px-4 py-2.5 text-[12px] font-semibold text-white transition hover:bg-[#7957F5]"
          >
            {session.completed ? "View My Quiz Results" : "Take 15-Question Quiz"}
          </button>
        </div>

        <CareerFilters
          departments={departments}
          certifications={certifications}
          industries={browseOptions.industries}
          skills={browseOptions.skills}
          interests={browseOptions.interests}
          appliedFilters={browseFilters}
          onApply={setBrowseFilters}
          onClear={() => setBrowseFilters(DEFAULT_CAREER_FILTERS)}
        />

        {browseFilteredRoles.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {browseFilteredRoles.map((r) => (
              <RoleCard key={r.id} role={r} />
            ))}
          </div>
        ) : (
          <div className="corp-card p-10 text-center">
            <p className="text-[14px] text-[#626879] dark:text-[#D4D7E5]">
              No roles match your current filters. Clear a filter to see more results.
            </p>
          </div>
        )}
      </div>
    );
  }

  if (session.completed && results) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <CareerResults results={results} quizQuestions={quizQuestions} onRetake={handleRestart} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="corp-bento-ice mb-6 flex flex-wrap items-center justify-between gap-4 p-5 sm:p-7">
        <div>
          <span className="inline-flex rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold text-[#7957F5] dark:bg-[#111648] dark:text-[#15D4D9]">
            Interactive Career Assessment
          </span>
          <h1 className="type-page mt-2 text-[#10122F] dark:text-white">
            B.Com Career Finder (15 Questions)
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode("browse")}
            className="rounded-full border border-[#080B35]/12 bg-white px-4 py-2 text-[12px] font-semibold text-[#10122F] transition hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
          >
            Browse All {roles.length} Roles
          </button>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#080B35]/12 bg-white px-4 py-2 text-[12px] font-semibold text-[#10122F] transition hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart Assessment
          </button>
        </div>
      </div>

      {/* 15-Question Step Pills */}
      <div className="corp-card mb-5 p-5">
        <div className="mb-3 flex items-center justify-between text-[13px] font-semibold text-[#10122F] dark:text-white">
          <span>
            Question {session.currentIdx + 1} of {quizQuestions.length} &bull; {currentQ.category}
          </span>
          <span className="tabular-nums text-[#7957F5] dark:text-[#15D4D9]">
            {answeredCount} / {quizQuestions.length} Answered
          </span>
        </div>
        <ProgressBar value={progressPct} colorClass="bg-[#1A7DF0]" />
        <div className="mt-3.5 flex flex-wrap gap-1.5" role="navigation" aria-label="Question navigation">
          {quizQuestions.map((q, idx) => {
            const isCurrent = idx === session.currentIdx;
            const isAnswered = Boolean(session.answers[q.id]);
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => handleJump(idx)}
                aria-label={`Go to question ${idx + 1}`}
                className={`min-h-[36px] min-w-[34px] rounded-lg px-2 text-[12px] font-bold transition ${
                  isCurrent
                    ? "bg-[#1A7DF0] text-white ring-2 ring-[#15D4D9]/60"
                    : isAnswered
                    ? "bg-[#F7F8FC] text-[#7957F5] dark:bg-[#171D58] dark:text-[#15D4D9]"
                    : "bg-[#F7F8FC] text-[#626879] hover:bg-[#F3F4F8] hover:text-[#10122F] dark:bg-[#080B35] dark:text-[#D4D7E5]"
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Question Card */}
      <div className="corp-card p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-[#F7F8FC] px-3 py-1 text-[12px] font-bold text-[#7957F5] dark:bg-[#171D58] dark:text-[#15D4D9]">
            Category: {currentQ.category}
          </span>
          <span className="rounded-full bg-[#F7F8FC] px-2.5 py-0.5 text-[12px] font-bold text-[#7957F5] dark:bg-[#171D58] dark:text-[#D4D7E5]">
            Weight: {currentQ.weight}x
          </span>
        </div>

        <h2 className="type-card mt-4 text-[#10122F] dark:text-white sm:text-[22px]">
          {currentQ.question}
        </h2>

        <div className="mt-5 grid gap-3">
          {currentQ.options.map((opt) => {
            const selected = session.answers[currentQ.id] === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectOption(opt.id)}
                aria-pressed={selected}
                className={`flex items-start justify-between gap-3 rounded-2xl border-2 p-4 text-left transition ${
                  selected
                    ? "border-[#15D4D9] bg-[#F7F8FC] dark:border-[#15D4D9]/45 dark:bg-[#171D58]"
                    : "border-[#080B35]/12 bg-white hover:border-[#15D4D9]/40 hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#080B35]"
                }`}
              >
                <div>
                  <strong className="block text-[15px] font-bold text-[#10122F] dark:text-white">
                    {opt.label}
                  </strong>
                  <span className="mt-0.5 block text-[13px] text-[#626879] dark:text-[#D4D7E5]">
                    {opt.desc}
                  </span>
                </div>
                {selected && <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#7957F5]" />}
              </button>
            );
          })}
        </div>

        {errorMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-[12px] font-semibold text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-[#080B35]/12 pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-white/15">
          <button
            type="button"
            onClick={handlePrev}
            disabled={session.currentIdx === 0}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-[#080B35]/12 bg-white px-5 py-2.5 text-[13px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto dark:border-white/15 dark:bg-[#111648] dark:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-[#1A7DF0] px-6 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#7957F5] sm:w-auto"
          >
            {session.currentIdx === quizQuestions.length - 1 ? "Calculate My Career Matches" : "Next Question"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
