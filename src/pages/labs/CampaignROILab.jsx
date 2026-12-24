import React, { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import LabShell from "../../components/labs/LabShell";
import ValidationMessage from "../../components/labs/ValidationMessage";
import campData from "../../data/campaignSamples.json";
import { calculateCampaignMetrics } from "../../utils/campaignFormulas";
import { computeLabScore } from "../../utils/labScoring";
import { formatINR } from "../../utils/salaryFormatter";

export default function CampaignROILab({ lab }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [campaigns, setCampaigns] = useState(() => campData.presets.map((c) => ({ ...c })));
  const [activeIdx, setActiveIdx] = useState(0);
  const [studentRoiGuess, setStudentRoiGuess] = useState("");
  const [studentRoasGuess, setStudentRoasGuess] = useState("");
  const [err, setErr] = useState("");

  const activeCamp = campaigns[activeIdx] || campaigns[0];
  const metrics = useMemo(() => calculateCampaignMetrics(activeCamp), [activeCamp]);
  const allMetrics = useMemo(
    () => campaigns.map((c) => ({ name: c.platform, ...calculateCampaignMetrics(c) })).filter((m) => m.valid),
    [campaigns]
  );

  const updateField = (k, val) => {
    setCampaigns((prev) => prev.map((c, idx) => (idx === activeIdx ? { ...c, [k]: val } : c)));
  };

  const handleSubmit = (hintsUsed, onSubmitAttempt) => {
    setErr("");
    if (!metrics.valid) {
      setErr(metrics.error);
      return;
    }
    const gRoi = Number(studentRoiGuess);
    if (!studentRoiGuess || !Number.isFinite(gRoi)) {
      setErr("Enter your calculated Net Marketing ROI % before submitting.");
      return;
    }
    const roiOk = Math.abs(gRoi - metrics.roiPct) <= 2.5;
    let earned = roiOk ? 1 : 0.3;
    let max = 1;
    if (difficulty !== "easy") {
      max = 2;
      const gRoas = Number(studentRoasGuess);
      if (!studentRoasGuess || !Number.isFinite(gRoas)) {
        setErr("Medium/Hard tiers also require confirming ROAS (Revenue / Ad Spend).");
        return;
      }
      if (Math.abs(gRoas - metrics.roas) <= 0.15) earned += 1;
    }
    const scored = computeLabScore({ earnedPoints: earned, maxPoints: max, hintsUsed });
    onSubmitAttempt(
      scored,
      `${activeCamp.name}: ROAS ${metrics.roas}x vs Profit ROI ${metrics.roiPct}% (CPA ${metrics.cpa !== null ? formatINR(metrics.cpa) : "N/A"}).`
    );
  };

  const handleReset = () => {
    setCampaigns(campData.presets.map((c) => ({ ...c })));
    setActiveIdx(0);
    setStudentRoiGuess("");
    setStudentRoasGuess("");
    setErr("");
  };

  return (
    <LabShell
      lab={lab}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      onResetWorkspace={handleReset}
      disclaimer="Educational Marketing Assumptions: Illustrates difference between top-line ROAS (Revenue / Ad Spend) and net Profit ROI."
      instructions={[
        "Adjust campaign Budget, Impressions, Clicks, Conversions, AOV, and Fulfillment Cost per order.",
        "Compare CTR, CPC, CPA, ROAS, and Net ROI across up to 3 channels and confirm your calculations."
      ]}
    >
      {({ hintsUsed, onSubmitAttempt }) => (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap gap-2">
            {campaigns.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`rounded-xl px-3.5 py-2 font-bold ${
                  activeIdx === idx ? "bg-[#1A7DF0] text-white" : "border bg-white dark:border-white/15 dark:bg-[#111648]"
                }`}
              >
                {idx + 1}. {c.platform}
              </button>
            ))}
          </div>

          <div className="corp-card p-5 grid gap-3 sm:grid-cols-3">
            {[
              ["budget", "Ad Spend Budget (₹)"],
              ["impressions", "Impressions"],
              ["clicks", "Clicks"],
              ["conversions", "Conversions (Orders)"],
              ["aov", "Average Order Value (₹)"],
              ["productCostPerConversion", "COGS / Order (₹)"]
            ].map(([k, lbl]) => (
              <div key={k}>
                <label htmlFor={`camp-${k}`} className="mb-1 block font-bold">{lbl}</label>
                <input id={`camp-${k}`} type="number" value={activeCamp[k]} onChange={(e) => updateField(k, Number(e.target.value))} className="w-full rounded-xl border px-3 py-2 tabular-nums dark:border-white/15 dark:bg-[#080B35]" />
              </div>
            ))}
          </div>

          <ValidationMessage type="error" message={err || (!metrics.valid ? metrics.error : "")} />

          {metrics.valid && (
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-xl border bg-white p-3 dark:border-white/15 dark:bg-[#111648]"><span>CTR</span><strong className="block text-sm tabular-nums">{metrics.ctrPct}%</strong></div>
              <div className="rounded-xl border bg-white p-3 dark:border-white/15 dark:bg-[#111648]"><span>Conv Rate</span><strong className="block text-sm tabular-nums">{metrics.conversionRatePct}%</strong></div>
              <div className="rounded-xl border bg-white p-3 dark:border-white/15 dark:bg-[#111648]"><span>CPC / CPA</span><strong className="block text-sm tabular-nums">{formatINR(metrics.cpc)} / {metrics.cpa !== null ? formatINR(metrics.cpa) : "N/A"}</strong></div>
              <div className="rounded-xl border bg-white p-3 dark:border-white/15 dark:bg-[#111648]"><span>Revenue</span><strong className="block text-sm tabular-nums">{formatINR(metrics.revenue)}</strong></div>
              <div className="rounded-xl border bg-teal-50 p-3 dark:border-teal-900/50 dark:bg-teal-950/30"><span>ROAS</span><strong className="block text-sm tabular-nums text-[#7957F5] dark:text-[#15D4D9]">{metrics.roas}x</strong></div>
              <div className="rounded-xl border bg-[#F7F8FC] p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30"><span>Profit ROI</span><strong className="block text-sm tabular-nums text-emerald-700 dark:text-emerald-300">{metrics.roiPct}%</strong></div>
            </div>
          )}

          <div className="corp-card p-5">
            <h3 className="text-sm font-bold">Multi-Channel Comparison (Spend vs Attributed Revenue)</h3>
            <div className="mt-3 h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={allMetrics}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="spend" name="Ad Spend" fill="#080B35" />
                  <Bar dataKey="revenue" name="Revenue" fill="#080B35" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="corp-card p-5 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="camp-ans-roi" className="mb-1 block font-bold">Confirm Net Profit ROI %</label>
                <input id="camp-ans-roi" type="number" step="0.1" value={studentRoiGuess} onChange={(e) => setStudentRoiGuess(e.target.value)} placeholder="((Rev - Total Cost)/Total Cost)*100" className="w-full rounded-xl border px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]" />
              </div>
              {difficulty !== "easy" && (
                <div>
                  <label htmlFor="camp-ans-roas" className="mb-1 block font-bold">Confirm ROAS Multiple (x)</label>
                  <input id="camp-ans-roas" type="number" step="0.01" value={studentRoasGuess} onChange={(e) => setStudentRoasGuess(e.target.value)} placeholder="Revenue / Ad Spend" className="w-full rounded-xl border px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]" />
                </div>
              )}
            </div>
            <button type="button" onClick={() => handleSubmit(hintsUsed, onSubmitAttempt)} className="rounded-full bg-[#1A7DF0] px-5 py-2.5 font-bold text-white hover:bg-[#7957F5]">
              Submit Campaign ROI Plan
            </button>
          </div>
        </div>
      )}
    </LabShell>
  );
}
