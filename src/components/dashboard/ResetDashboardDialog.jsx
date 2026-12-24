import React from "react";
import { AlertTriangle } from "lucide-react";

export default function ResetDashboardDialog({ open, mode, onConfirm, onCancel }) {
  if (!open) return null;
  const isFull = mode === "all";

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#1A7DF0]/65 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="corp-card w-full max-w-md p-6 shadow-2xl">
        <div className="flex items-center gap-2 text-rose-600">
          <AlertTriangle className="h-5 w-5" />
          <h3 className="type-card text-[#10122F] dark:text-white">
            {isFull ? "Reset All Learning Progress?" : "Reset Dashboard Analytics?"}
          </h3>
        </div>
        <p className="mt-2.5 text-[13px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
          {isFull
            ? "Are you sure you want to reset ALL locally stored learning progress? This removes your dashboard analytics, Phase 3 & 4 lab attempt histories, Mock Exam history, Company Case quiz scores, and Saved Roles. This action cannot be undone."
            : "This will clear only dashboard analytics (display name, dashboard activity feed, badge history, and chart preferences). Your Phase 3 & 4 Lab scores and Saved Career Roles remain preserved."}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-[#080B35]/12 px-5 py-2 text-[12px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-full bg-rose-600 px-5 py-2 text-[12px] font-bold text-white hover:bg-rose-700"
          >
            Confirm Reset
          </button>
        </div>
      </div>
    </div>
  );
}
