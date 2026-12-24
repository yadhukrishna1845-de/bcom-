import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, KeyRound, Search, RotateCcw } from "lucide-react";
import Breadcrumbs from "../components/Breadcrumbs";
import KeyInventoryBar from "../components/practical-labs/KeyInventoryBar";
import TierSectionCard from "../components/practical-labs/TierSectionCard";
import PracticalLabWorkspaceModal from "../components/practical-labs/PracticalLabWorkspaceModal";
import {
  KeyAwardModal,
  ResetPracticalModal
} from "../components/practical-labs/KeyAwardModal";
import {
  filterPracticalLabs,
  getPracticalLabsData,
  getTierStats,
  isTierUnlocked,
  loadPracticalState,
  resetPracticalState,
  savePracticalState,
  submitLabStep,
  updateDraftAnswer,
  updateLabNotes
} from "../utils/practicalLabHelpers";

export default function PracticalLabsPage() {
  const data = getPracticalLabsData();
  const tiers = Array.isArray(data?.tiers) ? data.tiers : [];
  const allLabs = Array.isArray(data?.labs) ? data.labs : [];

  const [state, setState] = useState(() => loadPracticalState());
  const [query, setQuery] = useState("");
  const [activeLabId, setActiveLabId] = useState(null);
  const [awardModal, setAwardModal] = useState(null);
  const [resetOpen, setResetOpen] = useState(false);

  // Close open modals on Escape
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (awardModal) setAwardModal(null);
        else if (resetOpen) setResetOpen(false);
        else if (activeLabId) setActiveLabId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [awardModal, resetOpen, activeLabId]);

  const statsByTier = useMemo(
    () => ({
      beginner: getTierStats(allLabs, state, "beginner"),
      intermediate: getTierStats(allLabs, state, "intermediate"),
      advanced: getTierStats(allLabs, state, "advanced")
    }),
    [allLabs, state]
  );

  const filteredLabs = useMemo(
    () => filterPracticalLabs(allLabs, query),
    [allLabs, query]
  );

  const activeLab = useMemo(
    () => allLabs.find((l) => l.id === activeLabId) || null,
    [allLabs, activeLabId]
  );

  const persistAndSet = (nextState) => {
    const saved = savePracticalState(nextState);
    setState(saved);
    return saved;
  };

  const handleOpenLab = (lab) => {
    if (!lab || !isTierUnlocked(state, lab.tier)) return;
    setActiveLabId(lab.id);
  };

  const handleChangeDraft = (labId, stepId, fieldName, value) => {
    persistAndSet(updateDraftAnswer(state, labId, stepId, fieldName, value));
  };

  const handleChangeNote = (labId, value) => {
    persistAndSet(updateLabNotes(state, labId, value));
  };

  const handleSubmitStep = (labId, stepId, rawAnswers) => {
    const result = submitLabStep(state, labId, stepId, rawAnswers);
    persistAndSet(result.nextState);

    if (result.newlyUnlockedTier === "intermediate") {
      setAwardModal({
        title: "Level 2 – Intermediate Unlocked!",
        message:
          "Congratulations! You solved and verified all 6 Beginner Practical Labs. Your Intermediate Key has been awarded and all 6 Intermediate labs are now unlocked automatically."
      });
    } else if (result.newlyUnlockedTier === "advanced") {
      setAwardModal({
        title: "Level 3 – Advanced Unlocked!",
        message:
          "Outstanding! You solved and verified all 6 Intermediate Practical Labs. Your Advanced Key has been awarded and all 6 Honours-level Advanced labs are now unlocked automatically."
      });
    }

    return result;
  };

  const handleConfirmReset = () => {
    const fresh = resetPracticalState();
    setState(fresh);
    setActiveLabId(null);
    setAwardModal(null);
    setResetOpen(false);
  };

  const totalCompleted = state.completedLabIds.length;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs
        items={[
          { label: "Home", to: "/" },
          { label: "B.Com Honours Syllabus", to: "/syllabus" },
          { label: "3-Tier Practical Labs" }
        ]}
      />

      {/* Hero Banner */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="corp-bento-ice flex min-w-0 flex-col justify-between p-5 sm:p-8 lg:col-span-8">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1 text-[12px] font-bold text-[#7957F5] shadow-sm dark:bg-[#111648] dark:text-[#15D4D9]">
              <KeyRound className="h-3.5 w-3.5" />
              CUFYUGP 2024 • Practice-Verified Unlocking
            </span>
            <h1 className="type-page mt-3 text-[#10122F] dark:text-white">
              3-Tier B.Com Practical Labs
            </h1>
            <p className="mt-2.5 max-w-2xl text-[14.5px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
              Solve real commerce exercises step by step across{" "}
              <strong>Beginner</strong>, <strong>Intermediate</strong>, and{" "}
              <strong>Advanced</strong> levels. Next tiers unlock{" "}
              <strong>automatically</strong> only after every required step is
              validated — no manual checkboxes or bypass buttons.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to="/syllabus"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#080B35]/12 bg-white px-4 py-2 text-[13px] font-bold text-[#10122F] transition hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Syllabus Explorer
            </Link>
            <div className="relative min-w-[220px] max-w-sm flex-1">
              <label htmlFor="practical-labs-search" className="sr-only">
                Search practical labs by code or topic
              </label>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#626879]" />
              <input
                id="practical-labs-search"
                type="text"
                role="searchbox"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search labs (COM4CJ204, GST, DCF...)"
                className="corp-input min-h-[42px] w-full rounded-full py-2 pl-10 pr-4 text-[13px]"
              />
            </div>
            {query.trim() && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="inline-flex min-h-[42px] items-center gap-1 rounded-full border border-[#080B35]/12 bg-white px-3.5 py-2 text-[12px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="corp-bento-sapphire flex flex-col justify-between p-6 sm:p-7 lg:col-span-4">
          <div>
            <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-[#7BF2C0]">
              Verified Mastery
            </span>
            <p className="mt-3 font-display text-[36px] font-extrabold leading-none tabular-nums text-white">
              {totalCompleted}/{allLabs.length}
            </p>
            <p className="mt-1.5 text-[13px] font-medium text-white/90">
              Practical labs completed through validated step-by-step exercises.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2 text-[11.5px] font-bold">
            <a
              href="#tier-beginner"
              className="rounded-full bg-white/15 px-3 py-1 text-white hover:bg-white/25"
            >
              Beginner
            </a>
            <a
              href="#tier-intermediate"
              className="rounded-full bg-white/15 px-3 py-1 text-white hover:bg-white/25"
            >
              Intermediate
            </a>
            <a
              href="#tier-advanced"
              className="rounded-full bg-white/15 px-3 py-1 text-white hover:bg-white/25"
            >
              Advanced
            </a>
          </div>
        </div>
      </section>

      {/* Key Inventory & Progression Bar */}
      <KeyInventoryBar
        statsByTier={statsByTier}
        state={state}
        onOpenReset={() => setResetOpen(true)}
      />

      {/* 3 Separate Visible Tier Sections */}
      <div className="space-y-8">
        {tiers.map((tier) => (
          <TierSectionCard
            key={tier.id}
            tier={tier}
            labs={filteredLabs.filter((l) => l.tier === tier.id)}
            stats={statsByTier[tier.id] || { completed: 0, total: 0, pct: 0 }}
            state={state}
            isUnlocked={isTierUnlocked(state, tier.id)}
            onOpenLab={handleOpenLab}
          />
        ))}
      </div>

      {/* Step-by-Step Interactive Practical Lab Workspace Modal */}
      <PracticalLabWorkspaceModal
        lab={activeLab}
        state={state}
        onChangeDraft={handleChangeDraft}
        onSubmitStep={handleSubmitStep}
        onChangeNote={handleChangeNote}
        onClose={() => setActiveLabId(null)}
      />

      {/* Automatic Level Unlocked Modal */}
      <KeyAwardModal award={awardModal} onClose={() => setAwardModal(null)} />

      {/* Reset Progress Confirmation Modal */}
      <ResetPracticalModal
        open={resetOpen}
        onConfirm={handleConfirmReset}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
}
