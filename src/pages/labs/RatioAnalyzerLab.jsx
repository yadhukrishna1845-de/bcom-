import React, { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import LabShell from "../../components/labs/LabShell";
import ValidationMessage from "../../components/labs/ValidationMessage";
import accountingData from "../../data/accountingScenarios.json";
import { computeFinancialRatios } from "../../utils/ratioFormulas";
import { computeLabScore } from "../../utils/labScoring";

const SAMPLES = accountingData.ratioSampleCompanies;

export default function RatioAnalyzerLab({ lab }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [companyId, setCompanyId] = useState(SAMPLES[0].id);
  const [compareId, setCompareId] = useState(SAMPLES[1].id);
  const [stmt, setStmt] = useState(() => ({ ...SAMPLES[0].statement }));
  const [studentAnswers, setStudentAnswers] = useState({ currentRatio: "", roe: "", debtToEquity: "", interpretation: "" });
  const [err, setErr] = useState("");

  const compResult = useMemo(() => computeFinancialRatios(stmt), [stmt]);
  const peerCompany = SAMPLES.find((s) => s.id === compareId) || SAMPLES[1];
  const peerResult = useMemo(() => computeFinancialRatios(peerCompany.statement), [peerCompany]);

  const visibleLimit = difficulty === "easy" ? 4 : difficulty === "medium" ? 8 : 10;
  const visibleRatios = compResult.valid ? compResult.ratios.slice(0, visibleLimit) : [];

  const loadSample = (id) => {
    setCompanyId(id);
    const found = SAMPLES.find((s) => s.id === id);
    if (found) setStmt({ ...found.statement });
    setErr("");
  };

  const handleField = (k, v) => {
    setErr("");
    setStmt((prev) => ({ ...prev, [k]: v }));
  };

  const chartData = useMemo(() => {
    if (!compResult.valid || !peerResult.valid) return [];
    const peerMap = Object.fromEntries(peerResult.ratios.map((r) => [r.id, r.value]));
    return visibleRatios
      .filter((r) => r.value !== null && ["Liquidity", "Solvency", "Efficiency"].includes(r.category))
      .map((r) => ({
        name: r.name.replace(" Ratio", ""),
        Primary: r.value,
        Peer: peerMap[r.id] ?? 0
      }));
  }, [compResult, peerResult, visibleRatios]);

  const profitChartData = useMemo(() => {
    if (!compResult.valid || !peerResult.valid) return [];
    const peerMap = Object.fromEntries(peerResult.ratios.map((r) => [r.id, r.value]));
    return visibleRatios
      .filter((r) => r.value !== null && r.category === "Profitability")
      .map((r) => ({
        name: r.name.replace(" Margin", ""),
        Primary: r.value,
        Peer: peerMap[r.id] ?? 0
      }));
  }, [compResult, peerResult, visibleRatios]);

  const handleSubmit = (hintsUsed, onSubmitAttempt) => {
    setErr("");
    if (!compResult.valid) {
      setErr(compResult.error);
      return;
    }
    if (studentAnswers.currentRatio.trim() === "" || studentAnswers.roe.trim() === "" || !studentAnswers.interpretation) {
      setErr("Enter your calculated Current Ratio, ROE %, and select an overall interpretation before submitting.");
      return;
    }
    const byId = Object.fromEntries(compResult.ratios.map((r) => [r.id, r]));
    let correct = 0;
    let total = difficulty === "hard" ? 3 : 2;

    if (byId.currentRatio.value !== null && Math.abs(Number(studentAnswers.currentRatio) - byId.currentRatio.value) <= 0.1) correct++;
    if (byId.roe.value !== null && Math.abs(Number(studentAnswers.roe) - byId.roe.value) <= 0.5) correct++;
    if (difficulty === "hard") {
      if (byId.debtToEquity.value !== null && Math.abs(Number(studentAnswers.debtToEquity) - byId.debtToEquity.value) <= 0.1) correct++;
    }

    // Bonus check for interpretation quality
    const crVal = byId.currentRatio.value ?? 0;
    const deVal = byId.debtToEquity.value ?? 0;
    const expectedInterp = crVal >= 1.3 && deVal <= 0.8 ? "Strong liquidity & low leverage" : "Monitor leverage or working capital";
    const interpBonus = studentAnswers.interpretation === expectedInterp ? 1 : 0;
    const scored = computeLabScore({ baseScore: 100, correctCount: correct + interpBonus, totalCount: total + 1, hintsUsed });

    onSubmitAttempt(
      scored,
      `Ratios computed cleanly. Remember: benchmarks depend heavily on sector (e.g., IT firms carry 0 inventory while Manufacturing carries higher assets and debt).`
    );
  };

  const handleReset = () => {
    loadSample(SAMPLES[0].id);
    setStudentAnswers({ currentRatio: "", roe: "", debtToEquity: "", interpretation: "" });
  };

  return (
    <LabShell
      lab={lab}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      onResetWorkspace={handleReset}
      disclaimer="Sample Data Only — Ratios are calculated dynamically from the supplied or edited figures. Benchmarks vary by industry."
      instructions={[
        "Load a sample company (IT, FMCG, or Manufacturing) or type custom Balance Sheet & Income Statement values.",
        `Inspect ${visibleLimit} ratios and compare side-by-side against a peer company.`,
        "Calculate Current Ratio, ROE %, and select your interpretation before submitting."
      ]}
    >
      {({ hintsUsed, onSubmitAttempt }) => (
        <div className="space-y-5">
          {/* Sample Loaders */}
          <div className="corp-card p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ra-comp-a" className="mb-1 block text-xs font-bold">Primary Company (Sample or Custom)</label>
                <select
                  id="ra-comp-a"
                  value={companyId}
                  onChange={(e) => loadSample(e.target.value)}
                  className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#080B35]"
                >
                  {SAMPLES.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ra-comp-b" className="mb-1 block text-xs font-bold">Compare With Peer Company</label>
                <select
                  id="ra-comp-b"
                  value={compareId}
                  onChange={(e) => setCompareId(e.target.value)}
                  className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#080B35]"
                >
                  {SAMPLES.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {[
                ["currentAssets", "Current Assets"],
                ["inventory", "Inventory"],
                ["currentLiabilities", "Current Liabilities"],
                ["totalAssets", "Total Assets"],
                ["equity", "Shareholders' Equity"],
                ["longTermDebt", "Long-Term Debt"],
                ["revenue", "Revenue"],
                ["cogs", "COGS"],
                ["grossProfit", "Gross Profit"],
                ["ebit", "EBIT (Op. Profit)"],
                ["netProfit", "Net Profit"],
                ["interestExpense", "Interest Expense"]
              ].map(([key, label]) => (
                <div key={key}>
                  <label htmlFor={`stmt-${key}`} className="mb-0.5 block text-[11px] font-semibold text-[#626879]">
                    {label} (₹ Cr)
                  </label>
                  <input
                    id={`stmt-${key}`}
                    type="number"
                    value={stmt[key]}
                    onChange={(e) => handleField(key, e.target.value)}
                    className="w-full rounded-lg border border-[#080B35]/12 bg-[#F7F8FC] px-2.5 py-1.5 text-xs tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                  />
                </div>
              ))}
            </div>
          </div>

          <ValidationMessage type="error" message={err || (!compResult.valid ? compResult.error : "")} />

          {/* Student Check Form */}
          <div className="corp-card p-5">
            <h3 className="text-base font-bold text-[#10122F] dark:text-white">
              Interpret &amp; Verify Key Ratios ({difficulty.toUpperCase()})
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="ra-ans-cr" className="mb-1 block text-xs font-bold">Current Ratio (CA / CL)</label>
                <input
                  id="ra-ans-cr"
                  type="number"
                  step="0.01"
                  value={studentAnswers.currentRatio}
                  onChange={(e) => setStudentAnswers((p) => ({ ...p, currentRatio: e.target.value }))}
                  placeholder="e.g. 2.50"
                  className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                />
              </div>
              <div>
                <label htmlFor="ra-ans-roe" className="mb-1 block text-xs font-bold">ROE % ((Net Profit / Equity) × 100)</label>
                <input
                  id="ra-ans-roe"
                  type="number"
                  step="0.1"
                  value={studentAnswers.roe}
                  onChange={(e) => setStudentAnswers((p) => ({ ...p, roe: e.target.value }))}
                  placeholder="e.g. 32.6"
                  className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                />
              </div>
              {difficulty === "hard" && (
                <div>
                  <label htmlFor="ra-ans-de" className="mb-1 block text-xs font-bold">Debt-to-Equity (Debt / Equity)</label>
                  <input
                    id="ra-ans-de"
                    type="number"
                    step="0.01"
                    value={studentAnswers.debtToEquity}
                    onChange={(e) => setStudentAnswers((p) => ({ ...p, debtToEquity: e.target.value }))}
                    placeholder="e.g. 0.06"
                    className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                  />
                </div>
              )}
              <div>
                <label htmlFor="ra-ans-interp" className="mb-1 block text-xs font-bold">Your Interpretation</label>
                <select
                  id="ra-ans-interp"
                  value={studentAnswers.interpretation}
                  onChange={(e) => setStudentAnswers((p) => ({ ...p, interpretation: e.target.value }))}
                  className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#080B35]"
                >
                  <option value="">-- Select Assessment --</option>
                  <option value="Strong liquidity & low leverage">Strong liquidity &amp; low leverage</option>
                  <option value="Monitor leverage or working capital">Monitor leverage or working capital</option>
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleSubmit(hintsUsed, onSubmitAttempt)}
              className="mt-4 rounded-full bg-[#1A7DF0] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#7957F5]"
            >
              Submit Ratio Analysis
            </button>
          </div>

          {/* Calculated Dashboard & Comparison */}
          {compResult.valid && (
            <div className="space-y-4">
              <div className="corp-card p-5">
                <h3 className="text-base font-bold text-[#10122F] dark:text-white">
                  Ratio Comparison Table ({visibleRatios.length} Metrics)
                </h3>
                <div className="table-scroll mt-3">
                  <table className="min-w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#080B35]/12 text-[11px] font-bold uppercase text-[#626879] dark:border-white/15">
                        <th className="py-2">Ratio &amp; Formula</th>
                        <th className="py-2">Category</th>
                        <th className="py-2 text-right">Primary</th>
                        <th className="py-2 text-right">Peer ({peerCompany.sector})</th>
                        <th className="py-2 pl-3">Meaning &amp; Context</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8E8ED] dark:divide-[#080B35]">
                      {visibleRatios.map((r) => {
                        const peerVal = peerResult.ratios.find((pr) => pr.id === r.id);
                        return (
                          <tr key={r.id}>
                            <td className="py-2.5 pr-2">
                              <strong className="text-[#10122F] dark:text-white">{r.name}</strong>
                              <div className="font-mono text-[10px] text-[#626879]">{r.formula}</div>
                            </td>
                            <td className="py-2.5 text-[#626879]">{r.category}</td>
                            <td className="py-2.5 text-right tabular-nums font-bold text-[#10122F] dark:text-white">
                              {r.value !== null ? `${r.value}${r.unit}` : "N/A"}
                              {r.error && <div className="text-[10px] font-normal text-amber-600">{r.error}</div>}
                            </td>
                            <td className="py-2.5 text-right tabular-nums text-[#626879] dark:text-[#D4D7E5]">
                              {peerVal && peerVal.value !== null ? `${peerVal.value}${peerVal.unit}` : "N/A"}
                            </td>
                            <td className="py-2.5 pl-3 text-[11px] text-[#626879] dark:text-[#626879]">
                              {r.meaning} <span className="italic">({r.benchmark})</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="corp-card p-4">
                  <h4 className="text-xs font-bold uppercase text-[#626879]">Liquidity, Solvency &amp; Efficiency (Multiples)</h4>
                  <div className="mt-2 h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar dataKey="Primary" fill="#080B35" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Peer" fill="#080B35" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="corp-card p-4">
                  <h4 className="text-xs font-bold uppercase text-[#626879]">Profitability Margins &amp; Returns (%)</h4>
                  <div className="mt-2 h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={profitChartData}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 11 }} unit="%" />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar dataKey="Primary" fill="#080B35" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Peer" fill="#080B35" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </LabShell>
  );
}
