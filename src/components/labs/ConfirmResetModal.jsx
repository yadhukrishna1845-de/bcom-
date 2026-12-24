import React from "react";

export default function ConfirmResetModal({ open, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#1A7DF0]/65 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="corp-card w-full max-w-md p-6 shadow-2xl">
        <h3 className="type-card text-[#10122F] dark:text-white">Reset Lab Progress?</h3>
        <p className="mt-2 text-[14px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
          This will clear your current inputs and saved scores/attempt history for this lab stored in your browser.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-[#080B35]/12 bg-white px-5 py-2 text-[12px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#171D58] dark:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-full bg-rose-600 px-5 py-2 text-[12px] font-semibold text-white hover:bg-rose-700"
          >
            Confirm Reset
          </button>
        </div>
      </div>
    </div>
  );
}
