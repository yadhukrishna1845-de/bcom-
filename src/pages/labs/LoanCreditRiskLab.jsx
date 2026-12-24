import React, { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import LabShell from "../../components/labs/LabShell";
import ValidationMessage from "../../components/labs/ValidationMessage";
import bankingData from "../../data/bankingScenarios.json";
import { assessEducationalCreditRisk, generateAmortizationSchedule } from "../../utils/bankingFormulas";
import { computeLabScore } from "../../utils/labScoring";
import { formatINR } from "../../utils/salaryFormatter";

const PRESETS = bankingData.loanPresets;

export default function LoanCreditRiskLab({ lab }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [presetId, setPresetId] = useState(PRESETS[0].id);
  const [inputs, setInputs] = useState(() => ({ ...PRESETS[0] }));
  const [studentVerdict, setStudentVerdict] = useState({ decision: "", emiGuess: "", foirGuess: "" });
  const [err, setErr] = useState("");

  const assessment = useMemo(() => assessEducationalCreditRisk(inputs), [inputs]);
  const schedRes = useMemo(
    () => generateAmortizationSchedule(inputs.loanAmount, inputs.annualRatePct, Math.min(360, Number(inputs.tenureMonths) || 1)),
    [inputs.loanAmount, inputs.annualRatePct, inputs.tenureMonths]
  );

  const chartData = useMemo(() => {
    if (!schedRes.valid) return [];
    const step = Math.max(1, Math.floor(schedRes.schedule.length / 24));
    return schedRes.schedule
      .filter((_, idx) => idx % step === 0 || idx === schedRes.schedule.length - 1)
      .map((row) => ({
        month: `M${row.month}`,
        Principal: row.principal,
        Interest: row.interest
      }));
  }, [schedRes]);

  const loadPreset = (id) => {
    setPresetId(id);
    const p = PRESETS.find((x) => x.id === id);
    if (p) setInputs({ ...p });
    setErr("");
  };

  const handleGrade = (hintsUsed, onSubmitAttempt) => {
    setErr("");
    if (!assessment.valid) {
      setErr(assessment.error);
      return;
    }
    if (studentVerdict.emiGuess.trim() === "" || !studentVerdict.decision) {
      setErr("Enter your calculated EMI and select an educational risk decision before submitting.");
      return;
    }
    if (difficulty !== "easy" && studentVerdict.foirGuess.trim() === "") {
      setErr("Medium and Hard tiers also require your calculated FOIR %.");
      return;
    }

    let correct = 0;
    const total = difficulty === "easy" ? 2 : 3;

    if (Math.abs(Number(studentVerdict.emiGuess) - assessment.emi.emi) <= 150) correct++;
    if (studentVerdict.decision === assessment.riskCategory) correct++;
    if (difficulty !== "easy") {
      if (Math.abs(Number(studentVerdict.foirGuess) - assessment.foir.foirPct) <= 1.0) correct++;
    }

    const scored = computeLabScore({ baseScore: 100, correctCount: correct, totalCount: total, hintsUsed });
    onSubmitAttempt(
      scored,
      `EMI = ${formatINR(assessment.emi.emi)}/mo, FOIR = ${assessment.foir.foirPct}%, LTV = ${assessment.ltv.ltvPct}%, Educational Risk = ${assessment.riskCategory}.`
    );
  };

  const handleReset = () => {
    loadPreset(PRESETS[0].id);
    setStudentVerdict({ decision: "", emiGuess: "", foirGuess: "" });
  };

  return (
    <LabShell
      lab={lab}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      onResetWorkspace={handleReset}
      disclaimer="Educational Credit Risk Simulation (Sample Data) — Not an actual bank credit approval or underwriting decision."
      instructions={[
        "Select a sample applicant preset or enter custom income, EMI, rate, tenure, and collateral inputs.",
        "Inspect live EMI, FOIR %, LTV %, and amortization principal-vs-interest trends.",
        "Enter your calculated checks and educational risk classification to grade your attempt."
      ]}
    >
      {({ hintsUsed, onSubmitAttempt }) => (
        <div className="space-y-5">
          {/* Input Panel */}
          <div className="corp-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#10122F] dark:text-white">Loan &amp; Applicant Parameters</h3>
              <select
                aria-label="Load loan preset"
                value={presetId}
                onChange={(e) => loadPreset(e.target.value)}
                className="rounded-full border border-[#080B35]/12 bg-white px-3 py-1.5 text-xs font-semibold dark:border-white/15 dark:bg-[#080B35]"
              >
                {PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                ["monthlyIncome", "Monthly Net Income (₹)"],
                ["existingEmis", "Existing Monthly EMIs (₹)"],
                ["loanAmount", "Proposed Loan Amount (₹)"],
                ["annualRatePct", "Interest Rate (% p.a.)"],
                ["tenureMonths", "Tenure (Months)"],
                ["propertyValue", "Collateral / Property Value (₹, 0 if unsecured)"]
              ].map(([k, lbl]) => (
                <div key={k}>
                  <label htmlFor={`loan-${k}`} className="mb-1 block text-xs font-bold">{lbl}</label>
                  <input
                    id={`loan-${k}`}
                    type="number"
                    step={k === "annualRatePct" ? "0.1" : "1"}
                    value={inputs[k]}
                    onChange={(e) => setInputs((p) => ({ ...p, [k]: e.target.value }))}
                    className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                  />
                </div>
              ))}
              <div>
                <label htmlFor="loan-type" className="mb-1 block text-xs font-bold">Loan Type</label>
                <select
                  id="loan-type"
                  value={inputs.loanType}
                  onChange={(e) => setInputs((p) => ({ ...p, loanType: e.target.value }))}
                  className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#080B35]"
                >
                  <option value="Home Loan">Home Loan</option>
                  <option value="Personal Loan">Personal Loan</option>
                  <option value="MSME Working Capital">MSME Working Capital</option>
                  <option value="Consumer Durable">Consumer Durable</option>
                </select>
              </div>
              <div>
                <label htmlFor="loan-ch" className="mb-1 block text-xs font-bold">Credit History</label>
                <select
                  id="loan-ch"
                  value={inputs.creditHistory}
                  onChange={(e) => setInputs((p) => ({ ...p, creditHistory: e.target.value }))}
                  className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#080B35]"
                >
                  <option value="strong">Strong (750+ / Zero DPD)</option>
                  <option value="good">Good (700–749)</option>
                  <option value="weak">Weak (Past DPD / &lt;680)</option>
                </select>
              </div>
              <div>
                <label htmlFor="loan-emp" className="mb-1 block text-xs font-bold">Employment Stability</label>
                <select
                  id="loan-emp"
                  value={inputs.employmentStability}
                  onChange={(e) => setInputs((p) => ({ ...p, employmentStability: e.target.value }))}
                  className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#080B35]"
                >
                  <option value="stable">Stable (&gt;2 yrs tenure)</option>
                  <option value="moderate">Moderate (1–2 yrs)</option>
                  <option value="volatile">Volatile / New Freelance</option>
                </select>
              </div>
            </div>
          </div>

          <ValidationMessage type="error" message={err || (!assessment.valid ? assessment.error : "")} />

          {/* Live Formula Outputs */}
          {assessment.valid && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="corp-card p-4">
                <span className="text-xs text-[#626879]">Monthly EMI</span>
                <strong className="mt-1 block text-lg tabular-nums text-[#7957F5] dark:text-[#15D4D9]">
                  {formatINR(assessment.emi.emi)}
                </strong>
                <span className="text-[11px] text-[#626879]">Total Interest: {formatINR(assessment.emi.totalInterest)}</span>
              </div>
              <div className="corp-card p-4">
                <span className="text-xs text-[#626879]">FOIR %</span>
                <strong className="mt-1 block text-lg tabular-nums text-[#10122F] dark:text-white">
                  {assessment.foir.foirPct}%
                </strong>
                <span className="text-[11px] text-[#626879]">Remaining: {formatINR(assessment.foir.remainingIncome)}/mo</span>
              </div>
              <div className="corp-card p-4">
                <span className="text-xs text-[#626879]">LTV % &amp; Down Payment</span>
                <strong className="mt-1 block text-lg tabular-nums text-[#10122F] dark:text-white">
                  {assessment.ltv.ltvPct ? `${assessment.ltv.ltvPct}%` : "Unsecured"}
                </strong>
                <span className="text-[11px] text-[#626879]">
                  {assessment.ltv.downPayment ? `Down Pay: ${formatINR(assessment.ltv.downPayment)}` : "No property collateral"}
                </span>
              </div>
              <div className="corp-card p-4">
                <span className="text-xs text-[#626879]">Educational Risk Score</span>
                <strong className="mt-1 block text-lg text-[#10122F] dark:text-white">
                  {assessment.riskCategory} ({assessment.riskScore}/100)
                </strong>
                <span className="text-[11px] text-[#626879]">Simulated benchmark</span>
              </div>
            </div>
          )}

          {/* Student Grading Task */}
          <div className="corp-card p-5">
            <h3 className="text-base font-bold text-[#10122F] dark:text-white">
              Verify &amp; Submit Credit Evaluation ({difficulty.toUpperCase()})
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="lc-ans-emi" className="mb-1 block text-xs font-bold">Confirm Monthly EMI (₹)</label>
                <input
                  id="lc-ans-emi"
                  type="number"
                  value={studentVerdict.emiGuess}
                  onChange={(e) => setStudentVerdict((p) => ({ ...p, emiGuess: e.target.value }))}
                  placeholder="Enter computed EMI"
                  className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                />
              </div>
              {difficulty !== "easy" && (
                <div>
                  <label htmlFor="lc-ans-foir" className="mb-1 block text-xs font-bold">Confirm FOIR (%)</label>
                  <input
                    id="lc-ans-foir"
                    type="number"
                    step="0.1"
                    value={studentVerdict.foirGuess}
                    onChange={(e) => setStudentVerdict((p) => ({ ...p, foirGuess: e.target.value }))}
                    placeholder="e.g. 39.5"
                    className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                  />
                </div>
              )}
              <div>
                <label htmlFor="lc-ans-dec" className="mb-1 block text-xs font-bold">Risk Classification</label>
                <select
                  id="lc-ans-dec"
                  value={studentVerdict.decision}
                  onChange={(e) => setStudentVerdict((p) => ({ ...p, decision: e.target.value }))}
                  className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#080B35]"
                >
                  <option value="">-- Select Classification --</option>
                  <option value="Lower Risk">Lower Risk</option>
                  <option value="Moderate Risk">Moderate Risk</option>
                  <option value="Higher Risk">Higher Risk</option>
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleGrade(hintsUsed, onSubmitAttempt)}
              className="mt-4 rounded-full bg-[#1A7DF0] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#7957F5]"
            >
              Submit Credit Evaluation
            </button>
          </div>

          {/* Amortization Chart & Schedule */}
          {schedRes.valid && (
            <div className="space-y-4 corp-card p-5">
              <h3 className="text-base font-bold text-[#10122F] dark:text-white">
                Amortization Schedule: Principal vs Interest Over Time
              </h3>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(val) => formatINR(val)} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Area type="monotone" dataKey="Principal" stackId="1" stroke="#7957F5" fill="#080B35" />
                    <Area type="monotone" dataKey="Interest" stackId="1" stroke="#080B35" fill="#E8E8ED" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="table-scroll max-h-60 overflow-y-auto rounded-full border border-[#080B35]/12 dark:border-white/15">
                <table className="min-w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 bg-[#F7F8FC] dark:bg-[#171D58]">
                    <tr className="text-[11px] font-bold uppercase text-[#626879]">
                      <th className="px-3 py-2">Month</th>
                      <th className="px-3 py-2 text-right">Opening</th>
                      <th className="px-3 py-2 text-right">EMI</th>
                      <th className="px-3 py-2 text-right">Interest</th>
                      <th className="px-3 py-2 text-right">Principal</th>
                      <th className="px-3 py-2 text-right">Closing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8E8ED] dark:divide-[#080B35]">
                    {schedRes.schedule.slice(0, 24).map((row) => (
                      <tr key={row.month}>
                        <td className="px-3 py-1.5 font-mono">{row.month}</td>
                        <td className="px-3 py-1.5 text-right tabular-nums">{formatINR(row.openingBalance)}</td>
                        <td className="px-3 py-1.5 text-right tabular-nums">{formatINR(row.emi)}</td>
                        <td className="px-3 py-1.5 text-right tabular-nums text-[#7957F5] dark:text-[#15D4D9]">{formatINR(row.interest)}</td>
                        <td className="px-3 py-1.5 text-right tabular-nums text-[#7957F5] dark:text-[#15D4D9]">{formatINR(row.principal)}</td>
                        <td className="px-3 py-1.5 text-right tabular-nums">{formatINR(row.closingBalance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {schedRes.schedule.length > 24 && (
                <p className="text-[11px] text-[#626879]">Showing first 24 of {schedRes.schedule.length} monthly instalments.</p>
              )}
            </div>
          )}
        </div>
      )}
    </LabShell>
  );
}
