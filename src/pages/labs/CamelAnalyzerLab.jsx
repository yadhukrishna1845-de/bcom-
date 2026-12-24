import React, { useMemo, useState } from "react";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Legend, Tooltip } from "recharts";
import LabShell from "../../components/labs/LabShell";
import ValidationMessage from "../../components/labs/ValidationMessage";
import camelData from "../../data/camelSampleBanks.json";
import { buildCamelRadarData, scoreCamelBank } from "../../utils/camelFormulas";
import { computeLabScore } from "../../utils/labScoring";

const BANKS = camelData.banks;

export default function CamelAnalyzerLab({ lab }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [bankA, setBankA] = useState(() => ({ name: BANKS[0].name, indicators: { ...BANKS[0].indicators } }));
  const [bankB, setBankB] = useState(() => ({ name: BANKS[1].name, indicators: { ...BANKS[1].indicators } }));
  const [winnerChoice, setWinnerChoice] = useState("");
  const [strongestChoice, setStrongestChoice] = useState("");
  const [err, setErr] = useState("");

  const resA = useMemo(() => scoreCamelBank(bankA.indicators), [bankA.indicators]);
  const resB = useMemo(() => scoreCamelBank(bankB.indicators), [bankB.indicators]);
  const radarData = useMemo(() => buildCamelRadarData(resA, resB, "Bank A", "Bank B"), [resA, resB]);

  const loadPreset = (which, bankId) => {
    const found = BANKS.find((b) => b.id === bankId);
    if (!found) return;
    if (which === "A") setBankA({ name: found.name, indicators: { ...found.indicators } });
    else setBankB({ name: found.name, indicators: { ...found.indicators } });
  };

  const updateInd = (which, key, val) => {
    setErr("");
    const setter = which === "A" ? setBankA : setBankB;
    setter((prev) => ({ ...prev, indicators: { ...prev.indicators, [key]: val } }));
  };

  const handleSubmit = (hintsUsed, onSubmitAttempt) => {
    setErr("");
    if (!resA.valid || !resB.valid) {
      setErr(resA.error || resB.error);
      return;
    }
    if (!winnerChoice || !strongestChoice) {
      setErr("Select which bank has the higher overall educational CAMEL score and Bank A's strongest dimension.");
      return;
    }

    const expectedWinner =
      resA.overallScore > resB.overallScore ? "A" : resB.overallScore > resA.overallScore ? "B" : "Tie";
    let correct = 0;
    if (winnerChoice === expectedWinner) correct++;
    if (strongestChoice === resA.strongest.key) correct++;

    const scored = computeLabScore({ baseScore: 100, correctCount: correct, totalCount: 2, hintsUsed });
    onSubmitAttempt(
      scored,
      `Bank A overall ${resA.overallScore}/5 (strongest: ${resA.strongest.name}, weakest: ${resA.weakest.name}) vs Bank B ${resB.overallScore}/5. Actual bank evaluation requires audited statements and regulatory disclosures.`
    );
  };

  const handleReset = () => {
    setBankA({ name: BANKS[0].name, indicators: { ...BANKS[0].indicators } });
    setBankB({ name: BANKS[1].name, indicators: { ...BANKS[1].indicators } });
    setWinnerChoice("");
    setStrongestChoice("");
    setErr("");
  };

  return (
    <LabShell
      lab={lab}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      onResetWorkspace={handleReset}
      disclaimer={camelData.disclaimer}
      instructions={[
        "Review how higher CAR/ROA/NIM improve CAMEL scores while lower GNPA and Cost-to-Income improve scores.",
        "Adjust indicators for Simulated Bank A and Bank B (or load sample presets).",
        "Compare the 5-axis Radar Chart and submit your comparative conclusion."
      ]}
    >
      {({ hintsUsed, onSubmitAttempt }) => (
        <div className="space-y-5">
          {/* CAMEL Legend */}
          <div className="grid gap-2 rounded-2xl border border-[#080B35]/12 bg-white p-4 text-xs dark:border-white/15 dark:bg-[#111648] sm:grid-cols-5">
            {[
              ["C", "Capital Adequacy", "Higher CAR = stronger loss buffer"],
              ["A", "Asset Quality", "Lower GNPA & higher PCR = cleaner book"],
              ["M", "Management", "Lower Cost-to-Income = higher efficiency"],
              ["E", "Earnings", "Higher ROA & NIM = stronger profitability"],
              ["L", "Liquidity", "Higher Liquid Ratio & balanced LTD"]
            ].map(([k, title, desc]) => (
              <div key={k} className="rounded-xl bg-[#F7F8FC] p-2.5 dark:bg-[#080B35]">
                <strong className="text-[#7957F5] dark:text-[#15D4D9]">{k} — {title}</strong>
                <p className="mt-0.5 text-[11px] text-[#626879] dark:text-[#D4D7E5]">{desc}</p>
              </div>
            ))}
          </div>

          {/* Two Bank Input Panels */}
          <div className="grid gap-4 md:grid-cols-2">
            {[
              { tag: "A", state: bankA },
              { tag: "B", state: bankB }
            ].map(({ tag, state }) => (
              <div key={tag} className="corp-card p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#10122F] dark:text-white">Simulated Bank {tag}</h3>
                  <select
                    aria-label={`Preset for Bank ${tag}`}
                    onChange={(e) => loadPreset(tag, e.target.value)}
                    defaultValue={tag === "A" ? BANKS[0].id : BANKS[1].id}
                    className="rounded-lg border border-[#080B35]/12 bg-white px-2 py-1 text-xs dark:border-white/15 dark:bg-[#080B35]"
                  >
                    {BANKS.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                  {[
                    ["car", "CAR % (↑ better)"],
                    ["gnpa", "Gross NPA % (↓ better)"],
                    ["pcr", "PCR % (↑ better)"],
                    ["costToIncome", "Cost-to-Income % (↓)"],
                    ["roa", "ROA % (↑ better)"],
                    ["nim", "NIM % (↑ better)"],
                    ["liquidRatio", "Liquid Assets % (↑)"],
                    ["ltd", "Loan-to-Deposit %"]
                  ].map(([k, lbl]) => (
                    <div key={k}>
                      <label htmlFor={`camel-${tag}-${k}`} className="mb-0.5 block text-[11px] font-semibold text-[#626879]">{lbl}</label>
                      <input
                        id={`camel-${tag}-${k}`}
                        type="number"
                        step="0.1"
                        value={state.indicators[k]}
                        onChange={(e) => updateInd(tag, k, e.target.value)}
                        className="w-full rounded-lg border border-[#080B35]/12 bg-[#F7F8FC] px-2 py-1.5 text-xs tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <ValidationMessage type="error" message={err || (!resA.valid ? resA.error : !resB.valid ? resB.error : "")} />

          {/* Radar Chart & Summary */}
          {resA.valid && resB.valid && (
            <div className="grid gap-4 corp-card p-5 md:grid-cols-2">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 10 }} />
                    <PolarRadiusAxis domain={[0, 5]} tick={{ fontSize: 10 }} />
                    <Radar name="Bank A" dataKey="Bank A" stroke="#7957F5" fill="#7957F5" fillOpacity={0.35} />
                    <Radar name="Bank B" dataKey="Bank B" stroke="#080B35" fill="#080B35" fillOpacity={0.25} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-3 text-xs">
                <h3 className="text-base font-bold text-[#10122F] dark:text-white">Educational Score Comparison (1–5)</h3>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-[#F7F8FC] p-3 dark:bg-[#171D58]/30">
                    <span className="text-[#7957F5] dark:text-[#15D4D9]">Bank A Overall</span>
                    <strong className="block text-lg tabular-nums">{resA.overallScore} / 5</strong>
                    <span className="text-[11px]">Strongest: {resA.strongest.name}</span>
                  </div>
                  <div className="rounded-xl bg-[#F7F8FC] p-3 dark:bg-[#171D58]/30">
                    <span className="text-[#7957F5] dark:text-[#15D4D9]">Bank B Overall</span>
                    <strong className="block text-lg tabular-nums">{resB.overallScore} / 5</strong>
                    <span className="text-[11px]">Strongest: {resB.strongest.name}</span>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <div>
                    <label htmlFor="camel-q1" className="mb-1 block font-bold">Which bank achieves the higher overall CAMEL score?</label>
                    <select
                      id="camel-q1"
                      value={winnerChoice}
                      onChange={(e) => setWinnerChoice(e.target.value)}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-xs dark:border-white/15 dark:bg-[#080B35]"
                    >
                      <option value="">-- Select --</option>
                      <option value="A">Simulated Bank A</option>
                      <option value="B">Simulated Bank B</option>
                      <option value="Tie">Tie (Equal Score)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="camel-q2" className="mb-1 block font-bold">Which dimension is Bank A&apos;s strongest?</label>
                    <select
                      id="camel-q2"
                      value={strongestChoice}
                      onChange={(e) => setStrongestChoice(e.target.value)}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-xs dark:border-white/15 dark:bg-[#080B35]"
                    >
                      <option value="">-- Select Dimension --</option>
                      <option value="C">Capital Adequacy (C)</option>
                      <option value="A">Asset Quality (A)</option>
                      <option value="M">Management (M)</option>
                      <option value="E">Earnings (E)</option>
                      <option value="L">Liquidity (L)</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSubmit(hintsUsed, onSubmitAttempt)}
                    className="w-full rounded-full bg-[#1A7DF0] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#7957F5]"
                  >
                    Submit CAMEL Analysis
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </LabShell>
  );
}
