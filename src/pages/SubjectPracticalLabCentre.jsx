import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  HelpCircle,
  Play,
  Sparkles,
  Trophy
} from "lucide-react";
import Breadcrumbs from "../components/Breadcrumbs";
import AcademicProfileBar from "../components/academic/AcademicProfileBar";
import { SUBJECT_LABS } from "../data/subjectPracticalLabs";
import { useAcademic } from "../context/AcademicContext";
import { useApp } from "../context/AppContext";
import { academicApi } from "../services/apiClient";

function computeStats(arr) {
  const nums = arr.filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  if (!nums.length) return { mean: 0, median: 0, range: 0 };
  const sum = nums.reduce((s, x) => s + x, 0);
  const mean = Number((sum / nums.length).toFixed(2));
  const mid = Math.floor(nums.length / 2);
  const median = nums.length % 2 === 1 ? nums[mid] : Number(((nums[mid - 1] + nums[mid]) / 2).toFixed(2));
  const range = Number((nums[nums.length - 1] - nums[0]).toFixed(2));
  return { mean, median, range };
}

export default function SubjectPracticalLabCentre() {
  const { auth } = useApp();
  const { profile, versionLabel } = useAcademic();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialLabId = searchParams.get("lab") || SUBJECT_LABS[0].id;
  const [selectedLabId, setSelectedLabId] = useState(
    SUBJECT_LABS.some((l) => l.id === initialLabId) ? initialLabId : SUBJECT_LABS[0].id
  );
  const [difficulty, setDifficulty] = useState("easy");
  const [inputs, setInputs] = useState({});
  const [caseChoice, setCaseChoice] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const [result, setResult] = useState(null);
  const [labHistory, setLabHistory] = useState({ summary: {}, attempts: [] });

  const activeLab = useMemo(
    () => SUBJECT_LABS.find((l) => l.id === selectedLabId) || SUBJECT_LABS[0],
    [selectedLabId]
  );
  const scenario = activeLab.scenarios[difficulty] || activeLab.scenarios.easy;

  useEffect(() => {
    setInputs({});
    setCaseChoice(null);
    setShowHint(false);
    setResult(null);
  }, [selectedLabId, difficulty]);

  useEffect(() => {
    if (auth?.isAuthenticated) {
      academicApi.getLabHistory(profile.syllabusVersionCode).then((res) => {
        if (res.ok) setLabHistory({ summary: res.data?.summary || {}, attempts: res.data?.attempts || [] });
      });
    } else {
      try {
        const local = JSON.parse(localStorage.getItem(`commercia_subj_labs_${profile.syllabusVersionCode}`) || "{}");
        setLabHistory({ summary: local.summary || {}, attempts: local.attempts || [] });
      } catch {
        setLabHistory({ summary: {}, attempts: [] });
      }
    }
  }, [auth?.isAuthenticated, profile.syllabusVersionCode]);

  const recordAttempt = async (score, passed, feedbackObj) => {
    const payload = {
      versionCode: profile.syllabusVersionCode,
      labId: activeLab.id,
      labTitle: activeLab.title,
      courseCode: activeLab.courseCode,
      moduleNo: activeLab.moduleNo,
      difficulty,
      score,
      accuracyPct: score,
      passed,
      answers: inputs,
      feedback: feedbackObj
    };
    if (auth?.isAuthenticated) {
      const res = await academicApi.saveLabAttempt(payload);
      if (res.ok) setLabHistory({ summary: res.data?.summary || {}, attempts: res.data?.attempts || [] });
    } else {
      const prev = labHistory.summary[activeLab.id];
      const nextSummary = {
        ...labHistory.summary,
        [activeLab.id]: {
          labId: activeLab.id,
          courseCode: activeLab.courseCode,
          bestScore: Math.max(prev?.bestScore || 0, score),
          latestScore: score,
          attempts: (prev?.attempts || 0) + 1,
          passed: Boolean(prev?.passed || passed)
        }
      };
      const nextAttempts = [{ ...payload, completedAt: new Date().toISOString() }, ...labHistory.attempts].slice(0, 40);
      const next = { summary: nextSummary, attempts: nextAttempts };
      setLabHistory(next);
      localStorage.setItem(`commercia_subj_labs_${profile.syllabusVersionCode}`, JSON.stringify(next));
    }
  };

  const handleCheck = () => {
    const feedback = [];
    let correct = 0;
    let total = 1;

    if (activeLab.workspaceType === "financial_accounting") {
      const entries = Object.entries(scenario.expected);
      total = entries.length;
      for (const [k, exp] of entries) {
        const val = Number(String(inputs[k] || "").replace(/[,₹\s]/g, ""));
        const ok = Number.isFinite(val) && Math.abs(val - exp) <= 1;
        if (ok) correct += 1;
        feedback.push({ label: k, ok, given: inputs[k] || "—", expected: exp });
      }
    } else if (activeLab.workspaceType === "numeric_fields") {
      total = scenario.fields.length;
      for (const f of scenario.fields) {
        const tol = f.tol ?? 1;
        const val = Number(String(inputs[f.key] || "").replace(/[,₹%\sx]/g, ""));
        const ok = Number.isFinite(val) && Math.abs(val - f.expected) <= tol;
        if (ok) correct += 1;
        feedback.push({ label: f.label, ok, given: inputs[f.key] || "—", expected: f.expected });
      }
    } else if (activeLab.workspaceType === "statistics") {
      const stats = computeStats(scenario.dataset);
      const checks = [
        { key: "mean", label: "Arithmetic Mean", exp: stats.mean },
        { key: "median", label: "Median", exp: stats.median },
        { key: "range", label: "Range (Max − Min)", exp: stats.range }
      ];
      total = checks.length;
      for (const c of checks) {
        const val = Number(inputs[c.key]);
        const ok = Number.isFinite(val) && Math.abs(val - c.exp) <= 0.1;
        if (ok) correct += 1;
        feedback.push({ label: c.label, ok, given: inputs[c.key] || "—", expected: c.exp });
      }
    } else if (activeLab.workspaceType === "case_decision") {
      total = 1;
      const ok = caseChoice === scenario.correctIdx;
      correct = ok ? 1 : 0;
      feedback.push({
        label: "Case Decision",
        ok,
        given: caseChoice !== null ? scenario.options[caseChoice] : "No selection",
        expected: scenario.options[scenario.correctIdx],
        explanation: scenario.explanation
      });
    }

    const score = Math.round((correct / total) * 100);
    const passed = score >= 60;
    const summaryObj = { score, correct, total, passed, feedback };
    setResult(summaryObj);
    recordAttempt(score, passed, summaryObj);
  };

  const chartData =
    activeLab.workspaceType === "statistics"
      ? (scenario.dataset || []).map((v, i) => ({ name: `P${i + 1}`, value: v }))
      : [];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Practical Lab Centre" }]} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#15D4D9]/15 px-3 py-1 text-xs font-bold text-[#0B8F93] dark:text-[#15D4D9]">
            <FlaskConical className="h-3.5 w-3.5" />
            Interactive Syllabus-Linked Labs ({versionLabel})
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-[#10122F] dark:text-white">
            Practical Lab Centre
          </h1>
          <p className="mt-1 text-sm text-[#555B70] dark:text-[#D4D7E5]">
            Hands-on workspaces mapped to B.Com Honours courses. Labs only mark completed after you submit and pass (&ge;60%).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/labs"
            className="rounded-xl border border-[#D4D9EC] px-3.5 py-2 text-xs font-bold text-[#10122F] hover:bg-[#F4F6FC] dark:border-white/15 dark:text-white"
          >
            19 Career Practice Labs →
          </Link>
          <Link
            to="/syllabus/labs"
            className="rounded-xl border border-[#D4D9EC] px-3.5 py-2 text-xs font-bold text-[#10122F] hover:bg-[#F4F6FC] dark:border-white/15 dark:text-white"
          >
            Key-Locked Tier Labs →
          </Link>
        </div>
      </div>

      <AcademicProfileBar />

      <div className="grid gap-6 lg:grid-cols-[310px_1fr]">
        {/* Lab Selector List */}
        <aside className="space-y-2.5">
          {SUBJECT_LABS.map((lab) => {
            const st = labHistory.summary[lab.id];
            const active = lab.id === activeLab.id;
            return (
              <button
                key={lab.id}
                type="button"
                onClick={() => {
                  setSelectedLabId(lab.id);
                  const next = new URLSearchParams(searchParams);
                  next.set("lab", lab.id);
                  setSearchParams(next, { replace: true });
                }}
                className={`w-full rounded-2xl border p-3.5 text-left transition ${
                  active
                    ? "border-[#7957F5] bg-[#7957F5]/10 shadow-sm dark:border-[#15D4D9] dark:bg-[#15D4D9]/10"
                    : "border-[#E4E7F2] bg-white hover:border-[#7957F5]/40 dark:border-white/10 dark:bg-[#0E1348]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#7957F5] dark:text-[#15D4D9]">
                    {lab.category} • {lab.courseCode}
                  </span>
                  {st?.passed && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                </div>
                <div className="mt-1 text-xs font-extrabold text-[#10122F] dark:text-white">
                  {lab.title}
                </div>
                <div className="mt-1.5 flex items-center gap-3 text-[10px] font-semibold text-[#626879] dark:text-[#B8BFDF]">
                  <span>Sem {lab.semester}</span>
                  <span>Best: {st ? `${st.bestScore}%` : "—"}</span>
                  <span>Tries: {st?.attempts || 0}</span>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Active Interactive Workspace */}
        <section className="space-y-5 rounded-3xl border border-[#E4E7F2] bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0E1348]">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ECEFF7] pb-4 dark:border-white/10">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[#10122F] px-2 py-0.5 text-[11px] font-bold text-white dark:bg-[#15D4D9] dark:text-[#080B35]">
                  {activeLab.courseCode}
                </span>
                <span className="text-xs font-bold text-[#7957F5] dark:text-[#CFC2FF]">
                  Sem {activeLab.semester} • Module {activeLab.moduleNo}
                </span>
              </div>
              <h2 className="mt-2 text-2xl font-black text-[#10122F] dark:text-white">
                {activeLab.title}
              </h2>
              <p className="mt-1 text-xs text-[#555B70] dark:text-[#D4D7E5]">
                <strong>Objective:</strong> {activeLab.objective}
              </p>
            </div>

            <div className="flex gap-1.5 rounded-xl bg-[#F2F4FB] p-1 dark:bg-white/10">
              {["easy", "medium", "advanced"].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition ${
                    difficulty === d
                      ? "bg-[#7957F5] text-white"
                      : "text-[#555B70] hover:text-[#10122F] dark:text-[#D4D7E5]"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {activeLab.taxYearNote && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{activeLab.taxYearNote}</span>
            </div>
          )}

          {/* Scenario */}
          <div className="rounded-2xl bg-[#F7F9FF] p-4 dark:bg-[#080B35]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#5C3CD6] dark:text-[#CFC2FF]">
              Problem Statement ({difficulty})
            </div>
            <p className="mt-1.5 text-sm font-semibold leading-relaxed text-[#10122F] dark:text-white">
              {scenario.prompt}
            </p>
          </div>

          {/* Interactive Inputs */}
          {activeLab.workspaceType === "financial_accounting" && (
            <div className="grid gap-4 sm:grid-cols-2">
              {Object.keys(scenario.expected).map((key) => (
                <label key={key} className="block space-y-1">
                  <span className="text-xs font-bold capitalize text-[#3A4158] dark:text-[#D4D7E5]">
                    {key.replace(/([A-Z])/g, " $1")} (₹)
                  </span>
                  <input
                    type="number"
                    value={inputs[key] || ""}
                    onChange={(e) => setInputs({ ...inputs, [key]: e.target.value })}
                    placeholder="Enter amount in ₹"
                    className="w-full rounded-xl border border-[#D4D9EC] bg-[#FAFBFF] px-3.5 py-2.5 text-sm font-bold dark:border-white/15 dark:bg-[#080B35]"
                  />
                </label>
              ))}
            </div>
          )}

          {activeLab.workspaceType === "numeric_fields" && (
            <div className="grid gap-4 sm:grid-cols-2">
              {scenario.fields.map((f) => (
                <label key={f.key} className="block space-y-1">
                  <span className="text-xs font-bold text-[#3A4158] dark:text-[#D4D7E5]">{f.label}</span>
                  <input
                    type="number"
                    step="any"
                    value={inputs[f.key] || ""}
                    onChange={(e) => setInputs({ ...inputs, [f.key]: e.target.value })}
                    placeholder="Enter value"
                    className="w-full rounded-xl border border-[#D4D9EC] bg-[#FAFBFF] px-3.5 py-2.5 text-sm font-bold dark:border-white/15 dark:bg-[#080B35]"
                  />
                </label>
              ))}
            </div>
          )}

          {activeLab.workspaceType === "statistics" && (
            <div className="space-y-4">
              <div className="h-52 w-full rounded-2xl border border-[#E4E7F2] bg-[#FAFBFF] p-3 dark:border-white/10 dark:bg-[#080B35]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="name" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#7957F5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  { key: "mean", label: "Arithmetic Mean" },
                  { key: "median", label: "Median" },
                  { key: "range", label: "Range (Max − Min)" }
                ].map((f) => (
                  <label key={f.key} className="block space-y-1">
                    <span className="text-xs font-bold text-[#3A4158] dark:text-[#D4D7E5]">{f.label}</span>
                    <input
                      type="number"
                      step="any"
                      value={inputs[f.key] || ""}
                      onChange={(e) => setInputs({ ...inputs, [f.key]: e.target.value })}
                      className="w-full rounded-xl border border-[#D4D9EC] bg-[#FAFBFF] px-3 py-2 text-sm font-bold dark:border-white/15 dark:bg-[#080B35]"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {activeLab.workspaceType === "case_decision" && (
            <div className="space-y-3">
              <p className="text-sm font-extrabold text-[#10122F] dark:text-white">{scenario.question}</p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {scenario.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCaseChoice(idx)}
                    className={`rounded-xl border px-4 py-3 text-left text-xs font-bold transition ${
                      caseChoice === idx
                        ? "border-[#7957F5] bg-[#7957F5] text-white"
                        : "border-[#D4D9EC] bg-[#FAFBFF] text-[#10122F] hover:border-[#7957F5]/50 dark:border-white/15 dark:bg-[#080B35] dark:text-white"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleCheck}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
            >
              <Play className="h-4 w-4" />
              Validate & Save Score
            </button>
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4D9EC] px-4 py-2.5 text-xs font-bold text-[#10122F] hover:bg-[#F4F6FC] dark:border-white/15 dark:text-white"
            >
              <HelpCircle className="h-4 w-4 text-[#7957F5]" />
              {showHint ? "Hide Hint" : "Show Hint"}
            </button>
            <Link
              to={`/theory?course=${encodeURIComponent(activeLab.courseCode)}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#15D4D9] px-4 py-2.5 text-xs font-bold text-[#0B8F93] hover:bg-[#15D4D9]/10 dark:text-[#15D4D9]"
            >
              <BookOpen className="h-4 w-4" />
              Review Theory
            </Link>
            <button
              type="button"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent("commercia:open-santa", {
                    detail: {
                      prompt: `Give me step-by-step practical lab guidance for ${activeLab.title} (${activeLab.courseCode}) — ${scenario.prompt}`
                    }
                  })
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#7957F5] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#6442E2]"
            >
              <Sparkles className="h-4 w-4" />
              Ask Lab Assistant
            </button>
          </div>

          {showHint && (
            <div className="rounded-xl border border-[#7957F5]/30 bg-[#7957F5]/10 p-3.5 text-xs font-semibold text-[#4B2DB5] dark:text-[#DFD5FF]">
              <strong>Hint:</strong> {scenario.hint}
            </div>
          )}

          {result && (
            <div
              className={`space-y-3 rounded-2xl border p-4 ${
                result.passed
                  ? "border-emerald-300 bg-emerald-50 dark:border-emerald-700/50 dark:bg-emerald-950/30"
                  : "border-rose-300 bg-rose-50 dark:border-rose-700/50 dark:bg-rose-950/30"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-base font-black text-[#10122F] dark:text-white">
                  <Trophy className={`h-5 w-5 ${result.passed ? "text-emerald-600" : "text-rose-500"}`} />
                  Score: {result.score}% ({result.correct}/{result.total} verified) —{" "}
                  {result.passed ? "Lab Passed & Saved!" : "Needs Revision (<60%)"}
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {result.feedback.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg bg-white/80 p-2.5 text-xs dark:bg-[#080B35]/70"
                  >
                    <div className="font-bold">
                      {item.ok ? "✅" : "❌"} {item.label}
                    </div>
                    <div className="mt-0.5 text-[#555B70] dark:text-[#C4CBE8]">
                      Your answer: <strong>{item.given}</strong> | Expected: <strong>{item.expected}</strong>
                    </div>
                    {item.explanation && <div className="mt-1 italic">{item.explanation}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
