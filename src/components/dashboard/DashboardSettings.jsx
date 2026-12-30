import React, { useState } from "react";
import { RotateCcw } from "lucide-react";

export default function DashboardSettings({
  dashboardData,
  storageAvailable,
  onSaveProfile,
  onUpdatePreferences,
  onRequestResetAnalytics,
  onRequestResetAll
}) {
  const [nameInput, setNameInput] = useState(dashboardData.profile?.displayName || "");
  const [savedNotice, setSavedNotice] = useState("");

  const handleSaveName = (e) => {
    e.preventDefault();
    onSaveProfile(nameInput);
    setSavedNotice("Display name updated locally in this browser.");
    setTimeout(() => setSavedNotice(""), 2500);
  };

  return (
    <div className="space-y-5 text-[13px]">
      {/* Preferences & Profile */}
      <div className="corp-card space-y-5 p-5 sm:p-6">
        <h3 className="type-card text-[#10122F] dark:text-white">Dashboard Profile &amp; Preferences</h3>

        <form onSubmit={handleSaveName} className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="w-full sm:min-w-[200px] sm:flex-1">
            <label htmlFor="dash-display-name" className="mb-1.5 block text-[12px] font-bold text-[#10122F] dark:text-white">
              Student Display Name (Optional)
            </label>
            <input
              id="dash-display-name"
              type="text"
              maxLength={50}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="e.g. Yadhukrishna"
              className="corp-input w-full px-3 py-2 text-[13px]"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] w-full rounded-full bg-[#1A7DF0] px-5 py-2 text-[12px] font-bold text-white transition hover:bg-[#7957F5] sm:w-auto"
          >
            Save Name
          </button>
        </form>
        {savedNotice && <p className="font-semibold text-[#7957F5] dark:text-[#15D4D9]">{savedNotice}</p>}

        <div className="grid gap-4 border-t border-[#080B35]/12 pt-4 dark:border-white/15 sm:grid-cols-2">
          <div>
            <label htmlFor="dash-pref-range" className="mb-1.5 block text-[12px] font-bold text-[#10122F] dark:text-white">
              Default Chart Date Range
            </label>
            <select
              id="dash-pref-range"
              value={dashboardData.preferences?.selectedDateRange || "all"}
              onChange={(e) => onUpdatePreferences({ selectedDateRange: e.target.value })}
              className="corp-input w-full px-3 py-2 text-[13px]"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="all">All time</option>
            </select>
          </div>
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 pt-1 font-semibold text-[#10122F] dark:text-white sm:pt-6">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#7957F5]"
              checked={dashboardData.preferences?.showWelcomeMessage !== false}
              onChange={(e) => onUpdatePreferences({ showWelcomeMessage: e.target.checked })}
            />
            Show personalized welcome banner on top
          </label>
        </div>
      </div>

      {/* Browser-Only Privacy Notice & Reset Controls */}
      <div className="space-y-3 rounded-2xl border border-[#080B35]/15 bg-[#F7F8FC] p-6 dark:border-[#15D4D9]/35 dark:bg-[#171D58]">
        <div className="font-bold text-[#7957F5] dark:text-[#D4D7E5]">
          Browser-Only Storage Notice ({storageAvailable ? "LocalStorage Active" : "Session Fallback Active"})
        </div>
        <p className="leading-relaxed text-[#7957F5] dark:text-[#D4D7E5]">
          Your dashboard progress, saved roles, activity history, and achievements are stored locally in this browser using LocalStorage (
          <code className="rounded bg-white/70 px-1 py-0.5 font-mono text-[11px] dark:bg-[#080B35]">bcom_portal_dashboard_v1</code>,{" "}
          <code className="rounded bg-white/70 px-1 py-0.5 font-mono text-[11px] dark:bg-[#080B35]">bcom_career_lab_progress_v1</code>,{" "}
          <code className="rounded bg-white/70 px-1 py-0.5 font-mono text-[11px] dark:bg-[#080B35]">bcom_career_lab_state_v1</code>
          ). Sign in on the Login page to sync progress with the SQLite database; in Guest Mode, clearing browser data may remove local progress.
        </p>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={onRequestResetAnalytics}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#080B35]/12 bg-white px-4 py-2 text-[12px] font-bold text-[#7957F5] hover:bg-[#F3F4F8] dark:border-[#15D4D9]/35 dark:bg-[#111648] dark:text-[#D4D7E5]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Dashboard Analytics
          </button>
          <button
            type="button"
            onClick={onRequestResetAll}
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-rose-600 px-4 py-2 text-[12px] font-bold text-white hover:bg-rose-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset All Learning Progress
          </button>
        </div>
      </div>
    </div>
  );
}
