import React, { useMemo, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import LabShell from "../../components/labs/LabShell";
import ValidationMessage from "../../components/labs/ValidationMessage";
import invData from "../../data/inventoryScenarios.json";
import { calculateEOQ, calculateReorderPoint, simulateMonthlyInventory } from "../../utils/inventoryFormulas";
import { calculateCashConversionCycle } from "../../utils/cashCycleFormulas";
import { computeLabScore } from "../../utils/labScoring";
import { formatINR } from "../../utils/salaryFormatter";

export default function InventoryCashCycleLab({ lab }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [activeTab, setActiveTab] = useState("eoq");

  // Module A: EOQ
  const [eoqIn, setEoqIn] = useState({ ...invData.eoqPresets[0] });
  const [studentEoqGuess, setStudentEoqGuess] = useState("");

  // Module B: Reorder & Multi-Month Simulation
  const [simId, setSimId] = useState("stable");
  const baseSim = invData.simulationScenarios.find((s) => s.id === simId) || invData.simulationScenarios[0];
  const [simParams, setSimParams] = useState({ ...baseSim });

  // Module C: Cash Conversion Cycle
  const [wcIn, setWcIn] = useState({ ...invData.workingCapitalPresets[0] });
  const [studentCccGuess, setStudentCccGuess] = useState("");
  const [err, setErr] = useState("");

  const eoqRes = useMemo(() => calculateEOQ(eoqIn), [eoqIn]);
  const ropRes = useMemo(
    () =>
      calculateReorderPoint({
        dailyDemand: simParams.dailyDemand,
        leadTimeDays: simParams.leadTimeDays,
        safetyStock: simParams.safetyStock
      }),
    [simParams]
  );
  const simRes = useMemo(
    () =>
      simulateMonthlyInventory({
        months: difficulty === "easy" ? 6 : 12,
        ...simParams
      }),
    [simParams, difficulty]
  );
  const cccRes = useMemo(() => calculateCashConversionCycle(wcIn), [wcIn]);

  const handleLoadSimScenario = (id) => {
    setSimId(id);
    const sc = invData.simulationScenarios.find((s) => s.id === id);
    if (sc) setSimParams({ ...sc });
  };

  const handleSubmit = (hintsUsed, onSubmitAttempt) => {
    setErr("");
    if (!eoqRes.valid) { setErr(eoqRes.error); return; }
    if (!simRes.valid) { setErr(simRes.error); return; }
    if (!cccRes.valid) { setErr(cccRes.error); return; }

    const gEoq = Number(studentEoqGuess);
    if (!studentEoqGuess || !Number.isFinite(gEoq)) {
      setErr("Enter your calculated Economic Order Quantity (EOQ units) before submitting.");
      return;
    }

    const eoqOk = Math.abs(gEoq - eoqRes.eoq) <= 15;
    let maxPts = difficulty === "hard" ? 3 : 2;
    let earned = (eoqOk ? 1 : 0.3) + (simRes.stockouts === 0 ? 1 : 0.5);

    if (difficulty === "hard") {
      const gCcc = Number(studentCccGuess);
      if (!studentCccGuess || !Number.isFinite(gCcc)) {
        setErr("Hard tier requires entering your Cash Conversion Cycle (days).");
        return;
      }
      const cccOk = Math.abs(gCcc - cccRes.ccc) <= 2.5;
      earned += cccOk ? 1 : 0.3;
    }

    const scored = computeLabScore({ earnedPoints: earned, maxPoints: maxPts, hintsUsed });
    onSubmitAttempt(
      scored,
      `Computed EOQ: ${eoqRes.eoq} units | Reorder Point: ${ropRes.reorderPoint} units | Stockouts: ${simRes.stockouts} | CCC: ${cccRes.ccc} days.`
    );
  };

  const handleReset = () => {
    setEoqIn({ ...invData.eoqPresets[0] });
    setStudentEoqGuess("");
    handleLoadSimScenario("stable");
    setWcIn({ ...invData.workingCapitalPresets[0] });
    setStudentCccGuess("");
    setErr("");
  };

  return (
    <LabShell
      lab={lab}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      onResetWorkspace={handleReset}
      disclaimer="Educational Operations & Working Capital Model: Basic EOQ assumes steady demand and constant unit prices."
      instructions={[
        "Calculate Economic Order Quantity: sqrt(2 × Annual Demand × Ordering Cost / Annual Holding Cost).",
        "Simulate multi-month inventory safety stock & reorder policy to prevent stockouts.",
        "Calculate DIO, DSO, DPO, and Cash Conversion Cycle (DIO + DSO − DPO)."
      ]}
    >
      {({ hintsUsed, onSubmitAttempt }) => (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "eoq", label: "Module A: EOQ Calculator" },
              { id: "sim", label: "Module B: Reorder & Multi-Month Sim" },
              { id: "ccc", label: "Module C: Cash Conversion Cycle" }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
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

          {activeTab === "eoq" && (
            <div className="corp-card p-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                {[
                  ["annualDemand", "Annual Demand (Units)"],
                  ["orderingCost", "Ordering Cost / Order (₹)"],
                  ["holdingCostPerUnit", "Holding Cost / Unit / Yr (₹)"],
                  ["workingDaysPerYear", "Working Days / Yr"]
                ].map(([k, lbl]) => (
                  <div key={k}>
                    <label htmlFor={`eoq-${k}`} className="mb-1 block font-bold">{lbl}</label>
                    <input
                      id={`eoq-${k}`}
                      type="number"
                      value={eoqIn[k]}
                      onChange={(e) => setEoqIn((p) => ({ ...p, [k]: e.target.value }))}
                      className="w-full rounded-xl border px-3 py-2 tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                    />
                  </div>
                ))}
              </div>
              {eoqRes.valid ? (
                <div className="table-scroll">
                  <p className="mb-2 text-xs font-bold text-[#7957F5] dark:text-[#15D4D9]">
                    Optimal EOQ: {eoqRes.eoq} units | Orders/Year: {eoqRes.ordersPerYear} | Min Relevant Cost: {formatINR(eoqRes.totalRelevantCost)}
                  </p>
                  <table className="min-w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#080B35]/12 text-[11px] uppercase text-[#626879] dark:border-white/15">
                        <th className="py-1.5">Policy Lot</th>
                        <th className="py-1.5 text-right">Order Qty</th>
                        <th className="py-1.5 text-right">Ordering Cost</th>
                        <th className="py-1.5 text-right">Holding Cost</th>
                        <th className="py-1.5 text-right">Total Cost</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8E8ED] dark:divide-[#080B35] tabular-nums">
                      {eoqRes.comparison.map((row) => (
                        <tr key={row.label} className={row.label === "EOQ Optimal" ? "bg-[#F7F8FC] font-bold dark:bg-emerald-950/30" : ""}>
                          <td className="py-1.5">{row.label}</td>
                          <td className="py-1.5 text-right">{row.qty}</td>
                          <td className="py-1.5 text-right">{formatINR(row.orderingCost)}</td>
                          <td className="py-1.5 text-right">{formatINR(row.holdingCost)}</td>
                          <td className="py-1.5 text-right">{formatINR(row.totalCost)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <ValidationMessage type="error" message={eoqRes.error} />
              )}
            </div>
          )}

          {activeTab === "sim" && (
            <div className="corp-card p-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                <div>
                  <label htmlFor="sim-scen" className="mb-1 block font-bold">Demand / Supply Scenario</label>
                  <select
                    id="sim-scen"
                    value={simId}
                    onChange={(e) => handleLoadSimScenario(e.target.value)}
                    className="w-full rounded-xl border px-2.5 py-2 dark:border-white/15 dark:bg-[#080B35]"
                  >
                    {invData.simulationScenarios.map((s) => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="sim-lt" className="mb-1 block font-bold">Lead Time (Days)</label>
                  <input id="sim-lt" type="number" value={simParams.leadTimeDays} onChange={(e) => setSimParams((p) => ({ ...p, leadTimeDays: Number(e.target.value) }))} className="w-full rounded-xl border px-3 py-2 tabular-nums dark:border-white/15 dark:bg-[#080B35]" />
                </div>
                <div>
                  <label htmlFor="sim-ss" className="mb-1 block font-bold">Safety Stock (Units)</label>
                  <input id="sim-ss" type="number" value={simParams.safetyStock} onChange={(e) => setSimParams((p) => ({ ...p, safetyStock: Number(e.target.value) }))} className="w-full rounded-xl border px-3 py-2 tabular-nums dark:border-white/15 dark:bg-[#080B35]" />
                </div>
                <div>
                  <label htmlFor="sim-oq" className="mb-1 block font-bold">Replenish Qty</label>
                  <input id="sim-oq" type="number" value={simParams.orderQty} onChange={(e) => setSimParams((p) => ({ ...p, orderQty: Number(e.target.value) }))} className="w-full rounded-xl border px-3 py-2 tabular-nums dark:border-white/15 dark:bg-[#080B35]" />
                </div>
              </div>
              {simRes.valid && (
                <>
                  <div className="grid gap-2 sm:grid-cols-3 text-xs">
                    <div className="rounded-xl bg-[#F7F8FC] p-3 dark:bg-[#080B35]">
                      <span className="text-[#626879]">Reorder Point (ROP)</span>
                      <strong className="block text-base tabular-nums">{simRes.reorderPoint} units</strong>
                    </div>
                    <div className="rounded-xl bg-[#F7F8FC] p-3 dark:bg-[#080B35]">
                      <span className="text-[#626879]">Stockout Months</span>
                      <strong className={`block text-base tabular-nums ${simRes.stockouts > 0 ? "text-rose-600" : "text-emerald-600"}`}>{simRes.stockouts}</strong>
                    </div>
                    <div className="rounded-xl bg-[#F7F8FC] p-3 dark:bg-[#080B35]">
                      <span className="text-[#626879]">Orders Triggered</span>
                      <strong className="block text-base tabular-nums">{simRes.totalOrdersPlaced}</strong>
                    </div>
                  </div>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={simRes.timeline}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Legend />
                        <Line type="monotone" dataKey="closingStock" name="Closing Stock" stroke="#7957F5" strokeWidth={2} />
                        <Line type="monotone" dataKey="reorderPoint" name="Reorder Point" stroke="#080B35" strokeDasharray="4 4" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === "ccc" && (
            <div className="corp-card p-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-3 text-xs">
                {[
                  ["closingInventory", "Closing Inventory (₹)"],
                  ["closingReceivables", "Closing Receivables (₹)"],
                  ["closingPayables", "Closing Payables (₹)"],
                  ["annualCogs", "Annual COGS (₹)"],
                  ["annualCreditSales", "Annual Credit Sales (₹)"],
                  ["annualCreditPurchases", "Annual Credit Purchases (₹)"]
                ].map(([k, lbl]) => (
                  <div key={k}>
                    <label htmlFor={`ccc-${k}`} className="mb-1 block font-bold">{lbl}</label>
                    <input
                      id={`ccc-${k}`}
                      type="number"
                      value={wcIn[k]}
                      onChange={(e) => setWcIn((p) => ({ ...p, [k]: Number(e.target.value) }))}
                      className="w-full rounded-xl border px-3 py-2 tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                    />
                  </div>
                ))}
              </div>
              {cccRes.valid && (
                <div className="grid gap-2 sm:grid-cols-4 text-xs">
                  <div className="rounded-xl bg-[#F7F8FC] p-3 dark:bg-[#080B35]"><span>DIO (Stock Days)</span><strong className="block text-base tabular-nums">{cccRes.dio} d</strong></div>
                  <div className="rounded-xl bg-[#F7F8FC] p-3 dark:bg-[#080B35]"><span>DSO (Debtor Days)</span><strong className="block text-base tabular-nums">{cccRes.dso} d</strong></div>
                  <div className="rounded-xl bg-[#F7F8FC] p-3 dark:bg-[#080B35]"><span>DPO (Creditor Days)</span><strong className="block text-base tabular-nums">{cccRes.dpo} d</strong></div>
                  <div className="rounded-xl bg-[#F7F8FC] p-3 dark:bg-[#171D58]/30"><span>Net Cash Cycle (CCC)</span><strong className="block text-base tabular-nums text-[#7957F5] dark:text-[#15D4D9]">{cccRes.ccc} d</strong></div>
                </div>
              )}
            </div>
          )}

          {/* Evaluation Box */}
          <div className="corp-card p-5">
            <h3 className="text-sm font-bold">Submit Operations &amp; Cash Cycle Check</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="inv-ans-eoq" className="mb-1 block text-xs font-bold">Confirm Economic Order Quantity (Units)</label>
                <input
                  id="inv-ans-eoq"
                  type="number"
                  value={studentEoqGuess}
                  onChange={(e) => setStudentEoqGuess(e.target.value)}
                  placeholder="Enter rounded EOQ units"
                  className="w-full rounded-xl border px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                />
              </div>
              {difficulty === "hard" && (
                <div>
                  <label htmlFor="inv-ans-ccc" className="mb-1 block text-xs font-bold">Confirm Net Cash Conversion Cycle (Days)</label>
                  <input
                    id="inv-ans-ccc"
                    type="number"
                    step="0.1"
                    value={studentCccGuess}
                    onChange={(e) => setStudentCccGuess(e.target.value)}
                    placeholder="DIO + DSO - DPO"
                    className="w-full rounded-xl border px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                  />
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => handleSubmit(hintsUsed, onSubmitAttempt)}
              className="mt-4 rounded-xl bg-[#1A7DF0] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#7957F5]"
            >
              Submit Operations Simulation
            </button>
          </div>
        </div>
      )}
    </LabShell>
  );
}
