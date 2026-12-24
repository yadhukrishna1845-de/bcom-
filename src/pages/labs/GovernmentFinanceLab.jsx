import React, { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import LabShell from "../../components/labs/LabShell";
import ValidationMessage from "../../components/labs/ValidationMessage";
import auditData from "../../data/governmentAuditCases.json";
import psuData from "../../data/psuFinancialData.json";
import taxData from "../../data/commercialTaxCases.json";
import { calculatePsuVariance, evaluateGovernmentAuditDraft, reconcileCommercialTaxCase } from "../../utils/govFinanceFormulas";
import { computeLabScore } from "../../utils/labScoring";
import { formatINR } from "../../utils/salaryFormatter";

export default function GovernmentFinanceLab({ lab }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [activeTab, setActiveTab] = useState("audit");

  // Module A: CAG-Style Audit
  const [auditCaseIdx, setAuditCaseIdx] = useState(0);
  const [draft, setDraft] = useState({ criteria: "", condition: "", cause: "", effect: "", recommendation: "" });
  const [auditEval, setAuditEval] = useState(null);

  // Module B: PSU Finance (NTPC-modeled)
  const activeEnterprise = useMemo(
    () => psuData.enterprises.find((e) => e.difficulty === difficulty) || psuData.enterprises[0],
    [difficulty]
  );
  const psuVariance = useMemo(() => calculatePsuVariance(activeEnterprise.budgetItems), [activeEnterprise]);
  const [psuVarianceGuess, setPsuVarianceGuess] = useState("");

  // Module C: Commercial Tax
  const activeTaxCase = useMemo(
    () => taxData.cases.find((c) => c.difficulty === difficulty) || taxData.cases[0],
    [difficulty]
  );
  const taxReconcile = useMemo(() => reconcileCommercialTaxCase(activeTaxCase), [activeTaxCase]);
  const [studentTaxGap, setStudentTaxGap] = useState("");
  const [err, setErr] = useState("");

  const activeAuditCase = auditData.cases[auditCaseIdx] || auditData.cases[0];

  const handleLoadModelDraft = () => {
    setDraft({ ...activeAuditCase.modelAnswer });
    setErr("");
  };

  const handleSubmit = (hintsUsed, onSubmitAttempt) => {
    setErr("");
    if (activeTab === "audit") {
      const res = evaluateGovernmentAuditDraft(activeAuditCase, draft);
      if (!res.valid) {
        setErr(res.error);
        return;
      }
      setAuditEval(res);
      const scored = computeLabScore({ earnedPoints: res.scorePct, maxPoints: 100, hintsUsed });
      onSubmitAttempt(scored, `CAG-style Audit Memo evaluated across 5 elements (${res.matchedElements}/5 matched).`);
      return;
    }

    if (activeTab === "psu") {
      if (!psuVarianceGuess) {
        setErr("Select whether primary fuel/project expenditure is Favourable or Unfavourable before submitting.");
        return;
      }
      const fuelLine = psuVariance.rows.find((r) => r.id === "b2");
      const ok = psuVarianceGuess === (fuelLine?.status || "");
      const scored = computeLabScore({ earnedPoints: ok ? 100 : 40, maxPoints: 100, hintsUsed });
      onSubmitAttempt(scored, `Fuel cost variance: ₹${fuelLine?.variance} Cr (${fuelLine?.variancePct}%) — ${fuelLine?.status}.`);
      return;
    }

    const g = Number(studentTaxGap);
    if (!studentTaxGap || !Number.isFinite(g)) {
      setErr("Enter your calculated Total Tax Discrepancy (₹) before submitting.");
      return;
    }
    const ok = Math.abs(g - taxReconcile.totalTaxDiscrepancy) <= 500;
    const scored = computeLabScore({ earnedPoints: ok ? 100 : 35, maxPoints: 100, hintsUsed });
    onSubmitAttempt(
      scored,
      ok
        ? `Exact Commercial Tax Gap verified: ${formatINR(taxReconcile.totalTaxDiscrepancy)} (Output gap ${formatINR(taxReconcile.outputTaxShortfall)} + Excess ITC ${formatINR(taxReconcile.itcExcessClaimed)}).`
        : `Submitted ${formatINR(g)} vs reconciled discrepancy ${formatINR(taxReconcile.totalTaxDiscrepancy)}.`
    );
  };

  const handleReset = () => {
    setDraft({ criteria: "", condition: "", cause: "", effect: "", recommendation: "" });
    setAuditEval(null);
    setPsuVarianceGuess("");
    setStudentTaxGap("");
    setErr("");
  };

  return (
    <LabShell
      lab={lab}
      difficulty={difficulty}
      onDifficultyChange={(d) => {
        setDifficulty(d);
        setAuditEval(null);
      }}
      onResetWorkspace={handleReset}
      disclaimer={`${auditData.metadata.disclaimer} ${psuData.metadata.disclaimer}`}
      instructions={[
        "Module A: Review synthetic spending & voucher evidence and draft Criteria, Condition, Cause, Effect, and Recommendation.",
        "Module B: Compare Planned Budget vs Actuals across NTPC-modeled PSU statements.",
        "Module C: Contrast historical VAT vs GST and compute output turnover & ITC mismatches."
      ]}
    >
      {({ hintsUsed, onSubmitAttempt }) => (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "audit", label: "Module A: CAG-Style Public Audit" },
              { id: "psu", label: "Module B: PSU Finance (NTPC-Modeled)" },
              { id: "tax", label: "Module C: Commercial Tax Cases" }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => { setActiveTab(t.id); setErr(""); }}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                  activeTab === t.id
                    ? "bg-[#1A7DF0] text-white"
                    : "border border-[#080B35]/12 bg-white text-[#10122F] dark:border-white/15 dark:bg-[#111648] dark:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <ValidationMessage type="error" message={err} />

          {activeTab === "audit" && (
            <div className="space-y-4">
              <div className="corp-card p-5 text-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <select
                    aria-label="Choose audit case"
                    value={auditCaseIdx}
                    onChange={(e) => { setAuditCaseIdx(Number(e.target.value)); setAuditEval(null); }}
                    className="rounded-xl border px-3 py-2 font-semibold dark:border-white/15 dark:bg-[#080B35]"
                  >
                    {auditData.cases.map((c, idx) => (
                      <option key={c.id} value={idx}>{c.id}: {c.category} ({c.difficulty})</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleLoadModelDraft}
                    className="rounded-xl border border-purple-300 px-3 py-1.5 font-semibold text-[#7957F5] dark:border-purple-800 dark:text-[#15D4D9]"
                  >
                    Inspect Sample Audit Draft
                  </button>
                </div>

                <div className="rounded-xl bg-[#F7F8FC] p-4 dark:bg-[#080B35] space-y-1">
                  <p><strong>Department:</strong> {activeAuditCase.department} ({activeAuditCase.fy})</p>
                  <p><strong>Budget vs Actual:</strong> {formatINR(activeAuditCase.budgetAllocated)} vs {formatINR(activeAuditCase.actualExpenditure)}</p>
                  <p><strong>Evidence:</strong> {activeAuditCase.supportingDoc}</p>
                  <p className="text-[#10122F] dark:text-white">{activeAuditCase.scenario}</p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    ["criteria", "1. Criteria (Rule / Standard)"],
                    ["condition", "2. Condition (Observed Fact & ₹ Amount)"],
                    ["cause", "3. Cause (Control Failure)"],
                    ["effect", "4. Effect (Fiscal Impact)"],
                    ["recommendation", "5. Recommendation (Preventive Action)"]
                  ].map(([k, lbl]) => (
                    <div key={k} className={k === "recommendation" ? "sm:col-span-2" : ""}>
                      <label htmlFor={`ga-${k}`} className="mb-1 block font-bold">{lbl}</label>
                      <textarea
                        id={`ga-${k}`}
                        rows={2}
                        value={draft[k]}
                        onChange={(e) => setDraft((p) => ({ ...p, [k]: e.target.value }))}
                        className="w-full rounded-xl border px-3 py-2 text-xs dark:border-white/15 dark:bg-[#080B35]"
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleSubmit(hintsUsed, onSubmitAttempt)}
                  className="rounded-xl bg-[#1A7DF0] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#7957F5]"
                >
                  Submit Audit Observation Report
                </button>
                {auditEval && (
                  <p className="text-xs font-semibold text-[#7957F5] dark:text-[#15D4D9]">
                    Matched {auditEval.matchedElements} / {auditEval.totalElements} CAG observation elements.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === "psu" && (
            <div className="corp-card p-5 space-y-4 text-xs">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#10122F] dark:text-white">{activeEnterprise.name}</h3>
                  <p className="text-[#626879]">{activeEnterprise.fy} • Capacity: {activeEnterprise.installedCapacityMW} MW • PLF: {activeEnterprise.plfPct}%</p>
                </div>
                <span className="rounded-full bg-purple-100 px-2.5 py-1 font-bold text-purple-800 dark:bg-[#171D58]/60 dark:text-[#15D4D9]">
                  Units: ₹ Crores (Synthetic)
                </span>
              </div>

              {psuVariance.valid && (
                <>
                  <div className="table-scroll">
                    <table className="min-w-full text-left">
                      <thead><tr className="border-b dark:border-white/15 text-[#626879]"><th className="py-2">Budget Head</th><th className="py-2 text-right">Budget</th><th className="py-2 text-right">Actual</th><th className="py-2 text-right">Variance</th><th className="py-2 text-right">Status</th></tr></thead>
                      <tbody className="divide-y dark:divide-[#080B35] tabular-nums">
                        {psuVariance.rows.map((r) => (
                          <tr key={r.id}>
                            <td className="py-2 font-medium">{r.line}</td>
                            <td className="py-2 text-right">{r.budget}</td>
                            <td className="py-2 text-right">{r.actual}</td>
                            <td className="py-2 text-right">{r.variance > 0 ? `+${r.variance}` : r.variance} ({r.variancePct}%)</td>
                            <td className={`py-2 text-right font-bold ${r.status.startsWith("Favourable") ? "text-emerald-600" : "text-rose-600"}`}>{r.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={psuVariance.rows}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="line" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="budget" name="Budget ₹Cr" fill="#080B35" />
                        <Bar dataKey="actual" name="Actual ₹Cr" fill="#080B35" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </>
              )}

              <div className="flex flex-wrap items-end gap-3 border-t border-[#080B35]/12 pt-3 dark:border-white/15">
                <div className="flex-1 min-w-[220px]">
                  <label htmlFor="psu-var-pick" className="mb-1 block font-bold">Classify Fuel Cost Variance Status</label>
                  <select id="psu-var-pick" value={psuVarianceGuess} onChange={(e) => setPsuVarianceGuess(e.target.value)} className="w-full rounded-xl border px-3 py-2 dark:border-white/15 dark:bg-[#080B35]">
                    <option value="">-- Select --</option>
                    <option value="Favourable (F)">Favourable (F)</option>
                    <option value="Unfavourable (A)">Unfavourable (A)</option>
                  </select>
                </div>
                <button type="button" onClick={() => handleSubmit(hintsUsed, onSubmitAttempt)} className="rounded-xl bg-[#1A7DF0] px-5 py-2.5 font-bold text-white hover:bg-[#7957F5]">
                  Submit PSU Analysis
                </button>
              </div>
            </div>
          )}

          {activeTab === "tax" && (
            <div className="corp-card p-5 space-y-4 text-xs">
              <p className="rounded-xl bg-[#F7F8FC] p-3 text-[#626879] dark:bg-[#080B35] dark:text-[#D4D7E5]">
                <strong>VAT vs GST Note:</strong> {taxData.metadata.frameworkNote}
              </p>
              <div className="rounded-full border border-[#080B35]/12 p-4 dark:border-white/15 space-y-1.5">
                <h3 className="text-sm font-bold">{activeTaxCase.id}: {activeTaxCase.taxpayer} ({activeTaxCase.category})</h3>
                <p>{activeTaxCase.details}</p>
                <p>Reported Turnover: <strong>{formatINR(activeTaxCase.reportedSales)}</strong> | Verified Invoices/e-Way Turnover: <strong>{formatINR(activeTaxCase.verifiedInvoicesSales)}</strong> ({activeTaxCase.gstRatePct}% GST)</p>
                <p>Reported ITC: <strong>{formatINR(activeTaxCase.reportedITC)}</strong> | Eligible GSTR-2B ITC: <strong>{formatINR(activeTaxCase.eligibleITC)}</strong></p>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[220px]">
                  <label htmlFor="ctax-gap" className="mb-1 block font-bold">Total Educational Tax Discrepancy (₹)</label>
                  <input id="ctax-gap" type="number" value={studentTaxGap} onChange={(e) => setStudentTaxGap(e.target.value)} placeholder="Output Shortfall + Excess ITC" className="w-full rounded-xl border px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]" />
                </div>
                <button type="button" onClick={() => handleSubmit(hintsUsed, onSubmitAttempt)} className="rounded-xl bg-[#1A7DF0] px-5 py-2.5 font-bold text-white hover:bg-[#7957F5]">
                  Submit Commercial Tax Check
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </LabShell>
  );
}
