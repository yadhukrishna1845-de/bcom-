import React, { useMemo, useState } from "react";
import LabShell from "../../components/labs/LabShell";
import ValidationMessage from "../../components/labs/ValidationMessage";
import accountingData from "../../data/accountingScenarios.json";
import taxRules from "../../data/taxRules.json";
import { VALID_GST_RATES, calculateGST } from "../../utils/gstFormulas";
import { compareTaxRegimes } from "../../utils/incomeTaxFormulas";
import { computeLabScore } from "../../utils/labScoring";
import { formatINR } from "../../utils/salaryFormatter";

const STATES = ["Kerala", "Maharashtra", "Karnataka", "Tamil Nadu", "Delhi", "Gujarat"];

export default function TaxWorkbenchLab({ lab }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [mode, setMode] = useState("gst");

  // GST Calculator & Challenge state
  const [gstInput, setGstInput] = useState({
    description: "Accounting & Advisory Services",
    taxableValue: "100000",
    rate: 18,
    sellerState: "Kerala",
    buyerState: "Kerala",
    isInclusive: false,
    inputCredit: "0"
  });
  const [gstUserNet, setGstUserNet] = useState("");
  const [gstUserTotal, setGstUserTotal] = useState("");

  // Income Tax Workbench state
  const [taxInput, setTaxInput] = useState({
    financialYear: "FY 2024-25",
    ageCategory: "below60",
    salaryIncome: "1175000",
    otherIncome: "25000",
    deductions: "175000",
    exemptions: "120000"
  });
  const [userOldTax, setUserOldTax] = useState("");
  const [userNewTax, setUserNewTax] = useState("");
  const [formErr, setFormErr] = useState("");

  const activeGstChallenge =
    accountingData.gstChallenges.find((c) => c.difficulty === difficulty) || accountingData.gstChallenges[0];
  const activeTaxChallenge =
    accountingData.taxChallenges.find((c) => c.difficulty === difficulty) || accountingData.taxChallenges[0];

  const gstCalc = useMemo(() => calculateGST(gstInput), [gstInput]);
  const taxCmp = useMemo(() => compareTaxRegimes(taxInput, taxRules), [taxInput]);

  const loadChallengePreset = () => {
    setFormErr("");
    if (mode === "gst") {
      setGstInput({
        description: activeGstChallenge.title,
        taxableValue: String(activeGstChallenge.taxableValue),
        rate: activeGstChallenge.rate,
        sellerState: activeGstChallenge.sellerState,
        buyerState: activeGstChallenge.buyerState,
        isInclusive: activeGstChallenge.isInclusive,
        inputCredit: String(activeGstChallenge.inputCredit)
      });
    } else {
      setTaxInput({
        financialYear: activeTaxChallenge.financialYear,
        ageCategory: activeTaxChallenge.ageCategory,
        salaryIncome: String(activeTaxChallenge.salaryIncome),
        otherIncome: String(activeTaxChallenge.otherIncome),
        deductions: String(activeTaxChallenge.deductions),
        exemptions: String(activeTaxChallenge.exemptions)
      });
    }
  };

  const handleGrade = (hintsUsed, onSubmitAttempt) => {
    setFormErr("");
    if (mode === "gst") {
      if (gstUserTotal.trim() === "" || gstUserNet.trim() === "") {
        setFormErr("Enter both your calculated Invoice Total and Net Cash GST Payable to grade the challenge.");
        return;
      }
      const expected = calculateGST(activeGstChallenge);
      const uTot = Number(gstUserTotal);
      const uNet = Number(gstUserNet);
      if (!Number.isFinite(uTot) || !Number.isFinite(uNet) || uTot < 0 || uNet < 0) {
        setFormErr("Entered GST answers must be valid non-negative numbers.");
        return;
      }
      let correct = 0;
      if (Math.abs(uTot - expected.invoiceTotal) <= 2) correct++;
      if (Math.abs(uNet - expected.netPayable) <= 2) correct++;

      const scored = computeLabScore({ baseScore: 100, correctCount: correct, totalCount: 2, hintsUsed });
      onSubmitAttempt(
        scored,
        `Challenge "${activeGstChallenge.title}": Expected Invoice Total = ${formatINR(expected.invoiceTotal)}, Net Cash GST Payable = ${formatINR(expected.netPayable)} (${expected.supplyType}).`
      );
    } else {
      if (userOldTax.trim() === "" || userNewTax.trim() === "") {
        setFormErr("Enter both your calculated Old Regime Tax and New Regime Tax to submit.");
        return;
      }
      const expected = compareTaxRegimes(activeTaxChallenge, taxRules);
      const uOld = Number(userOldTax);
      const uNew = Number(userNewTax);
      if (!Number.isFinite(uOld) || !Number.isFinite(uNew) || uOld < 0 || uNew < 0) {
        setFormErr("Entered tax values must be valid non-negative numbers.");
        return;
      }
      let correct = 0;
      if (Math.abs(uOld - expected.oldRegime.finalTax) <= 10) correct++;
      if (Math.abs(uNew - expected.newRegime.finalTax) <= 10) correct++;

      const scored = computeLabScore({ baseScore: 100, correctCount: correct, totalCount: 2, hintsUsed });
      onSubmitAttempt(
        scored,
        `Challenge "${activeTaxChallenge.title}": Old Regime = ${formatINR(expected.oldRegime.finalTax)}, New Regime = ${formatINR(expected.newRegime.finalTax)}. ${expected.educationalConclusion}`
      );
    }
  };

  const handleReset = () => {
    setGstUserNet("");
    setGstUserTotal("");
    setUserOldTax("");
    setUserNewTax("");
    setFormErr("");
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
      disclaimer={taxRules.disclaimer}
      instructions={[
        "Switch between GST Simulator and Old-vs-New Income Tax Workbench.",
        "Experiment with the live calculators or load the active difficulty challenge.",
        "Submit your calculated totals to verify accuracy against the formula engine."
      ]}
    >
      {({ hintsUsed, onSubmitAttempt }) => (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setMode("gst"); setFormErr(""); }}
                className={`rounded-xl px-4 py-2 text-xs font-bold ${
                  mode === "gst"
                    ? "bg-[#1A7DF0] text-white"
                    : "border border-[#080B35]/12 bg-white text-[#10122F] dark:border-white/15 dark:bg-[#111648] dark:text-white"
                }`}
              >
                GST Simulator
              </button>
              <button
                type="button"
                onClick={() => { setMode("tax"); setFormErr(""); }}
                className={`rounded-xl px-4 py-2 text-xs font-bold ${
                  mode === "tax"
                    ? "bg-[#1A7DF0] text-white"
                    : "border border-[#080B35]/12 bg-white text-[#10122F] dark:border-white/15 dark:bg-[#111648] dark:text-white"
                }`}
              >
                Old vs New Income Tax
              </button>
            </div>
            <button
              type="button"
              onClick={loadChallengePreset}
              className="rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-xs font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#080B35] dark:text-white"
            >
              Load {difficulty.toUpperCase()} Challenge Values
            </button>
          </div>

          <ValidationMessage type="error" message={formErr} />

          {mode === "gst" ? (
            <div className="space-y-4">
              <div className="corp-card p-5">
                <h3 className="text-base font-bold text-[#10122F] dark:text-white">Live GST &amp; ITC Calculator</h3>
                <p className="mt-1 text-xs text-[#626879] dark:text-[#D4D7E5]">
                  Actual GST rates depend on HSN/SAC classification, and Input Tax Credit eligibility is subject to statutory conditions (e.g., GSTR-2B &amp; Sec 17(5)).
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="gst-desc" className="mb-1 block text-xs font-bold">Product / Service Description</label>
                    <input
                      id="gst-desc"
                      type="text"
                      value={gstInput.description}
                      onChange={(e) => setGstInput((p) => ({ ...p, description: e.target.value }))}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#080B35]"
                    />
                  </div>
                  <div>
                    <label htmlFor="gst-val" className="mb-1 block text-xs font-bold">
                      {gstInput.isInclusive ? "GST-Inclusive Invoice Value (₹)" : "Taxable Value (₹)"}
                    </label>
                    <input
                      id="gst-val"
                      type="number"
                      value={gstInput.taxableValue}
                      onChange={(e) => setGstInput((p) => ({ ...p, taxableValue: e.target.value }))}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                    />
                  </div>
                  <div>
                    <label htmlFor="gst-rate" className="mb-1 block text-xs font-bold">GST Rate (HSN/SAC Educational)</label>
                    <select
                      id="gst-rate"
                      value={gstInput.rate}
                      onChange={(e) => setGstInput((p) => ({ ...p, rate: Number(e.target.value) }))}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#080B35]"
                    >
                      {VALID_GST_RATES.map((r) => (
                        <option key={r} value={r}>{r}% GST</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="gst-itc" className="mb-1 block text-xs font-bold">Eligible Input Tax Credit (₹)</label>
                    <input
                      id="gst-itc"
                      type="number"
                      value={gstInput.inputCredit}
                      onChange={(e) => setGstInput((p) => ({ ...p, inputCredit: e.target.value }))}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                    />
                  </div>
                  <div>
                    <label htmlFor="gst-seller" className="mb-1 block text-xs font-bold">Seller State</label>
                    <select
                      id="gst-seller"
                      value={gstInput.sellerState}
                      onChange={(e) => setGstInput((p) => ({ ...p, sellerState: e.target.value }))}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#080B35]"
                    >
                      {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="gst-buyer" className="mb-1 block text-xs font-bold">Buyer State (Place of Supply)</label>
                    <select
                      id="gst-buyer"
                      value={gstInput.buyerState}
                      onChange={(e) => setGstInput((p) => ({ ...p, buyerState: e.target.value }))}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#080B35]"
                    >
                      {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>

                <label className="mt-3 inline-flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={gstInput.isInclusive}
                    onChange={(e) => setGstInput((p) => ({ ...p, isInclusive: e.target.checked }))}
                  />
                  Price entered is GST-inclusive
                </label>

                {!gstCalc.valid ? (
                  <div className="mt-3"><ValidationMessage type="error" message={gstCalc.error} /></div>
                ) : (
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl bg-[#F7F8FC] p-3 text-xs dark:bg-[#080B35]">
                      <span className="text-[#626879]">Supply &amp; Base Taxable</span>
                      <strong className="mt-0.5 block text-sm">{formatINR(gstCalc.baseTaxable)}</strong>
                      <span className="text-[11px] text-[#7957F5] dark:text-[#15D4D9]">{gstCalc.supplyType}</span>
                    </div>
                    <div className="rounded-xl bg-[#F7F8FC] p-3 text-xs dark:bg-[#080B35]">
                      <span className="text-[#626879]">Tax Split (Total {formatINR(gstCalc.gstAmount)})</span>
                      <strong className="mt-0.5 block text-sm">
                        {gstCalc.isIntraState
                          ? `CGST ${formatINR(gstCalc.cgst)} + SGST ${formatINR(gstCalc.sgst)}`
                          : `IGST ${formatINR(gstCalc.igst)}`}
                      </strong>
                      <span className="text-[11px] text-[#626879]">Invoice Total: {formatINR(gstCalc.invoiceTotal)}</span>
                    </div>
                    <div className="rounded-xl bg-[#F7F8FC] p-3 text-xs dark:bg-emerald-950/30">
                      <span className="text-[#7957F5] dark:text-emerald-300">Net Cash GST Payable</span>
                      <strong className="mt-0.5 block text-base tabular-nums text-emerald-900 dark:text-white">
                        {formatINR(gstCalc.netPayable)}
                      </strong>
                      {gstCalc.itcExceedsLiability && (
                        <span className="text-[11px] text-amber-700">
                          ITC exceeds output tax; excess {formatINR(gstCalc.excessItcCarryForward)} carries forward.
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Graded GST Challenge */}
              <div className="corp-card p-5">
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#7957F5]">
                  {difficulty} GST Challenge
                </span>
                <h3 className="mt-2 text-base font-bold text-[#10122F] dark:text-white">{activeGstChallenge.title}</h3>
                <p className="mt-1 text-sm text-[#626879] dark:text-[#D4D7E5]">{activeGstChallenge.description}</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="gst-ans-total" className="mb-1 block text-xs font-bold">Your Answer: Invoice Total (₹)</label>
                    <input
                      id="gst-ans-total"
                      type="number"
                      value={gstUserTotal}
                      onChange={(e) => setGstUserTotal(e.target.value)}
                      placeholder="Taxable + GST"
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                    />
                  </div>
                  <div>
                    <label htmlFor="gst-ans-net" className="mb-1 block text-xs font-bold">Your Answer: Net Cash GST Payable (₹)</label>
                    <input
                      id="gst-ans-net"
                      type="number"
                      value={gstUserNet}
                      onChange={(e) => setGstUserNet(e.target.value)}
                      placeholder="Output GST - ITC"
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleGrade(hintsUsed, onSubmitAttempt)}
                  className="mt-4 rounded-full bg-[#1A7DF0] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#7957F5]"
                >
                  Verify GST Challenge
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="corp-card p-5">
                <h3 className="text-base font-bold text-[#10122F] dark:text-white">
                  Side-by-Side Income Tax Comparison (Educational Estimate)
                </h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor="tx-fy" className="mb-1 block text-xs font-bold">Financial Year</label>
                    <select
                      id="tx-fy"
                      value={taxInput.financialYear}
                      onChange={(e) => setTaxInput((p) => ({ ...p, financialYear: e.target.value }))}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#080B35]"
                    >
                      {Object.keys(taxRules.financialYears).map((fy) => (
                        <option key={fy} value={fy}>{fy} ({taxRules.financialYears[fy].assessmentYear})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="tx-age" className="mb-1 block text-xs font-bold">Age Category (Old Regime)</label>
                    <select
                      id="tx-age"
                      value={taxInput.ageCategory}
                      onChange={(e) => setTaxInput((p) => ({ ...p, ageCategory: e.target.value }))}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#080B35]"
                    >
                      <option value="below60">Below 60 Years</option>
                      <option value="senior60to80">Senior Citizen (60–80)</option>
                      <option value="superSenior80plus">Super Senior (80+)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="tx-sal" className="mb-1 block text-xs font-bold">Annual Salary Income (₹)</label>
                    <input
                      id="tx-sal"
                      type="number"
                      value={taxInput.salaryIncome}
                      onChange={(e) => setTaxInput((p) => ({ ...p, salaryIncome: e.target.value }))}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                    />
                  </div>
                  <div>
                    <label htmlFor="tx-oth" className="mb-1 block text-xs font-bold">Other Income (₹)</label>
                    <input
                      id="tx-oth"
                      type="number"
                      value={taxInput.otherIncome}
                      onChange={(e) => setTaxInput((p) => ({ ...p, otherIncome: e.target.value }))}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                    />
                  </div>
                  <div>
                    <label htmlFor="tx-ded" className="mb-1 block text-xs font-bold">Eligible Deductions (80C/80D, ₹)</label>
                    <input
                      id="tx-ded"
                      type="number"
                      value={taxInput.deductions}
                      onChange={(e) => setTaxInput((p) => ({ ...p, deductions: e.target.value }))}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                    />
                  </div>
                  <div>
                    <label htmlFor="tx-exm" className="mb-1 block text-xs font-bold">Eligible Exemptions (HRA/LTA, ₹)</label>
                    <input
                      id="tx-exm"
                      type="number"
                      value={taxInput.exemptions}
                      onChange={(e) => setTaxInput((p) => ({ ...p, exemptions: e.target.value }))}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                    />
                  </div>
                </div>

                {!taxCmp.valid ? (
                  <div className="mt-3"><ValidationMessage type="error" message={taxCmp.error} /></div>
                ) : (
                  <div className="mt-5 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      {[
                        { title: "Old Tax Regime", data: taxCmp.oldRegime },
                        { title: "New Tax Regime (Sec 115BAC)", data: taxCmp.newRegime }
                      ].map((col) => (
                        <div key={col.title} className="rounded-full border border-[#080B35]/12 p-4 text-xs dark:border-white/15">
                          <h4 className="text-sm font-bold text-[#10122F] dark:text-white">{col.title}</h4>
                          <div className="mt-2 space-y-1">
                            <p className="flex justify-between"><span>Gross Income:</span><strong>{formatINR(col.data.grossTotalIncome)}</strong></p>
                            <p className="flex justify-between"><span>Standard Deduction:</span><strong>-{formatINR(col.data.standardDeduction)}</strong></p>
                            <p className="flex justify-between"><span>Deductions &amp; Exemptions:</span><strong>-{formatINR(col.data.deductionsApplied + col.data.exemptionsApplied)}</strong></p>
                            <p className="flex justify-between border-t border-[#080B35]/12 pt-1 dark:border-white/15">
                              <span>Net Taxable Income:</span><strong>{formatINR(col.data.taxableIncome)}</strong>
                            </p>
                            <p className="flex justify-between"><span>Slab Tax (less 87A Rebate {formatINR(col.data.rebate)}):</span><strong>{formatINR(col.data.taxAfterRebate)}</strong></p>
                            <p className="flex justify-between"><span>4% Health &amp; Ed. Cess:</span><strong>{formatINR(col.data.cess)}</strong></p>
                            <p className="flex justify-between border-t border-[#080B35]/12 pt-1.5 text-sm font-extrabold text-emerald-700 dark:border-white/15 dark:text-emerald-400">
                              <span>Total Est. Tax:</span><span>{formatINR(col.data.finalTax)} ({col.data.effectiveRatePct}%)</span>
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="rounded-xl bg-[#F7F8FC] p-3 text-xs text-[#10122F] dark:bg-[#080B35] dark:text-[#D4D7E5]">
                      {taxCmp.educationalConclusion}
                    </p>
                  </div>
                )}
              </div>

              {/* Graded Income Tax Challenge */}
              <div className="corp-card p-5">
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#7957F5]">
                  {difficulty} Income Tax Challenge
                </span>
                <h3 className="mt-2 text-base font-bold text-[#10122F] dark:text-white">{activeTaxChallenge.title}</h3>
                <p className="mt-1 text-xs text-[#626879] dark:text-[#D4D7E5]">
                  {activeTaxChallenge.financialYear} &bull; Salary {formatINR(activeTaxChallenge.salaryIncome)} &bull; Other {formatINR(activeTaxChallenge.otherIncome)} &bull; Deductions {formatINR(activeTaxChallenge.deductions)} &bull; Exemptions {formatINR(activeTaxChallenge.exemptions)}.
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="tx-ans-old" className="mb-1 block text-xs font-bold">Your Answer: Old Regime Tax (₹)</label>
                    <input
                      id="tx-ans-old"
                      type="number"
                      value={userOldTax}
                      onChange={(e) => setUserOldTax(e.target.value)}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                    />
                  </div>
                  <div>
                    <label htmlFor="tx-ans-new" className="mb-1 block text-xs font-bold">Your Answer: New Regime Tax (₹)</label>
                    <input
                      id="tx-ans-new"
                      type="number"
                      value={userNewTax}
                      onChange={(e) => setUserNewTax(e.target.value)}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleGrade(hintsUsed, onSubmitAttempt)}
                  className="mt-4 rounded-full bg-[#1A7DF0] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#7957F5]"
                >
                  Verify Income Tax Challenge
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </LabShell>
  );
}
