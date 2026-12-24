import React from "react";
import { Sparkles, Unlock } from "lucide-react";

export function KeyAwardModal({ award, onClose }) {
  if (!award) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[#080B35]/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={award.title}
      onClick={onClose}
    >
      <div
        className="corp-card w-full max-w-md overflow-hidden p-6 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#7BF2C0] text-[#080B35] shadow-md">
          <Unlock className="h-7 w-7" />
        </div>
        <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-[#7BF2C0]/40 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#080B35] dark:bg-[#7BF2C0]/20 dark:text-[#7BF2C0]">
          <Sparkles className="h-3 w-3" />
          Verified Automatically!
        </span>
        <h3 className="mt-2 font-display text-[21px] font-extrabold text-[#10122F] dark:text-white">
          {award.title}
        </h3>
        <p className="mt-2 text-[13.5px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
          {award.message}
        </p>

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-full bg-[#1A7DF0] px-6 py-2 text-[13px] font-extrabold text-white transition hover:bg-[#7957F5]"
          >
            Explore Unlocked Level
          </button>
        </div>
      </div>
    </div>
  );
}

export function ResetPracticalModal({ open, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[#080B35]/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Reset Practical Labs Progress"
      onClick={onCancel}
    >
      <div
        className="corp-card w-full max-w-md p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="type-card text-[#10122F] dark:text-white">
          Reset Practical Labs Progress?
        </h3>
        <p className="mt-2 text-[13.5px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
          This clears all verified step answers, completed lab records, earned
          Unlock Keys, and scratch notes, re-locking Intermediate and Advanced
          levels.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[40px] rounded-full border border-[#080B35]/12 bg-white px-5 py-2 text-[12.5px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#171D58] dark:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[40px] rounded-full bg-rose-600 px-5 py-2 text-[12.5px] font-semibold text-white hover:bg-rose-700"
          >
            Confirm Reset
          </button>
        </div>
      </div>
    </div>
  );
}
