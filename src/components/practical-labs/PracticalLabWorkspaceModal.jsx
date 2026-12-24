import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Lightbulb,
  Lock,
  Sparkles,
  X
} from "lucide-react";
import { ROMAN_SEMESTERS } from "../../utils/syllabusHelpers";
import {
  getLabStatus,
  getLabStepStats,
  isStepUnlocked
} from "../../utils/practicalLabProgress";

export default function PracticalLabWorkspaceModal({
  lab,
  state,
  onChangeDraft,
  onSubmitStep,
  onChangeNote,
  onClose
}) {
  const [stepFeedback, setStepFeedback] = useState({});
  const [openHintStepId, setOpenHintStepId] = useState(null);

  useEffect(() => {
    setStepFeedback({});
    setOpenHintStepId(null);
  }, [lab?.id]);

  if (!lab) return null;

  const steps = Array.isArray(lab.steps) ? lab.steps : [];
  const stepStats = getLabStepStats(lab, state);
  const labStatus = getLabStatus(lab, state);
  const isCompleted = labStatus === "Completed";
  const noteValue = state?.notes?.[lab.id] || "";

  const handleCheckStep = (step) => {
    const draftValues = state?.draftAnswers?.[lab.id]?.[step.id] || {};
    const result = onSubmitStep(lab.id, step.id, draftValues);
    if (result) {
      setStepFeedback((prev) => ({ ...prev, [step.id]: result }));
      if (!result.passed) {
        setOpenHintStepId(step.id);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080B35]/60 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`${lab.title} Practical Exercise Workspace`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-[26px] border border-[#080B35]/12 bg-white shadow-2xl dark:border-white/15 dark:bg-[#111648]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#080B35]/10 bg-[#F7F8FC] px-5 py-4 sm:px-6 dark:border-white/10 dark:bg-[#080B35]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[12px] font-bold text-[#1A7DF0] dark:text-[#15D4D9]">
                {lab.code}
                {lab.altCode ? ` / ${lab.altCode}` : ""}
              </span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#10122F] ring-1 ring-[#080B35]/10 dark:bg-[#111648] dark:text-white dark:ring-white/15">
                Semester {ROMAN_SEMESTERS[lab.semester] || lab.semester}
              </span>
              <span className="rounded-full bg-[#7957F5]/12 px-2.5 py-0.5 text-[11px] font-bold capitalize text-[#7957F5] dark:bg-[#7957F5]/25 dark:text-[#7BF2C0]">
                {lab.tier}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                  isCompleted
                    ? "bg-[#7BF2C0]/45 text-[#080B35] dark:bg-[#7BF2C0]/20 dark:text-[#7BF2C0]"
                    : labStatus === "In Progress"
                    ? "bg-[#F4EC00]/45 text-[#080B35] dark:bg-[#F4EC00]/20 dark:text-[#F4EC00]"
                    : "bg-[#15D4D9]/20 text-[#080B35] dark:text-[#15D4D9]"
                }`}
              >
                {isCompleted && <CheckCircle2 className="h-3 w-3" />}
                {labStatus} ({stepStats.passed}/{stepStats.total})
              </span>
            </div>
            <h2 className="mt-1.5 font-display text-[19px] font-extrabold leading-snug text-[#10122F] sm:text-[21px] dark:text-white">
              {lab.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close lab workspace"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#080B35]/12 bg-white text-[#10122F] transition hover:bg-[#E8E8ED] dark:border-white/15 dark:bg-[#111648] dark:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Progress Bar */}
          <div>
            <div className="flex items-center justify-between text-[12px] font-bold tabular-nums text-[#626879] dark:text-[#D4D7E5]">
              <span>Verified Practical Progress</span>
              <span className="text-[#10122F] dark:text-white">
                {stepStats.passed}/{stepStats.total} steps verified ({stepStats.pct}%)
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E8E8ED] dark:bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isCompleted ? "bg-[#10B981]" : "bg-[#1A7DF0]"
                }`}
                style={{ width: `${stepStats.pct}%` }}
              />
            </div>
          </div>

          {/* Cross-Links */}
          <div className="flex flex-wrap gap-2">
            {lab.syllabusLink && (
              <Link
                to={lab.syllabusLink}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#15D4D9]/45 bg-[#15D4D9]/12 px-3.5 py-1.5 text-[12px] font-bold text-[#080B35] transition hover:bg-[#15D4D9] dark:bg-[#15D4D9]/20 dark:text-[#15D4D9] dark:hover:text-[#080B35]"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Open Syllabus Entry
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
            {lab.relatedPortalLabId && (
              <Link
                to={`/labs/${lab.relatedPortalLabId}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#7957F5]/30 bg-[#7957F5]/10 px-3.5 py-1.5 text-[12px] font-bold text-[#7957F5] transition hover:bg-[#7957F5] hover:text-white dark:bg-[#7957F5]/20 dark:text-[#D4D7E5]"
              >
                <FlaskConical className="h-3.5 w-3.5" />
                Related Portal Simulator
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {/* Problem Statement & Dataset */}
          {lab.dataset && (
            <div className="rounded-2xl border border-[#080B35]/10 bg-[#F7F8FC] p-4 dark:border-white/12 dark:bg-[#080B35]/70">
              <h3 className="text-[11.5px] font-extrabold uppercase tracking-wider text-[#7957F5] dark:text-[#15D4D9]">
                Problem Statement &amp; Case Dataset
              </h3>
              <p className="mt-1.5 text-[13px] font-medium leading-relaxed text-[#10122F] dark:text-white">
                {lab.dataset.scenario}
              </p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {(lab.dataset.inputs || []).map((inp, idx) => (
                  <div
                    key={`${lab.id}-inp-${idx}`}
                    className="rounded-xl border border-[#080B35]/8 bg-white p-3 dark:border-white/10 dark:bg-[#111648]"
                  >
                    <span className="block text-[10.5px] font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]">
                      {inp.label}
                    </span>
                    <span className="mt-1 block text-[12.5px] font-semibold text-[#10122F] dark:text-white">
                      {inp.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step-by-Step Interactive Practical Exercises (NO Checkboxes!) */}
          <div className="space-y-3.5">
            <h3 className="text-[12px] font-extrabold uppercase tracking-wider text-[#10122F] dark:text-white">
              Interactive Practical Steps (Solve in Order to Complete Lab)
            </h3>

            {steps.map((step, idx) => {
              const verifiedRecord = state?.verifiedSteps?.[lab.id]?.[step.id];
              const stepPassed = Boolean(verifiedRecord);
              const unlocked = isStepUnlocked(lab, state, idx);
              const draftValues =
                state?.draftAnswers?.[lab.id]?.[step.id] || {};
              const fb = stepFeedback[step.id];
              const showHint = openHintStepId === step.id;

              return (
                <div
                  key={step.id}
                  data-step-id={step.id}
                  className={`overflow-hidden rounded-2xl border p-4 transition-all ${
                    stepPassed
                      ? "border-[#7BF2C0] bg-[#F4FEF8] dark:border-[#7BF2C0]/45 dark:bg-[#132A4A]/70"
                      : !unlocked
                      ? "border-[#080B35]/10 bg-[#F7F8FC]/60 opacity-75 dark:border-white/10 dark:bg-[#080B35]/40"
                      : fb && !fb.passed
                      ? "border-rose-400 bg-rose-50/40 dark:border-rose-500/60 dark:bg-rose-950/20"
                      : "border-[#1A7DF0]/30 bg-white shadow-sm dark:border-[#15D4D9]/30 dark:bg-[#080B35]/60"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#080B35]/8 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[#080B35] dark:bg-white/15 dark:text-white">
                          Step {idx + 1} of {steps.length}
                        </span>
                        {stepPassed ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#7BF2C0]/45 px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#080B35] dark:bg-[#7BF2C0]/20 dark:text-[#7BF2C0]">
                            <CheckCircle2 className="h-3 w-3" />
                            Verified
                          </span>
                        ) : !unlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#080B35]/8 px-2.5 py-0.5 text-[10.5px] font-bold text-[#626879] dark:bg-white/10 dark:text-[#D4D7E5]">
                            <Lock className="h-3 w-3" />
                            Locked
                          </span>
                        ) : null}
                      </div>
                      <h4 className="mt-1.5 text-[14.5px] font-extrabold text-[#10122F] dark:text-white">
                        {step.title}
                      </h4>
                      <p className="mt-1 text-[13px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
                        {step.prompt}
                      </p>
                    </div>

                    {unlocked && !stepPassed && step.hint && (
                      <button
                        type="button"
                        onClick={() =>
                          setOpenHintStepId(showHint ? null : step.id)
                        }
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#F4EC00] bg-[#FFFEF0] px-3 py-1 text-[11px] font-bold text-[#080B35] transition hover:bg-[#F4EC00]/40 dark:bg-[#23220E] dark:text-[#F4EC00]"
                      >
                        <Lightbulb className="h-3 w-3" />
                        {showHint ? "Hide Hint" : "Show Hint"}
                      </button>
                    )}
                  </div>

                  {!unlocked ? (
                    <p className="mt-3 text-[12px] font-semibold text-[#626879] dark:text-[#D4D7E5]">
                      Complete and verify Step {idx} to unlock this exercise.
                    </p>
                  ) : (
                    <>
                      {/* Exercise Input Fields */}
                      <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
                        {(step.fields || []).map((field) => {
                          const val = stepPassed
                            ? verifiedRecord.answers?.[field.name] ?? ""
                            : draftValues[field.name] ?? "";
                          const fieldRes = fb?.fieldResults?.[field.name];
                          const inputId = `${lab.id}-${step.id}-${field.name}`;

                          return (
                            <div key={field.name} className="space-y-1">
                              <label
                                htmlFor={inputId}
                                className="block text-[11.5px] font-bold text-[#10122F] dark:text-white"
                              >
                                {field.label}
                              </label>
                              {field.type === "select" ? (
                                <select
                                  id={inputId}
                                  disabled={stepPassed}
                                  value={val}
                                  onChange={(e) =>
                                    onChangeDraft(
                                      lab.id,
                                      step.id,
                                      field.name,
                                      e.target.value
                                    )
                                  }
                                  className={`corp-input min-h-[40px] w-full rounded-xl px-3 py-2 text-[13px] font-semibold ${
                                    stepPassed
                                      ? "border-[#10B981] bg-white/80 opacity-90"
                                      : fieldRes && !fieldRes.correct
                                      ? "border-rose-500 ring-1 ring-rose-500"
                                      : ""
                                  }`}
                                >
                                  <option value="">Select answer...</option>
                                  {(field.options || []).map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <div className="relative">
                                  <input
                                    id={inputId}
                                    type="text"
                                    inputMode={
                                      field.type === "number"
                                        ? "decimal"
                                        : "text"
                                    }
                                    disabled={stepPassed}
                                    value={val}
                                    placeholder={
                                      field.placeholder ||
                                      (field.unit
                                        ? `Enter value (${field.unit})`
                                        : "Enter answer...")
                                    }
                                    onChange={(e) =>
                                      onChangeDraft(
                                        lab.id,
                                        step.id,
                                        field.name,
                                        e.target.value
                                      )
                                    }
                                    className={`corp-input min-h-[40px] w-full rounded-xl px-3 py-2 text-[13px] font-semibold tabular-nums ${
                                      stepPassed
                                        ? "border-[#10B981] bg-white/80 opacity-90"
                                        : fieldRes && !fieldRes.correct
                                        ? "border-rose-500 ring-1 ring-rose-500"
                                        : ""
                                    }`}
                                  />
                                </div>
                              )}
                              {!stepPassed && fieldRes && !fieldRes.correct && (
                                <p className="flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                                  <AlertCircle className="h-3 w-3 shrink-0" />
                                  {fieldRes.message}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Learning Hint (Viewing hint does NOT complete the step) */}
                      {showHint && !stepPassed && step.hint && (
                        <div className="mt-3 rounded-xl bg-[#FFFEF0] p-3 text-[12.5px] text-[#080B35] ring-1 ring-[#F4EC00]/70 dark:bg-[#23220E] dark:text-[#F4EC00]">
                          <strong>Hint:</strong> {step.hint}
                        </div>
                      )}

                      {/* Feedback / Explanation */}
                      {stepPassed ? (
                        <p className="mt-3 rounded-xl bg-white/85 p-3 text-[12.5px] font-medium text-[#080B35] ring-1 ring-[#7BF2C0] dark:bg-[#080B35]/60 dark:text-[#7BF2C0]">
                          <strong>✓ Verified:</strong> {step.explanation}
                        </p>
                      ) : (
                        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            {fb && !fb.passed && (
                              <p className="text-[12px] font-bold text-rose-600 dark:text-rose-400">
                                {fb.feedback}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCheckStep(step)}
                            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full bg-[#1A7DF0] px-4 py-1.5 text-[12.5px] font-bold text-white shadow-sm transition hover:bg-[#7957F5]"
                          >
                            Check Answer
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {/* Final Solution Summary (Displayed automatically ONLY after all steps pass) */}
          {isCompleted && (
            <div className="rounded-2xl border border-[#7BF2C0] bg-gradient-to-br from-[#F4FEF8] to-white p-4 sm:p-5 dark:border-[#7BF2C0]/50 dark:from-[#132A4A] dark:to-[#111648]">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#7BF2C0] text-[#080B35]">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-[16px] font-extrabold text-[#080B35] dark:text-[#7BF2C0]">
                    Lab Verified &amp; Completed! — Solution Summary
                  </h3>
                  <p className="text-[12px] text-[#626879] dark:text-[#D4D7E5]">
                    Deliverable completed: <strong>{lab.deliverable}</strong>
                  </p>
                </div>
              </div>
              <ul className="mt-3 space-y-1.5 text-[12.5px] text-[#10122F] dark:text-white">
                {steps.map((s, i) => (
                  <li key={s.id} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                    <span>
                      <strong>Step {i + 1} ({s.title}):</strong> {s.explanation}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Optional Scratch Notes (Never counts as completion) */}
          <div>
            <label
              htmlFor={`lab-notes-${lab.id}`}
              className="block text-[12px] font-extrabold uppercase tracking-wider text-[#10122F] dark:text-white"
            >
              Scratch Notes{" "}
              <span className="font-semibold normal-case text-[#626879] dark:text-[#D4D7E5]">
                (optional, saved locally — does not affect completion)
              </span>
            </label>
            <textarea
              id={`lab-notes-${lab.id}`}
              rows={3}
              value={noteValue}
              onChange={(e) => onChangeNote(lab.id, e.target.value)}
              placeholder="Write rough workings or formulas here..."
              className="corp-input mt-2 w-full rounded-2xl p-3 text-[13px] leading-relaxed"
            />
          </div>
        </div>

        {/* Footer — NO Manual Completion Button! */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#080B35]/10 bg-[#F7F8FC] px-5 py-3.5 sm:px-6 dark:border-white/10 dark:bg-[#080B35]">
          <p className="text-[12px] font-semibold text-[#626879] dark:text-[#D4D7E5]">
            {isCompleted
              ? "All practical exercises verified and saved automatically."
              : "Complete and verify every step above to finish this lab automatically."}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-full border border-[#080B35]/12 bg-white px-5 py-2 text-[13px] font-bold text-[#10122F] transition hover:bg-[#E8E8ED] dark:border-white/15 dark:bg-[#111648] dark:text-white"
          >
            {isCompleted ? "Done" : "Save Draft & Close"}
          </button>
        </div>
      </div>
    </div>
  );
}
