import React, { useMemo, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CheckCircle2, Download } from "lucide-react";
import LabShell from "../../components/labs/LabShell";
import ValidationMessage from "../../components/labs/ValidationMessage";
import modelSamples from "../../data/financialModelSamples.json";
import { runThreeStatementModel } from "../../utils/financialModelEngine";
import { validateBalanceSheet } from "../../utils/balanceSheetValidation";
import { buildCsvString, downloadCsvFile } from "../../utils/csvExport";
import { computeLabScore } from "../../utils/labScoring";

export default function ThreeStatementModelLab({ lab }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [scenarioKey, setScenarioKey] = useState("base");
  const [assumptions, setAssumptions] = useState(() => ({ ...modelSamples.scenarios.base }));
  const [statementTab, setStatementTab] = useState("income");
  const [studentY1NetIncome, setStudentY1NetIncome] = useState("");
  const [err, setErr] = useState("");

  const yearsCount = difficulty === "easy" ? 1 : difficulty === "medium" ? 3 : 5;

  const model = useMemo(
    () =>
      runThreeStatementModel({
        yearsCount,
        baseYearRevenue: modelSamples.baseYearRevenue,
        openingBalanceSheet: modelSamples.openingBalanceSheet,
        assumptions
      }),
    [yearsCount, assumptions]
  );

  const bsChecks = useMemo(() => {
    if (!model.valid) return [];
    return model.periods.map((p) => ({ year: p.year, ...validateBalanceSheet(p.balanceSheet) }));
  }, [model]);

  const allBalanced = bsChecks.length > 0 && bsChecks.every((c) => c.balanced);

  const handleLoadScenario = (key) => {
    setScenarioKey(key);
    setAssumptions({ ...modelSamples.scenarios[key] });
  };

  const handleExportCsv = () => {
    if (!model.valid) return;
    const headers = ["Statement / Line Item (INR Lakhs)", ...model.periods.map((p) => p.year)];
    const rows = [
      ["Revenue", ...model.periods.map((p) => p.incomeStatement.revenue)],
      ["EBITDA", ...model.periods.map((p) => p.incomeStatement.ebitda)],
      ["Net Income", ...model.periods.map((p) => p.incomeStatement.netIncome)],
      ["Operating Cash Flow", ...model.periods.map((p) => p.cashFlow.cfo)],
      ["Closing Cash", ...model.periods.map((p) => p.balanceSheet.cash)],
      ["Total Assets", ...model.periods.map((p) => p.balanceSheet.totalAssets)],
      ["Total Liabilities", ...model.periods.map((p) => p.balanceSheet.totalLiabilities)],
      ["Total Equity", ...model.periods.map((p) => p.balanceSheet.totalEquity)],
      ["Balance Check (Assets - L&E)", ...model.periods.map((p) => p.balanceSheet.balanceDiff)]
    ];
    downloadCsvFile(`ThreeStatement_${scenarioKey}.csv`, buildCsvString(headers, rows));
  };

  const chartData = useMemo(() => {
    if (!model.valid) return [];
    return model.periods.map((p) => ({
      year: p.year,
      revenue: p.incomeStatement.revenue,
      ebitda: p.incomeStatement.ebitda,
      netIncome: p.incomeStatement.netIncome,
      cash: p.balanceSheet.cash
    }));
  }, [model]);

  const handleSubmit = (hintsUsed, onSubmitAttempt) => {
    setErr("");
    if (!model.valid) {
      setErr(model.error);
      return;
    }
    const y1Ni = model.periods[0].incomeStatement.netIncome;
    const g = Number(studentY1NetIncome);
    if (!studentY1NetIncome || !Number.isFinite(g)) {
      setErr("Enter Year 1 projected Net Income (₹ Lakhs) to verify model output before submitting.");
      return;
    }
    const ok = Math.abs(g - y1Ni) <= 5;
    const scored = computeLabScore({
      earnedPoints: (ok ? 0.6 : 0.2) + (allBalanced ? 0.4 : 0),
      maxPoints: 1,
      hintsUsed
    });
    onSubmitAttempt(
      scored,
      ok
        ? `3-Statement Model reconciled with ₹0.00 Balance Sheet gap! Year 1 Net Income: ₹${y1Ni} Lakhs.`
        : `Submitted ₹${g} Lakhs vs computed Year 1 Net Income ₹${y1Ni} Lakhs.`
    );
  };

  const handleReset = () => {
    handleLoadScenario("base");
    setStudentY1NetIncome("");
    setErr("");
  };

  return (
    <LabShell
      lab={lab}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      onResetWorkspace={handleReset}
      disclaimer={modelSamples.metadata.note}
      instructions={[
        "Adjust operating, working-capital (AR/Inventory/AP days), Capex, and Debt assumptions or switch Scenarios.",
        "Switch between Income Statement, Balance Sheet, and Cash Flow Statement tabs to trace accounting links.",
        "Verify Assets - (Liabilities + Equity) = 0.00 with zero plug adjustments, confirm Year 1 Net Income, and export CSV."
      ]}
    >
      {({ hintsUsed, onSubmitAttempt }) => (
        <div className="space-y-4 text-xs">
          {/* Scenario & Assumptions Bar */}
          <div className="corp-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {["base", "optimistic", "pessimistic"].map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleLoadScenario(key)}
                    className={`rounded-xl px-3.5 py-2 font-bold capitalize ${
                      scenarioKey === key ? "bg-[#1A7DF0] text-white" : "border dark:border-white/15"
                    }`}
                  >
                    {modelSamples.scenarios[key].label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1 rounded-full bg-[#1A7DF0] px-3.5 py-2 font-semibold text-white dark:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" /> Export Model CSV
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                ["revenueGrowthPct", "Rev Growth %"],
                ["cogsPctOfRevenue", "COGS % Rev"],
                ["opexPctOfRevenue", "Opex % Rev"],
                ["capexPctOfRevenue", "Capex % Rev"],
                ["arDays", "AR Days"],
                ["invDays", "Inv Days"]
              ].map(([k, lbl]) => (
                <div key={k}>
                  <label htmlFor={`mod-${k}`} className="mb-1 block font-bold">{lbl}</label>
                  <input
                    id={`mod-${k}`}
                    type="number"
                    step="0.5"
                    value={assumptions[k]}
                    onChange={(e) => setAssumptions((p) => ({ ...p, [k]: Number(e.target.value) }))}
                    className="w-full rounded-xl border px-2.5 py-1.5 tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                  />
                </div>
              ))}
            </div>
          </div>

          <ValidationMessage type="error" message={err || (!model.valid ? model.error : "")} />

          {/* Balance Sheet Integrity Status */}
          {model.valid && (
            <div className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 font-bold ${
              allBalanced
                ? "border-emerald-300 bg-[#F7F8FC] text-[#7957F5] dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
                : "border-rose-300 bg-rose-50 text-rose-800"
            }`}>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                Balance Sheet Check ({yearsCount}-Year Projection): {allBalanced ? "BALANCED (Assets = L + E, Gap ₹0.00)" : "UNBALANCED"}
              </span>
              <span className="tabular-nums text-[11px]">Base Year Rev: ₹{modelSamples.baseYearRevenue} Lakhs</span>
            </div>
          )}

          {/* Statement Viewer */}
          {model.valid && (
            <div className="corp-card p-5 space-y-4">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "income", label: "Income Statement" },
                  { id: "balance", label: "Balance Sheet" },
                  { id: "cashflow", label: "Cash Flow Statement" }
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setStatementTab(t.id)}
                    className={`rounded-xl px-3.5 py-2 font-bold ${
                      statementTab === t.id ? "bg-[#1A7DF0] text-white dark:bg-[#1A7DF0]" : "border dark:border-white/15"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="table-scroll">
                <table className="min-w-full text-left text-xs">
                  <thead>
                    <tr className="border-b dark:border-white/15 text-[#626879]">
                      <th className="py-2 pr-3">Line Item (₹ Lakhs)</th>
                      {model.periods.map((p) => <th key={p.year} className="py-2 px-2 text-right">{p.year}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y dark:divide-[#080B35] tabular-nums">
                    {statementTab === "income" &&
                      [
                        ["Revenue", "revenue"],
                        ["Cost of Goods Sold", "cogs"],
                        ["Gross Profit", "grossProfit"],
                        ["Operating Expenses", "opex"],
                        ["EBITDA", "ebitda"],
                        ["Depreciation", "depreciation"],
                        ["EBIT", "ebit"],
                        ["Interest Expense", "interest"],
                        ["Profit Before Tax", "pbt"],
                        ["Tax Expense", "tax"],
                        ["Net Income", "netIncome"]
                      ].map(([lbl, key]) => (
                        <tr key={key} className={["grossProfit", "ebitda", "netIncome"].includes(key) ? "bg-[#F7F8FC]/70 font-bold dark:bg-[#171D58]/60" : ""}>
                          <td className="py-1.5 pr-3">{lbl}</td>
                          {model.periods.map((p) => <td key={p.year} className="py-1.5 px-2 text-right">{p.incomeStatement[key].toFixed(2)}</td>)}
                        </tr>
                      ))}

                    {statementTab === "balance" &&
                      [
                        ["Cash & Equivalents", "cash"],
                        ["Accounts Receivable", "accountsReceivable"],
                        ["Inventory", "inventory"],
                        ["Net PPE (Fixed Assets)", "ppeNet"],
                        ["Total Assets", "totalAssets"],
                        ["Accounts Payable", "accountsPayable"],
                        ["Short + Long-Term Debt", "longTermDebt"],
                        ["Total Liabilities", "totalLiabilities"],
                        ["Share Capital + Retained Earnings", "totalEquity"],
                        ["Balance Difference (A - L - E)", "balanceDiff"]
                      ].map(([lbl, key]) => (
                        <tr key={key} className={["totalAssets", "totalLiabilities", "totalEquity", "balanceDiff"].includes(key) ? "bg-[#F7F8FC]/70 font-bold dark:bg-[#171D58]/60" : ""}>
                          <td className="py-1.5 pr-3">{lbl}</td>
                          {model.periods.map((p) => (
                            <td key={p.year} className="py-1.5 px-2 text-right">
                              {key === "longTermDebt"
                                ? (p.balanceSheet.shortTermDebt + p.balanceSheet.longTermDebt).toFixed(2)
                                : p.balanceSheet[key].toFixed(2)}
                            </td>
                          ))}
                        </tr>
                      ))}

                    {statementTab === "cashflow" &&
                      [
                        ["Net Income", "netIncome"],
                        ["Add: Depreciation", "depreciation"],
                        ["Change in Receivables", "changeInAr"],
                        ["Change in Inventory", "changeInInv"],
                        ["Change in Payables", "changeInAp"],
                        ["Operating Cash Flow (CFO)", "cfo"],
                        ["Capital Expenditure (CFI)", "capex"],
                        ["Financing Cash Flow (CFF)", "cff"],
                        ["Net Change in Cash", "netChangeInCash"],
                        ["Closing Cash Balance", "closingCash"]
                      ].map(([lbl, key]) => (
                        <tr key={key} className={["cfo", "closingCash"].includes(key) ? "bg-[#F7F8FC]/70 font-bold dark:bg-[#171D58]/60" : ""}>
                          <td className="py-1.5 pr-3">{lbl}</td>
                          {model.periods.map((p) => <td key={p.year} className="py-1.5 px-2 text-right">{p.cashFlow[key].toFixed(2)}</td>)}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>

              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#080B35" strokeWidth={2} />
                    <Line type="monotone" dataKey="ebitda" name="EBITDA" stroke="#7957F5" strokeWidth={2} />
                    <Line type="monotone" dataKey="cash" name="Closing Cash" stroke="#080B35" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Verification Box */}
          <div className="corp-card p-5">
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[220px]">
                <label htmlFor="mod-ans-ni" className="mb-1 block font-bold">
                  Confirm Year 1 Projected Net Income (₹ Lakhs)
                </label>
                <input
                  id="mod-ans-ni"
                  type="number"
                  step="0.01"
                  value={studentY1NetIncome}
                  onChange={(e) => setStudentY1NetIncome(e.target.value)}
                  placeholder="See Income Statement Year 1 Net Income"
                  className="w-full rounded-xl border px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                />
              </div>
              <button
                type="button"
                onClick={() => handleSubmit(hintsUsed, onSubmitAttempt)}
                className="rounded-full bg-[#1A7DF0] px-5 py-2.5 font-bold text-white hover:bg-[#7957F5]"
              >
                Submit 3-Statement Model Check
              </button>
            </div>
          </div>
        </div>
      )}
    </LabShell>
  );
}
