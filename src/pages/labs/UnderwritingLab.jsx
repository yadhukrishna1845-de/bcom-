import React, { useMemo, useState } from "react";
import LabShell from "../../components/labs/LabShell";
import ValidationMessage from "../../components/labs/ValidationMessage";
import uwData from "../../data/underwritingProfiles.json";
import { assessEducationalCreditRisk } from "../../utils/bankingFormulas";
import { computeLabScore } from "../../utils/labScoring";
import { formatINR } from "../../utils/salaryFormatter";

const OUTCOMES = [
  "Lower-risk profile",
  "Additional documentation required",
  "Higher-risk profile",
  "Further manual assessment required"
];

function evaluateInsuranceEducationalRisk(profile) {
  const factors = [];
  const missing = [];
  if (profile.healthDeclaration === "incomplete") {
    missing.push("Medical / health questionnaire declaration is incomplete.");
  }
  if (profile.smoking) factors.push("Tobacco/smoking declaration increases mortality risk.");
  if (profile.occupationRisk === "high") factors.push("High-hazard field occupation increases occupational risk.");
  else if (profile.occupationRisk === "moderate") factors.push("Moderate occupational exposure.");
  if (Number(profile.age) >= 45) factors.push("Higher age band (45+) requires closer health review.");
  if (Number(profile.coverageLakhs) >= 120) factors.push("High coverage amount relative to standard thresholds.");

  let classification = "Lower-risk profile";
  if (missing.length > 0) classification = "Additional documentation required";
  else if ((profile.smoking && profile.occupationRisk === "high") || Number(profile.age) >= 50) {
    classification = "Higher-risk profile";
  } else if (factors.length >= 2) {
    classification = "Further manual assessment required";
  }

  return {
    classification,
    factors: factors.length ? factors : ["Standard non-smoker, low-hazard profile with complete synthetic declarations."],
    missing
  };
}

export default function UnderwritingLab({ lab }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [mode, setMode] = useState("insurance"); // 'insurance' | 'loan'

  const insPreset =
    uwData.insuranceProfiles.find((p) => p.difficulty === difficulty) || uwData.insuranceProfiles[0];
  const loanPreset =
    uwData.loanProfiles.find((p) => p.difficulty === difficulty) || uwData.loanProfiles[0];

  const [insProfile, setInsProfile] = useState(() => ({ ...insPreset }));
  const [loanProfile, setLoanProfile] = useState(() => ({ ...loanPreset }));
  const [pickedOutcome, setPickedOutcome] = useState("");
  const [err, setErr] = useState("");

  const insEval = useMemo(() => evaluateInsuranceEducationalRisk(insProfile), [insProfile]);
  const loanEval = useMemo(
    () =>
      assessEducationalCreditRisk({
        monthlyIncome: loanProfile.monthlyIncome,
        existingEmis: loanProfile.existingDebt,
        loanAmount: loanProfile.loanAmount,
        annualRatePct: loanProfile.annualRatePct,
        tenureMonths: loanProfile.tenureMonths,
        propertyValue: loanProfile.propertyValue,
        creditHistory: loanProfile.creditHistory,
        employmentStability: loanProfile.employmentType === "Contract" ? "volatile" : "stable"
      }),
    [loanProfile]
  );

  const expectedLoanOutcome = useMemo(() => {
    if (!loanEval.valid) return "Additional documentation required";
    if (loanEval.riskCategory === "Lower Risk") return "Lower-risk profile";
    if (loanEval.riskCategory === "Moderate Risk") return "Further manual assessment required";
    return "Higher-risk profile";
  }, [loanEval]);

  const handleSyncDifficulty = (d) => {
    setDifficulty(d);
    const ip = uwData.insuranceProfiles.find((p) => p.difficulty === d) || uwData.insuranceProfiles[0];
    const lp = uwData.loanProfiles.find((p) => p.difficulty === d) || uwData.loanProfiles[0];
    setInsProfile({ ...ip });
    setLoanProfile({ ...lp });
    setPickedOutcome("");
    setErr("");
  };

  const handleSubmit = (hintsUsed, onSubmitAttempt) => {
    setErr("");
    if (mode === "loan" && !loanEval.valid) {
      setErr(loanEval.error);
      return;
    }
    if (!pickedOutcome) {
      setErr("Select an educational underwriting classification before submitting.");
      return;
    }

    const expected = mode === "insurance" ? insEval.classification : expectedLoanOutcome;
    const ok = pickedOutcome === expected;
    const scored = computeLabScore({ baseScore: 100, correctCount: ok ? 1 : 0, totalCount: 1, hintsUsed });

    onSubmitAttempt(
      scored,
      mode === "insurance"
        ? `Insurance educational classification: "${expected}". Factors: ${insEval.factors.join(" ")}`
        : `Loan educational classification: "${expected}" (FOIR ${loanEval.foir.foirPct}%, LTV ${loanEval.ltv.ltvPct}%).`
    );
  };

  return (
    <LabShell
      lab={lab}
      difficulty={difficulty}
      onDifficultyChange={handleSyncDifficulty}
      onResetWorkspace={() => handleSyncDifficulty(difficulty)}
      disclaimer={uwData.disclaimer}
      instructions={[
        "Choose Insurance Underwriting (mortality/hazard profile) or Loan Underwriting (affordability/collateral).",
        "Review synthetic applicant attributes and note any incomplete disclosures or risk flags.",
        "Classify the educational outcome—remember these are learning classifications, not real policy/credit decisions."
      ]}
    >
      {({ hintsUsed, onSubmitAttempt }) => (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => { setMode("insurance"); setPickedOutcome(""); setErr(""); }}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                mode === "insurance"
                  ? "bg-[#1A7DF0] text-white"
                  : "border border-[#080B35]/12 bg-white text-[#10122F] dark:border-white/15 dark:bg-[#111648] dark:text-white"
              }`}
            >
              Mode 1: Insurance Underwriting
            </button>
            <button
              type="button"
              onClick={() => { setMode("loan"); setPickedOutcome(""); setErr(""); }}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                mode === "loan"
                  ? "bg-[#1A7DF0] text-white"
                  : "border border-[#080B35]/12 bg-white text-[#10122F] dark:border-white/15 dark:bg-[#111648] dark:text-white"
              }`}
            >
              Mode 2: Loan Underwriting
            </button>
          </div>

          <ValidationMessage type="error" message={err} />

          {mode === "insurance" ? (
            <div className="corp-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#10122F] dark:text-white">
                  Synthetic Insurance Applicant: {insProfile.name}
                </h3>
                <span className="rounded-full bg-[#F7F8FC] px-2.5 py-0.5 text-[11px] font-semibold text-[#626879] dark:bg-[#171D58] dark:text-[#D4D7E5]">
                  Educational Model Only (No Real Quotes)
                </span>
              </div>
              <p className="mt-1 text-xs text-[#626879]">{insProfile.notes}</p>

              <div className="mt-4 grid gap-3 sm:grid-cols-3 text-xs">
                <div>
                  <label htmlFor="uw-age" className="mb-1 block font-bold">Applicant Age</label>
                  <input
                    id="uw-age"
                    type="number"
                    value={insProfile.age}
                    onChange={(e) => setInsProfile((p) => ({ ...p, age: e.target.value }))}
                    className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 dark:border-white/15 dark:bg-[#080B35]"
                  />
                </div>
                <div>
                  <label htmlFor="uw-cov" className="mb-1 block font-bold">Coverage (₹ Lakhs)</label>
                  <input
                    id="uw-cov"
                    type="number"
                    value={insProfile.coverageLakhs}
                    onChange={(e) => setInsProfile((p) => ({ ...p, coverageLakhs: e.target.value }))}
                    className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 dark:border-white/15 dark:bg-[#080B35]"
                  />
                </div>
                <div>
                  <label htmlFor="uw-occ" className="mb-1 block font-bold">Occupation Risk</label>
                  <select
                    id="uw-occ"
                    value={insProfile.occupationRisk}
                    onChange={(e) => setInsProfile((p) => ({ ...p, occupationRisk: e.target.value }))}
                    className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 dark:border-white/15 dark:bg-[#080B35]"
                  >
                    <option value="low">Low (Desk / Office)</option>
                    <option value="moderate">Moderate (Travel / Retail)</option>
                    <option value="high">High (Commercial Driver / Plant)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="uw-smk" className="mb-1 block font-bold">Smoking Declaration</label>
                  <select
                    id="uw-smk"
                    value={insProfile.smoking ? "yes" : "no"}
                    onChange={(e) => setInsProfile((p) => ({ ...p, smoking: e.target.value === "yes" }))}
                    className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 dark:border-white/15 dark:bg-[#080B35]"
                  >
                    <option value="no">Non-Smoker</option>
                    <option value="yes">Smoker / Tobacco</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="uw-decl" className="mb-1 block font-bold">Application Declaration</label>
                  <select
                    id="uw-decl"
                    value={insProfile.healthDeclaration}
                    onChange={(e) => setInsProfile((p) => ({ ...p, healthDeclaration: e.target.value }))}
                    className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 dark:border-white/15 dark:bg-[#080B35]"
                  >
                    <option value="complete">Complete Synthetic Form</option>
                    <option value="incomplete">Incomplete / Missing Items</option>
                  </select>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-[#F7F8FC] p-3 text-xs dark:bg-[#080B35]">
                <p className="font-bold text-[#10122F] dark:text-white">Detected Risk Signals:</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#626879] dark:text-[#D4D7E5]">
                  {insEval.factors.map((f) => <li key={f}>{f}</li>)}
                  {insEval.missing.map((m) => <li key={m} className="text-amber-700 dark:text-amber-400">{m}</li>)}
                </ul>
              </div>
            </div>
          ) : (
            <div className="corp-card p-5">
              <h3 className="text-base font-bold text-[#10122F] dark:text-white">
                Synthetic Loan Applicant: {loanProfile.name}
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-3 text-xs">
                {[
                  ["monthlyIncome", "Monthly Income (₹)"],
                  ["existingDebt", "Existing Monthly Debt (₹)"],
                  ["loanAmount", "Loan Amount (₹)"],
                  ["annualRatePct", "Interest Rate (% p.a.)"],
                  ["tenureMonths", "Tenure (Months)"],
                  ["propertyValue", "Property Value (₹)"]
                ].map(([k, lbl]) => (
                  <div key={k}>
                    <label htmlFor={`uw-l-${k}`} className="mb-1 block font-bold">{lbl}</label>
                    <input
                      id={`uw-l-${k}`}
                      type="number"
                      step={k === "annualRatePct" ? "0.1" : "1"}
                      value={loanProfile[k]}
                      onChange={(e) => setLoanProfile((p) => ({ ...p, [k]: e.target.value }))}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                    />
                  </div>
                ))}
              </div>
              {loanEval.valid && (
                <div className="mt-4 grid gap-2 sm:grid-cols-3 text-xs">
                  <div className="rounded-xl bg-[#F7F8FC] p-3 dark:bg-[#080B35]">
                    <span className="text-[#626879]">Computed EMI</span>
                    <strong className="block text-sm tabular-nums">{formatINR(loanEval.emi.emi)}/mo</strong>
                  </div>
                  <div className="rounded-xl bg-[#F7F8FC] p-3 dark:bg-[#080B35]">
                    <span className="text-[#626879]">FOIR %</span>
                    <strong className="block text-sm tabular-nums">{loanEval.foir.foirPct}%</strong>
                  </div>
                  <div className="rounded-xl bg-[#F7F8FC] p-3 dark:bg-[#080B35]">
                    <span className="text-[#626879]">LTV %</span>
                    <strong className="block text-sm tabular-nums">{loanEval.ltv.ltvPct}%</strong>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Decision Box */}
          <div className="corp-card p-5">
            <label htmlFor="uw-final-outcome" className="mb-1.5 block text-sm font-bold text-[#10122F] dark:text-white">
              Select Educational Underwriting Outcome
            </label>
            <select
              id="uw-final-outcome"
              value={pickedOutcome}
              onChange={(e) => setPickedOutcome(e.target.value)}
              className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2.5 text-sm dark:border-white/15 dark:bg-[#080B35]"
            >
              <option value="">-- Choose Learning Classification --</option>
              {OUTCOMES.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
            <button
              type="button"
              onClick={() => handleSubmit(hintsUsed, onSubmitAttempt)}
              className="mt-4 rounded-full bg-[#1A7DF0] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#7957F5]"
            >
              Submit Educational Underwriting Classification
            </button>
          </div>
        </div>
      )}
    </LabShell>
  );
}
