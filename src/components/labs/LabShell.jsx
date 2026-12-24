import React, { useEffect, useState } from "react";
import LabHeader from "./LabHeader";
import LabInstructions from "./LabInstructions";
import HintPanel from "./HintPanel";
import ScorePanel from "./ScorePanel";
import LabProgress from "./LabProgress";
import LabHistory from "./LabHistory";
import LabResultSummary from "./LabResultSummary";
import ConfirmResetModal from "./ConfirmResetModal";
import { useApp } from "../../context/AppContext";
import { getDepartmentById } from "../../utils/dataHelpers";
import { getLabProgress, resetLabProgress, saveLabAttempt } from "../../utils/labProgress";
import { recordActivity } from "../../services/dashboardStorage";
import labsData from "../../data/labs.json";

export default function LabShell({
  lab,
  instructions = [],
  difficulty,
  onDifficultyChange,
  onResetWorkspace,
  disclaimer,
  children
}) {
  const { recordLabScore } = useApp();
  const department = getDepartmentById(lab.deptId);

  const [progress, setProgress] = useState(() => getLabProgress(lab.id));
  const [hintsUsed, setHintsUsed] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [latestResult, setLatestResult] = useState(null);
  const [summaryNote, setSummaryNote] = useState("");
  const [instructionsCollapsed, setInstructionsCollapsed] = useState(true);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const deptLabs = labsData.filter((l) => l.deptId === lab.deptId);
  const curIdx = deptLabs.findIndex((l) => l.id === lab.id);
  const prevLab = curIdx > 0 ? deptLabs[curIdx - 1] : null;
  const nextLab = curIdx >= 0 && curIdx < deptLabs.length - 1 ? deptLabs[curIdx + 1] : null;

  useEffect(() => {
    setProgress(getLabProgress(lab.id));
    setHintsUsed(0);
    setElapsedSec(0);
    setLatestResult(null);
    setSummaryNote("");
  }, [lab.id, difficulty]);

  useEffect(() => {
    const id = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [lab.id, difficulty]);

  const diffStats = progress.byDifficulty?.[difficulty] || null;

  const handleUnlockHint = () => {
    setHintsUsed((h) => Math.min(3, (lab.hints || []).length, h + 1));
  };

  const handleSubmitAttempt = (scoredResult, note = "") => {
    const updated = saveLabAttempt({
      labId: lab.id,
      labName: lab.title,
      difficulty,
      score: scoredResult.finalScore,
      accuracy: scoredResult.accuracyPct,
      completionPct: 100,
      hintsUsed,
      timeTakenSec: elapsedSec
    });
    setProgress(updated);
    setLatestResult(scoredResult);
    setSummaryNote(note);
    recordLabScore(lab.id, scoredResult.finalScore);
    recordActivity({
      type: "lab_completed",
      entityId: lab.id,
      title: lab.title,
      category: department?.shortName || lab.deptId,
      deptId: lab.deptId,
      score: scoredResult.finalScore,
      status: "Completed",
      path: `/labs/${lab.id}`
    });
  };

  const handleRetry = () => {
    setHintsUsed(0);
    setElapsedSec(0);
    setLatestResult(null);
    setSummaryNote("");
    if (onResetWorkspace) onResetWorkspace();
  };

  const handleConfirmReset = () => {
    resetLabProgress(lab.id);
    setProgress(getLabProgress(lab.id));
    handleRetry();
    setResetModalOpen(false);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <LabHeader
        lab={lab}
        department={department}
        difficulty={difficulty}
        onDifficultyChange={onDifficultyChange}
        diffStats={diffStats}
        latestResult={latestResult}
        prevLab={prevLab}
        nextLab={nextLab}
        onRequestReset={() => setResetModalOpen(true)}
        onToggleInstructions={() => setInstructionsCollapsed((c) => !c)}
      />

      {disclaimer && (
        <div className="rounded-xl border border-[#080B35]/15 bg-[#F7F8FC] px-4 py-3 text-[12px] font-medium text-[#7957F5] dark:border-[#15D4D9]/35 dark:bg-[#171D58] dark:text-[#D4D7E5]">
          {disclaimer}
        </div>
      )}

      {/* Desktop: Left Instructions | Center Workspace | Right Score/Hints/Progress */}
      <div className="grid gap-6 lg:grid-cols-12">
        <aside className="min-w-0 space-y-4 lg:col-span-3">
          <LabInstructions
            objectives={lab.objectives}
            instructions={instructions}
            collapsed={instructionsCollapsed}
            onToggle={() => setInstructionsCollapsed((c) => !c)}
          />
        </aside>

        <section className="min-w-0 space-y-5 lg:col-span-6">
          {latestResult && (
            <LabResultSummary
              result={latestResult}
              difficulty={difficulty}
              timeTakenSec={elapsedSec}
              summaryNote={summaryNote}
              onRetry={handleRetry}
            />
          )}
          {children({
            hintsUsed,
            difficulty,
            elapsedSec,
            latestResult,
            onSubmitAttempt: handleSubmitAttempt,
            onResetResult: handleRetry
          })}
        </section>

        <aside className="min-w-0 space-y-4 lg:col-span-3">
          <ScorePanel diffStats={diffStats} latestResult={latestResult} elapsedSec={elapsedSec} />
          <HintPanel
            hints={lab.hints || []}
            unlockedCount={hintsUsed}
            onUnlockHint={handleUnlockHint}
          />
          <LabProgress
            completionPct={diffStats?.completionPct || (latestResult ? 100 : 0)}
            accuracy={latestResult ? latestResult.accuracyPct : diffStats?.accuracy || 0}
          />
          <LabHistory history={progress.history} />
        </aside>
      </div>

      <ConfirmResetModal
        open={resetModalOpen}
        onConfirm={handleConfirmReset}
        onCancel={() => setResetModalOpen(false)}
      />
    </div>
  );
}
