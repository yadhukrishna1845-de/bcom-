import React, { useMemo, useState } from "react";
import LabShell from "../../components/labs/LabShell";
import ValidationMessage from "../../components/labs/ValidationMessage";
import auditCases from "../../data/auditCases.json";
import { evaluateAuditResponse } from "../../utils/auditValidation";
import { computeLabScore } from "../../utils/labScoring";

const STATUS_OPTIONS = ["Correct", "Incorrect", "Incomplete", "Requires further investigation"];

const ERROR_CATEGORIES = Array.from(new Set(auditCases.map((c) => c.errorCategory)));
const AFFECTED_ACCOUNTS = Array.from(new Set(auditCases.map((c) => c.affectedAccount))).sort();

export default function AuditChallengeLab({ lab }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [responses, setResponses] = useState({});
  const [err, setErr] = useState("");
  const [evaluations, setEvaluations] = useState(null);

  const activeCases = useMemo(() => {
    if (difficulty === "easy") return auditCases.slice(0, 5);
    if (difficulty === "medium") return auditCases.slice(0, 10);
    return auditCases; // 20 cases in Hard
  }, [difficulty]);

  const updateResp = (caseId, field, value) => {
    setErr("");
    setResponses((prev) => ({
      ...prev,
      [caseId]: { ...(prev[caseId] || {}), [field]: value }
    }));
  };

  const handleSubmit = (hintsUsed, onSubmitAttempt) => {
    setErr("");
    const evals = [];
    let totalRatio = 0;
    let exactCount = 0;

    for (const c of activeCases) {
      const res = evaluateAuditResponse(c, responses[c.id] || {});
      if (!res.valid) {
        setErr(res.error);
        return;
      }
      evals.push({ caseObj: c, evalRes: res });
      totalRatio += res.scoreRatio;
      if (res.isFullyCorrect) exactCount++;
    }

    const earnedRatio = activeCases.length > 0 ? totalRatio / activeCases.length : 0;
    const scored = computeLabScore({
      baseScore: 100,
      correctCount: exactCount,
      totalCount: activeCases.length,
      earnedRatio,
      hintsUsed
    });

    setEvaluations(evals);
    onSubmitAttempt(
      scored,
      "Educational audit cases train error classification and preventive internal controls; they do not establish actual fraud or legal wrongdoing."
    );
  };

  const handleReset = () => {
    setResponses({});
    setEvaluations(null);
    setErr("");
  };

  return (
    <LabShell
      lab={lab}
      difficulty={difficulty}
      onDifficultyChange={(d) => {
        setDifficulty(d);
        handleReset();
      }}
      onResetWorkspace={handleReset}
      disclaimer="Educational Simulation (Sample Data) — Designed to practise vouching and error classification, not real legal or fraud investigation."
      instructions={[
        `Inspect all ${activeCases.length} audit vouchers for ${difficulty.toUpperCase()} difficulty.`,
        "Select whether each transaction is Correct, Incorrect, Incomplete, or Requires further investigation.",
        "Pick the error category, affected account, and write the corrective accounting treatment."
      ]}
    >
      {({ hintsUsed, onSubmitAttempt }) => (
        <div className="space-y-4">
          <ValidationMessage type="error" message={err} />

          {activeCases.map((c, idx) => {
            const resp = responses[c.id] || {};
            const ev = evaluations?.find((e) => e.caseObj.id === c.id);
            return (
              <article
                key={c.id}
                className="corp-card p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#7957F5] dark:text-[#15D4D9]">
                    {c.id} &bull; Case {idx + 1} of {activeCases.length}
                  </span>
                  <span className="rounded-md bg-[#F7F8FC] px-2 py-0.5 text-[11px] font-semibold uppercase text-[#626879] dark:bg-[#171D58] dark:text-[#D4D7E5]">
                    {c.difficulty}
                  </span>
                </div>

                <h3 className="mt-2 text-base font-bold text-[#10122F] dark:text-white">{c.background}</h3>
                <div className="mt-2 space-y-1 text-xs text-[#626879] dark:text-[#D4D7E5]">
                  <p><strong>Transaction:</strong> {c.transactionDetails}</p>
                  <p><strong>Supporting Doc:</strong> {c.supportingDoc}</p>
                  <p className="rounded-lg bg-[#F7F8FC] px-3 py-2 font-mono text-[#10122F] dark:bg-[#171D58]/70 dark:text-white">
                    <strong>Ledger Extract:</strong> {c.ledgerExtract}
                  </p>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor={`aud-st-${c.id}`} className="mb-1 block text-xs font-bold">Audit Status *</label>
                    <select
                      id={`aud-st-${c.id}`}
                      value={resp.status || ""}
                      onChange={(e) => updateResp(c.id, "status", e.target.value)}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-2.5 py-2 text-xs dark:border-white/15 dark:bg-[#080B35]"
                    >
                      <option value="">-- Select Status --</option>
                      {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`aud-cat-${c.id}`} className="mb-1 block text-xs font-bold">Error / Issue Category *</label>
                    <select
                      id={`aud-cat-${c.id}`}
                      value={resp.category || ""}
                      onChange={(e) => updateResp(c.id, "category", e.target.value)}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-2.5 py-2 text-xs dark:border-white/15 dark:bg-[#080B35]"
                    >
                      <option value="">-- Select Category --</option>
                      {ERROR_CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`aud-acc-${c.id}`} className="mb-1 block text-xs font-bold">Affected Account</label>
                    <select
                      id={`aud-acc-${c.id}`}
                      value={resp.affectedAccount || ""}
                      onChange={(e) => updateResp(c.id, "affectedAccount", e.target.value)}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-2.5 py-2 text-xs dark:border-white/15 dark:bg-[#080B35]"
                    >
                      <option value="">-- Optional --</option>
                      {AFFECTED_ACCOUNTS.map((acc) => <option key={acc} value={acc}>{acc}</option>)}
                    </select>
                  </div>
                </div>

                <div className="mt-3">
                  <label htmlFor={`aud-tr-${c.id}`} className="mb-1 block text-xs font-bold">
                    Corrected Treatment &amp; Reasoning
                  </label>
                  <input
                    id={`aud-tr-${c.id}`}
                    type="text"
                    value={resp.correctedTreatment || ""}
                    onChange={(e) => updateResp(c.id, "correctedTreatment", e.target.value)}
                    placeholder="Describe rectification entry or control needed..."
                    className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-xs dark:border-white/15 dark:bg-[#080B35]"
                  />
                </div>

                {ev && (
                  <div
                    className={`mt-3 rounded-xl border p-3 text-xs ${
                      ev.evalRes.isFullyCorrect
                        ? "border-[#080B35]/15 bg-[#F7F8FC] dark:border-emerald-900/50 dark:bg-emerald-950/30"
                        : "border-[#080B35]/15 bg-[#F7F8FC] dark:border-amber-900/50 dark:bg-amber-950/30"
                    }`}
                  >
                    <p className="font-bold text-[#10122F] dark:text-white">
                      {ev.evalRes.isFullyCorrect ? "✓ Accurate Finding" : "Review Finding"} — Expected: {c.expectedStatus} ({c.errorCategory})
                    </p>
                    <p className="mt-1"><strong>Treatment:</strong> {c.correctTreatment}</p>
                    <p className="mt-0.5"><strong>Principle:</strong> {c.principle} &bull; <strong>Implication:</strong> {c.auditImplication}</p>
                    <p className="mt-0.5"><strong>Prevention:</strong> {c.prevention}</p>
                  </div>
                )}
              </article>
            );
          })}

          <button
            type="button"
            onClick={() => handleSubmit(hintsUsed, onSubmitAttempt)}
            className="w-full rounded-full bg-[#1A7DF0] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#7957F5]"
          >
            Submit Audit Working Paper ({activeCases.length} Cases)
          </button>
        </div>
      )}
    </LabShell>
  );
}
