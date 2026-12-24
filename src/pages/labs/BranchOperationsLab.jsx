import React, { useMemo, useState } from "react";
import LabShell from "../../components/labs/LabShell";
import ValidationMessage from "../../components/labs/ValidationMessage";
import bankingData from "../../data/bankingScenarios.json";
import { computeLabScore } from "../../utils/labScoring";

export default function BranchOperationsLab({ lab }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [activeIdx, setActiveIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [decisions, setDecisions] = useState({}); // `${scenId}-${stepIdx}` -> { points, feedback, optIdx }
  const [err, setErr] = useState("");

  const scenarios = useMemo(() => {
    const filtered = bankingData.branchScenarios.filter((s) => s.difficulty === difficulty);
    return filtered.length >= 3 ? filtered : bankingData.branchScenarios.slice(0, 4);
  }, [difficulty]);

  const currentScen = scenarios[activeIdx] || scenarios[0];
  const currentStep = currentScen.steps[stepIdx];
  const stepKey = `${currentScen.id}-${stepIdx}`;
  const currentChoice = decisions[stepKey];

  const totalSteps = scenarios.reduce((sum, s) => sum + s.steps.length, 0);
  const completedSteps = Object.keys(decisions).filter((k) =>
    scenarios.some((s) => k.startsWith(`${s.id}-`))
  ).length;

  const handleChooseOption = (opt, optIdx) => {
    setErr("");
    setDecisions((prev) => ({
      ...prev,
      [stepKey]: { points: opt.points, feedback: opt.feedback, optIdx, nextStep: opt.nextStep }
    }));
  };

  const handleNextStep = () => {
    if (!currentChoice) {
      setErr("Choose an action first to see its branch consequence.");
      return;
    }
    if (currentChoice.nextStep !== null && currentChoice.nextStep !== undefined) {
      setStepIdx(currentChoice.nextStep);
    } else if (activeIdx < scenarios.length - 1) {
      setActiveIdx((i) => i + 1);
      setStepIdx(0);
    }
  };

  const handleFinish = (hintsUsed, onSubmitAttempt) => {
    setErr("");
    if (completedSteps < totalSteps) {
      setErr(`Complete all ${totalSteps} branch decision steps across the ${scenarios.length} customer scenarios (${completedSteps}/${totalSteps} completed).`);
      return;
    }

    let earned = 0;
    for (const s of scenarios) {
      s.steps.forEach((_, idx) => {
        earned += decisions[`${s.id}-${idx}`]?.points || 0;
      });
    }
    const scored = computeLabScore({ baseScore: 100, correctCount: earned, totalCount: totalSteps, hintsUsed });
    onSubmitAttempt(
      scored,
      "Branch officers balance warm customer empathy with strict RBI KYC/AML rules, 3-month cheque validity, and suitability disclosures."
    );
  };

  const handleReset = () => {
    setActiveIdx(0);
    setStepIdx(0);
    setDecisions({});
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
      disclaimer="Educational Branch & Advisory Simulation (Sample Scenarios) — Not legal or banking compliance advice."
      instructions={[
        "Select customers in the Branch Queue.",
        "Read each customer situation, choose a compliant response, and follow the branching consequence to Step 2.",
        `Complete all ${scenarios.length} scenarios (${totalSteps} steps) and submit your Branch Desk score.`
      ]}
    >
      {({ hintsUsed, onSubmitAttempt }) => (
        <div className="space-y-4">
          {/* Queue Chips */}
          <div className="corp-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#626879]">
                Customer Queue ({completedSteps}/{totalSteps} steps handled)
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {scenarios.map((s, idx) => {
                const doneAll = s.steps.every((_, si) => Boolean(decisions[`${s.id}-${si}`]));
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => { setActiveIdx(idx); setStepIdx(0); setErr(""); }}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      activeIdx === idx
                        ? "border-blue-600 bg-[#1A7DF0] text-white"
                        : doneAll
                        ? "border-emerald-300 bg-[#F7F8FC] text-[#7957F5] dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                        : "border-[#080B35]/12 bg-[#F7F8FC] text-[#10122F] dark:border-white/15 dark:bg-[#080B35] dark:text-white"
                    }`}
                  >
                    {idx + 1}. {s.title.split(" ").slice(0, 3).join(" ")}
                  </button>
                );
              })}
            </div>
          </div>

          <ValidationMessage type="error" message={err} />

          {/* Active Branching Scenario */}
          <div className="corp-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800 dark:bg-[#171D58]/60 dark:text-[#15D4D9]">
                {currentScen.customer}
              </span>
              <span className="text-xs font-semibold text-[#626879]">
                Step {stepIdx + 1} of {currentScen.steps.length}
              </span>
            </div>

            <h3 className="mt-2 text-lg font-bold text-[#10122F] dark:text-white">{currentScen.title}</h3>
            <p className="mt-2 rounded-xl bg-[#F7F8FC] p-3.5 text-sm text-[#10122F] dark:bg-[#080B35] dark:text-white">
              {currentStep.prompt}
            </p>

            <div className="mt-4 grid gap-2.5">
              {currentStep.options.map((opt, oIdx) => {
                const picked = currentChoice?.optIdx === oIdx;
                return (
                  <button
                    key={oIdx}
                    type="button"
                    onClick={() => handleChooseOption(opt, oIdx)}
                    className={`rounded-xl border-2 p-3.5 text-left text-xs font-medium transition ${
                      picked
                        ? opt.points > 0
                          ? "border-emerald-600 bg-[#F7F8FC] dark:bg-emerald-950/30"
                          : "border-rose-500 bg-rose-50/70 dark:bg-rose-950/30"
                        : "border-[#080B35]/12 bg-white hover:border-[#080B35]/12 dark:border-white/15 dark:bg-[#111648]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {currentChoice && (
              <div className="mt-3">
                <ValidationMessage
                  type={currentChoice.points > 0 ? "success" : "error"}
                  message={currentChoice.feedback}
                />
              </div>
            )}

            <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-[#080B35]/12 pt-4 dark:border-white/15">
              <button
                type="button"
                onClick={handleNextStep}
                disabled={!currentChoice || (currentChoice.nextStep === null && activeIdx >= scenarios.length - 1)}
                className="rounded-full border border-[#080B35]/12 bg-white px-4 py-2 text-xs font-semibold text-[#10122F] hover:bg-[#F3F4F8] disabled:opacity-45 dark:border-white/15 dark:bg-[#080B35] dark:text-white"
              >
                {currentChoice?.nextStep !== null ? "Continue to Next Step →" : "Next Customer Scenario →"}
              </button>

              <button
                type="button"
                onClick={() => handleFinish(hintsUsed, onSubmitAttempt)}
                className="rounded-full bg-[#1A7DF0] px-5 py-2 text-xs font-bold text-white hover:bg-[#7957F5]"
              >
                Submit Branch Desk Score
              </button>
            </div>
          </div>
        </div>
      )}
    </LabShell>
  );
}
