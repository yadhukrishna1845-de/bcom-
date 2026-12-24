import React, { useMemo, useState } from "react";
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Plus, Trash2 } from "lucide-react";
import LabShell from "../../components/labs/LabShell";
import ValidationMessage from "../../components/labs/ValidationMessage";
import portfolioData from "../../data/portfolioSampleData.json";
import {
  calculateCompoundFV,
  calculatePortfolioAllocation,
  calculateSipFV
} from "../../utils/wealthFormulas";
import { computeLabScore } from "../../utils/labScoring";
import { formatINR } from "../../utils/salaryFormatter";

const CATEGORIES = ["Equity", "Debt", "Mutual Funds", "Fixed Deposits", "Gold", "Cash"];
const PIE_COLORS = ["#7957F5", "#15D4D9", "#7BF2C0", "#D92BEA", "#F4EC00", "#F04450"];

export default function WealthPortfolioLab({ lab }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [holdings, setHoldings] = useState(() => portfolioData.defaultHoldings.map((h) => ({ ...h })));
  const [years, setYears] = useState(10);
  const [compounding, setCompounding] = useState(1);
  const [monthlySip, setMonthlySip] = useState(10000);
  const [selectedScenario, setSelectedScenario] = useState("moderate");
  const [studentReturnGuess, setStudentReturnGuess] = useState("");
  const [studentConcChoice, setStudentConcChoice] = useState("");
  const [err, setErr] = useState("");

  const alloc = useMemo(() => calculatePortfolioAllocation(holdings), [holdings]);
  const lumpProj = useMemo(() => {
    if (!alloc.valid) return { valid: false };
    return calculateCompoundFV(alloc.totalAmount, alloc.weightedReturnPct, years, compounding);
  }, [alloc, years, compounding]);

  const sipProj = useMemo(() => {
    if (!alloc.valid) return { valid: false };
    return calculateSipFV(monthlySip, alloc.weightedReturnPct, years);
  }, [alloc, monthlySip, years]);

  const scenarioComparison = useMemo(() => {
    if (!alloc.valid) return [];
    return portfolioData.scenarios.map((sc) => {
      const rateMap = {
        Equity: sc.equityReturn,
        "Mutual Funds": sc.equityReturn,
        Debt: sc.debtReturn,
        "Fixed Deposits": sc.debtReturn,
        Gold: sc.goldReturn,
        Cash: sc.cashReturn
      };
      const blended = holdings.reduce(
        (sum, h) => sum + (Number(h.amount) / alloc.totalAmount) * (rateMap[h.category] ?? sc.debtReturn),
        0
      );
      const fv = calculateCompoundFV(alloc.totalAmount, blended, years, compounding);
      return {
        ...sc,
        blendedPct: Math.round(blended * 100) / 100,
        projectedFV: fv.valid ? fv.futureValue : 0
      };
    });
  }, [alloc, holdings, years, compounding]);

  const updateHolding = (idx, field, val) => {
    setErr("");
    setHoldings((prev) => prev.map((h, i) => (i === idx ? { ...h, [field]: val } : h)));
  };

  const addHolding = () => {
    setHoldings((prev) => [
      ...prev,
      { id: `h-${Date.now()}`, name: "New Allocation", category: "Mutual Funds", amount: 100000, expectedReturnPct: 11.0, risk: "Moderate" }
    ]);
  };

  const removeHolding = (idx) => {
    if (holdings.length <= 1) return;
    setHoldings((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (hintsUsed, onSubmitAttempt) => {
    setErr("");
    if (!alloc.valid) {
      setErr(alloc.error);
      return;
    }
    if (studentReturnGuess.trim() === "") {
      setErr("Enter your calculated Weighted Expected Return % before submitting.");
      return;
    }
    if (difficulty === "hard" && !studentConcChoice) {
      setErr("Hard tier requires selecting the diversification / concentration check.");
      return;
    }

    let correct = 0;
    const total = difficulty === "hard" ? 2 : 1;
    if (Math.abs(Number(studentReturnGuess) - alloc.weightedReturnPct) <= 0.3) correct++;
    if (difficulty === "hard") {
      const expectedConc = alloc.concentrationWarning.startsWith("High concentration") ? "concentrated" : "diversified";
      if (studentConcChoice === expectedConc) correct++;
    }

    const scored = computeLabScore({ baseScore: 100, correctCount: correct, totalCount: total, hintsUsed });
    onSubmitAttempt(
      scored,
      `Portfolio Weighted Return = ${alloc.weightedReturnPct}% (hypothetical), ${years}-Yr Lump-Sum FV = ${
        lumpProj.valid ? formatINR(lumpProj.futureValue) : "--"
      }. ${alloc.concentrationWarning}`
    );
  };

  const handleReset = () => {
    setHoldings(portfolioData.defaultHoldings.map((h) => ({ ...h })));
    setYears(10);
    setCompounding(1);
    setMonthlySip(10000);
    setStudentReturnGuess("");
    setStudentConcChoice("");
    setErr("");
  };

  return (
    <LabShell
      lab={lab}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      onResetWorkspace={handleReset}
      disclaimer={portfolioData.disclaimer}
      instructions={[
        "Add or adjust holdings across Equity, Debt, Mutual Funds, FDs, Gold, and Cash.",
        "Review the live Pie Chart allocation %, diversification warning, and Compound/SIP Future Value projections.",
        "Compare Conservative, Moderate, and Aggressive return assumptions before submitting your check."
      ]}
    >
      {({ hintsUsed, onSubmitAttempt }) => (
        <div className="space-y-5">
          {/* Holdings Table */}
          <div className="corp-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#10122F] dark:text-white">Simulated Portfolio Holdings</h3>
              <button
                type="button"
                onClick={addHolding}
                className="inline-flex items-center gap-1 rounded-full border border-[#080B35]/12 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#080B35]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Asset
              </button>
            </div>

            <div className="table-scroll mt-3">
              <table className="min-w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#080B35]/12 text-[11px] font-bold uppercase text-[#626879] dark:border-white/15">
                    <th className="py-2 pr-2">Asset Name</th>
                    <th className="py-2 px-2">Category</th>
                    <th className="py-2 px-2">Amount (₹)</th>
                    <th className="py-2 px-2">Assumed Return %</th>
                    <th className="py-2 px-2">Risk</th>
                    <th className="py-2 pl-2 text-right">Weight %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E8ED] dark:divide-[#080B35]">
                  {holdings.map((h, idx) => {
                    const weight = alloc.valid ? alloc.holdings[idx]?.weightPct ?? 0 : 0;
                    return (
                      <tr key={h.id}>
                        <td className="py-2 pr-2 min-w-[160px]">
                          <input
                            type="text"
                            aria-label={`Asset ${idx + 1} name`}
                            value={h.name}
                            onChange={(e) => updateHolding(idx, "name", e.target.value)}
                            className="w-full rounded-lg border border-[#080B35]/12 bg-white px-2 py-1 text-xs dark:border-white/15 dark:bg-[#080B35]"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <select
                            aria-label={`Asset ${idx + 1} category`}
                            value={h.category}
                            onChange={(e) => updateHolding(idx, "category", e.target.value)}
                            className="rounded-lg border border-[#080B35]/12 bg-white px-2 py-1 text-xs dark:border-white/15 dark:bg-[#080B35]"
                          >
                            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                          </select>
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            aria-label={`Asset ${idx + 1} amount`}
                            value={h.amount}
                            onChange={(e) => updateHolding(idx, "amount", e.target.value)}
                            className="w-28 rounded-lg border border-[#080B35]/12 bg-white px-2 py-1 text-xs tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            step="0.5"
                            aria-label={`Asset ${idx + 1} expected return`}
                            value={h.expectedReturnPct}
                            onChange={(e) => updateHolding(idx, "expectedReturnPct", e.target.value)}
                            className="w-20 rounded-lg border border-[#080B35]/12 bg-white px-2 py-1 text-xs tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <select
                            aria-label={`Asset ${idx + 1} risk`}
                            value={h.risk}
                            onChange={(e) => updateHolding(idx, "risk", e.target.value)}
                            className="rounded-lg border border-[#080B35]/12 bg-white px-2 py-1 text-xs dark:border-white/15 dark:bg-[#080B35]"
                          >
                            <option value="Low">Low</option>
                            <option value="Moderate">Moderate</option>
                            <option value="High">High</option>
                          </select>
                        </td>
                        <td className="py-2 pl-2 text-right tabular-nums font-bold">
                          <div className="inline-flex items-center gap-2">
                            <span>{weight}%</span>
                            {holdings.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeHolding(idx)}
                                aria-label="Remove asset"
                                className="rounded p-1 text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <ValidationMessage type="error" message={err || (!alloc.valid ? alloc.error : "")} />

          {alloc.valid && (
            <>
              {/* Pie Chart & Projections */}
              <div className="grid gap-4 corp-card p-5 md:grid-cols-2">
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={alloc.categoryWeights}
                        dataKey="weightPct"
                        nameKey="category"
                        cx="50%"
                        cy="50%"
                        outerRadius={82}
                        label={({ category, weightPct }) => `${category} ${weightPct}%`}
                      >
                        {alloc.categoryWeights.map((entry, idx) => (
                          <Cell key={entry.category} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => `${v}%`} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-[#F7F8FC] p-3 dark:bg-[#080B35]">
                      <span className="text-[#626879]">Total Invested</span>
                      <strong className="block text-base tabular-nums">{formatINR(alloc.totalAmount)}</strong>
                    </div>
                    <div className="rounded-xl bg-[#F7F8FC] p-3 dark:bg-[#171D58]/30">
                      <span className="text-[#7957F5] dark:text-[#15D4D9]">Weighted Return (Est.)</span>
                      <strong className="block text-base tabular-nums">{alloc.weightedReturnPct}% p.a.</strong>
                    </div>
                  </div>

                  <p className="rounded-xl bg-[#F7F8FC] p-2.5 text-xs text-[#10122F] dark:bg-[#080B35] dark:text-[#D4D7E5]">
                    <strong>Diversification Check:</strong> {alloc.concentrationWarning}
                  </p>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div>
                      <label htmlFor="wp-yrs" className="mb-0.5 block font-bold">Horizon (Yrs)</label>
                      <input id="wp-yrs" type="number" min={1} max={50} value={years} onChange={(e) => setYears(Number(e.target.value) || 1)} className="min-h-[42px] w-full rounded-lg border border-[#080B35]/12 bg-white px-2.5 py-1.5 dark:border-white/15 dark:bg-[#080B35]" />
                    </div>
                    <div>
                      <label htmlFor="wp-comp" className="mb-0.5 block font-bold">Compounding/Yr</label>
                      <select id="wp-comp" value={compounding} onChange={(e) => setCompounding(Number(e.target.value))} className="min-h-[42px] w-full rounded-lg border border-[#080B35]/12 bg-white px-2.5 py-1.5 dark:border-white/15 dark:bg-[#080B35]">
                        <option value={1}>Annual (1x)</option>
                        <option value={4}>Quarterly (4x)</option>
                        <option value={12}>Monthly (12x)</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="wp-sip" className="mb-0.5 block font-bold">Monthly SIP (₹)</label>
                      <input id="wp-sip" type="number" value={monthlySip} onChange={(e) => setMonthlySip(Number(e.target.value) || 0)} className="min-h-[42px] w-full rounded-lg border border-[#080B35]/12 bg-white px-2.5 py-1.5 dark:border-white/15 dark:bg-[#080B35]" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded-2xl border border-[#080B35]/12 p-3 dark:border-white/15">
                      <span className="text-[#626879]">Lump-Sum FV ({years}Y)</span>
                      <strong className="block text-sm tabular-nums text-[#7957F5] dark:text-[#15D4D9]">
                        {lumpProj.valid ? formatINR(lumpProj.futureValue) : "--"}
                      </strong>
                    </div>
                    <div className="rounded-2xl border border-[#080B35]/12 p-3 dark:border-white/15">
                      <span className="text-[#626879]">SIP FV ({years}Y)</span>
                      <strong className="block text-sm tabular-nums text-[#7957F5] dark:text-[#15D4D9]">
                        {sipProj.valid ? formatINR(sipProj.futureValue) : "--"}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Scenario Analysis */}
              <div className="corp-card p-5">
                <h3 className="text-sm font-bold text-[#10122F] dark:text-white">
                  Scenario Comparison (Hypothetical Assumptions)
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {scenarioComparison.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setSelectedScenario(sc.id)}
                      className={`rounded-xl border p-3 text-left text-xs transition ${
                        selectedScenario === sc.id
                          ? "border-blue-600 bg-[#F7F8FC] dark:bg-[#171D58]/30"
                          : "border-[#080B35]/12 bg-[#F7F8FC] dark:border-white/15 dark:bg-[#171D58]/60"
                      }`}
                    >
                      <strong className="text-sm text-[#10122F] dark:text-white">{sc.label}</strong>
                      <p className="mt-0.5 text-[11px] text-[#626879]">{sc.description}</p>
                      <p className="mt-2 font-bold tabular-nums text-[#7957F5] dark:text-[#15D4D9]">
                        Est. Return: {sc.blendedPct}% &rarr; {formatINR(sc.projectedFV)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Verification Submission */}
              <div className="corp-card p-5">
                <h3 className="text-sm font-bold text-[#10122F] dark:text-white">
                  Verify Portfolio Math ({difficulty.toUpperCase()})
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="wp-ans-ret" className="mb-1 block text-xs font-bold">Weighted Expected Return (%)</label>
                    <input
                      id="wp-ans-ret"
                      type="number"
                      step="0.01"
                      value={studentReturnGuess}
                      onChange={(e) => setStudentReturnGuess(e.target.value)}
                      placeholder="e.g. 9.63"
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                    />
                  </div>
                  {difficulty === "hard" && (
                    <div>
                      <label htmlFor="wp-ans-conc" className="mb-1 block text-xs font-bold">Concentration Assessment</label>
                      <select
                        id="wp-ans-conc"
                        value={studentConcChoice}
                        onChange={(e) => setStudentConcChoice(e.target.value)}
                        className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#080B35]"
                      >
                        <option value="">-- Select Assessment --</option>
                        <option value="diversified">Diversified (&lt;= 65% in any single category)</option>
                        <option value="concentrated">Concentrated (&gt; 65% in one category)</option>
                      </select>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleSubmit(hintsUsed, onSubmitAttempt)}
                  className="mt-4 rounded-full bg-[#1A7DF0] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#7957F5]"
                >
                  Submit Portfolio Analysis
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </LabShell>
  );
}
