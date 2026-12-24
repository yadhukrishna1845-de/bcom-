import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";
import labsData from "../data/labs.json";
import rolesData from "../data/roles.json";
import badgeDefinitions from "../data/achievementDefinitions.json";
import { loadAllLabProgress } from "../utils/labProgress";
import { loadExamHistory } from "../utils/examPersistence";
import {
  getDashboardData,
  isStorageAvailable,
  resetAllLearningProgress,
  resetDashboardAnalytics,
  syncUnlockedAchievements,
  updateDashboardPreferences,
  updateStudentProfile
} from "../services/dashboardStorage";
import { calculateOverallProgress } from "../utils/dashboard/calculateProgress";
import { calculateAverageScore, collectValidScoreRecords } from "../utils/dashboard/calculateAverageScore";
import { calculateDepartmentStrength } from "../utils/dashboard/calculateDepartmentStrength";
import { calculateWeakTopics } from "../utils/dashboard/calculateWeakTopics";
import { calculateLearningStreak } from "../utils/dashboard/calculateLearningStreak";
import { generateCareerRecommendations, selectNextRecommendedLab } from "../utils/dashboard/generateRecommendations";
import { evaluateAchievements } from "../utils/dashboard/calculateAchievements";
import { formatActivityDate } from "../utils/dashboard/formatActivityDate";
import SummaryKPICards from "../components/dashboard/SummaryKPICards";
import ScoreTrendChart from "../components/dashboard/ScoreTrendChart";
import DepartmentStrengthChart from "../components/dashboard/DepartmentStrengthChart";
import RecommendedPath from "../components/dashboard/RecommendedPath";
import NextRecommendedLab from "../components/dashboard/NextRecommendedLab";
import SavedRoles from "../components/dashboard/SavedRoles";
import WeakTopics from "../components/dashboard/WeakTopics";
import RecentActivity from "../components/dashboard/RecentActivity";
import AchievementBadges from "../components/dashboard/AchievementBadges";
import DashboardSettings from "../components/dashboard/DashboardSettings";
import ResetDashboardDialog from "../components/dashboard/ResetDashboardDialog";

function loadCompanyCaseMap() {
  try {
    return JSON.parse(localStorage.getItem("bcom_company_case_progress_v1") || "{}");
  } catch {
    return {};
  }
}

export default function DashboardPage() {
  const { state, auth, syncStatus, hydrateFromBackend, toggleSaveRole, resetProgress } = useApp();
  const [dashboardData, setDashboardData] = useState(() => getDashboardData());
  const [labProgressMap, setLabProgressMap] = useState(() => loadAllLabProgress());
  const [examHistory, setExamHistory] = useState(() => loadExamHistory());
  const [companyCaseMap, setCompanyCaseMap] = useState(() => loadCompanyCaseMap());
  const [activeTab, setActiveTab] = useState("overview");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [resetDialog, setResetDialog] = useState({ open: false, mode: "analytics" });
  const [resetToast, setResetToast] = useState("");
  const [justUnlockedNames, setJustUnlockedNames] = useState([]);

  const refreshFromStorage = () => {
    setDashboardData(getDashboardData());
    setLabProgressMap(loadAllLabProgress());
    setExamHistory(loadExamHistory());
    setCompanyCaseMap(loadCompanyCaseMap());
  };

  useEffect(() => {
    const onStorage = () => refreshFromStorage();
    window.addEventListener("storage", onStorage);
    window.addEventListener("commercia:storage-synced", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("commercia:storage-synced", onStorage);
    };
  }, []);

  useEffect(() => {
    if (auth?.isAuthenticated) {
      hydrateFromBackend();
    }
  }, [auth?.isAuthenticated, hydrateFromBackend]);

  const storageOk = isStorageAvailable();

  const scoreRecords = useMemo(
    () => collectValidScoreRecords({ allLabs: labsData, labProgressMap, examHistory }),
    [labProgressMap, examHistory]
  );

  const progressStats = useMemo(
    () =>
      calculateOverallProgress({
        allLabs: labsData,
        labProgressMap,
        companyCaseMap,
        careerFinderDone: Boolean(dashboardData.careerFinderResult)
      }),
    [labProgressMap, companyCaseMap, dashboardData.careerFinderResult]
  );

  const scoreStats = useMemo(() => calculateAverageScore(scoreRecords), [scoreRecords]);

  const streakStats = useMemo(() => {
    const activityDates = [
      ...dashboardData.activities.map((a) => a.timestamp),
      ...scoreRecords.map((r) => r.dateIso)
    ];
    return calculateLearningStreak(activityDates);
  }, [dashboardData.activities, scoreRecords]);

  const strengthReport = useMemo(
    () => calculateDepartmentStrength(scoreRecords, labsData),
    [scoreRecords]
  );

  const weakTopics = useMemo(
    () => calculateWeakTopics({ scoreRecords, allLabs: labsData, labProgressMap }),
    [scoreRecords, labProgressMap]
  );

  const recommendations = useMemo(
    () =>
      generateCareerRecommendations({
        roles: rolesData,
        allLabs: labsData,
        departmentStrength: strengthReport.departments,
        completedLabIds: progressStats.completedLabIds,
        savedRoleIds: state.savedRoleIds,
        careerFinderResult: dashboardData.careerFinderResult
      }),
    [strengthReport.departments, progressStats.completedLabIds, state.savedRoleIds, dashboardData.careerFinderResult]
  );

  const nextLabInfo = useMemo(
    () =>
      selectNextRecommendedLab({
        allLabs: labsData,
        completedLabIds: progressStats.completedLabIds,
        weakTopics,
        recommendations,
        labProgressMap
      }),
    [progressStats.completedLabIds, weakTopics, recommendations, labProgressMap]
  );

  const badgeReport = useMemo(
    () =>
      evaluateAchievements({
        definitions: badgeDefinitions,
        scoreRecords,
        completedLabIds: progressStats.completedLabIds,
        savedRoleIds: state.savedRoleIds,
        careerFinderDone: Boolean(dashboardData.careerFinderResult),
        activities: dashboardData.activities,
        streak: streakStats,
        storedBadges: dashboardData.achievements
      }),
    [
      scoreRecords,
      progressStats.completedLabIds,
      state.savedRoleIds,
      dashboardData.careerFinderResult,
      dashboardData.activities,
      streakStats,
      dashboardData.achievements
    ]
  );

  useEffect(() => {
    if (badgeReport.newlyUnlocked.length > 0) {
      const added = syncUnlockedAchievements(badgeReport.newlyUnlocked);
      if (added.length > 0) {
        const names = added
          .map((a) => badgeDefinitions.find((d) => d.id === a.id)?.name)
          .filter(Boolean);
        setJustUnlockedNames(names);
        setDashboardData(getDashboardData());
      }
    }
  }, [badgeReport.newlyUnlocked]);

  const savedRolesList = useMemo(
    () => state.savedRoleIds.map((id) => rolesData.find((r) => r.id === id)).filter(Boolean),
    [state.savedRoleIds]
  );

  const careerReadinessPct = useMemo(() => {
    if (progressStats.completedUnits === 0 && state.savedRoleIds.length === 0) return null;
    const avg = scoreStats.averageScore ?? 50;
    const val = Math.round(progressStats.overallPct * 0.5 + avg * 0.5);
    return Math.min(100, val);
  }, [progressStats, state.savedRoleIds.length, scoreStats.averageScore]);

  const latestBadge = badgeReport.badges.find((b) => b.unlocked);
  const displayName = dashboardData.profile?.displayName || "Student";
  const levelLabel =
    badgeReport.earnedCount >= 10
      ? "Senior Analyst Scholar"
      : badgeReport.earnedCount >= 4
      ? "Intermediate Learner"
      : "Foundation Explorer";

  const isBrandNewUser =
    progressStats.labsAttempted === 0 &&
    savedRolesList.length === 0 &&
    dashboardData.activities.length === 0;

  const handleConfirmReset = () => {
    if (resetDialog.mode === "all") {
      const clean = resetAllLearningProgress();
      resetProgress();
      setDashboardData(clean);
      setLabProgressMap({});
      setExamHistory([]);
      setCompanyCaseMap({});
      setResetToast("All learning progress, lab scores, saved roles, and dashboard analytics have been cleared.");
    } else {
      const clean = resetDashboardAnalytics();
      setDashboardData(clean);
      setResetToast("Dashboard analytics, display name, and achievement log have been reset.");
    }
    setJustUnlockedNames([]);
    setResetDialog({ open: false, mode: "analytics" });
    setTimeout(() => setResetToast(""), 4000);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      {!storageOk && (
        <div className="rounded-xl border border-[#080B35]/15 bg-[#F7F8FC] px-4 py-3 text-[12px] font-medium text-[#7957F5]">
          Browser storage is unavailable. Your dashboard may not retain progress after you close or refresh this page.
        </div>
      )}

      {resetToast && (
        <div className="rounded-xl border border-[#080B35]/15 bg-[#F7F8FC] px-4 py-3 text-[12px] font-bold text-[#7957F5] dark:border-[#15D4D9]/35 dark:bg-[#171D58] dark:text-[#15D4D9]">
          {resetToast}
        </div>
      )}

      {justUnlockedNames.length > 0 && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#080B35]/15 bg-[#F7F8FC] px-4 py-3 text-[12px] font-bold text-[#7957F5] dark:border-[#15D4D9]/35 dark:bg-[#171D58] dark:text-[#D4D7E5]">
          <span>
            New Achievement Unlocked: {justUnlockedNames.join(", ")}!
          </span>
          <button type="button" onClick={() => setJustUnlockedNames([])} className="underline">Dismiss</button>
        </div>
      )}

      {/* Welcome & Student Overview — Asymmetric Bento Header */}
      {dashboardData.preferences?.showWelcomeMessage !== false && (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="corp-bento-ice flex min-w-0 flex-col justify-between p-5 sm:p-8 lg:col-span-2">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center rounded-full bg-white/90 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#7957F5] shadow-sm dark:bg-[#111648] dark:text-[#D4D7E5]">
                  {levelLabel}
                </span>
                <span className="text-[12px] font-semibold text-[#626879] dark:text-[#D4D7E5]">
                  Campus to Corporate 4.0 &bull; Learning Overview
                </span>
                {auth?.isAuthenticated ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7BF2C0]/45 px-3 py-1 text-[11px] font-bold text-[#080B35] dark:bg-[#171D58] dark:text-[#7BF2C0]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0F9D8A]" />
                    {syncStatus === "syncing" ? "Syncing SQLite..." : "SQLite Database Synced"}
                  </span>
                ) : (
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#080B35]/15 bg-white px-3 py-1 text-[11px] font-bold text-[#626879] hover:text-[#1A7DF0] dark:border-white/15 dark:bg-[#111648] dark:text-[#D4D7E5]"
                  >
                    Local Guest Mode &mdash; Sign in to save
                  </Link>
                )}
              </div>
              <h1 className="type-page mt-3 text-[#10122F] dark:text-white">
                Welcome back, {displayName}!
              </h1>
              <p className="mt-1.5 max-w-2xl text-[15px] text-[#626879] dark:text-[#D4D7E5]">
                {isBrandNewUser
                  ? "Start exploring COMMERCIA. Scores, achievements, saved roles, and tailored lab recommendations appear automatically as you complete activities."
                  : "Continue building your commerce, finance, and corporate readiness skills."}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5 sm:mt-6">
              <Link to="/labs" className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#1A7DF0] px-5 py-2.5 text-[12px] font-bold text-white transition hover:bg-[#7957F5]">
                Explore Labs
              </Link>
              <Link to="/career-finder" className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#080B35]/12 bg-white px-5 py-2.5 text-[12px] font-bold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white">
                Career Finder
              </Link>
            </div>
          </div>

          <div className="corp-bento-sapphire flex min-w-0 flex-col justify-between p-5 sm:p-7">
            <div>
              <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-white">
                Readiness Snapshot
              </span>
              <p className="mt-3 font-display text-3xl font-extrabold tabular-nums text-white">
                {careerReadinessPct !== null ? `${careerReadinessPct}%` : `${progressStats.overallPct}%`}
              </p>
              <p className="mt-1 text-[12px] text-[#FFFFFF]/90">
                {careerReadinessPct !== null ? "Portal Career Readiness Indicator" : "Overall Portal Completion"}
              </p>
            </div>
            <div className="mt-4 rounded-2xl bg-white/15 px-4 py-3 text-[12px] text-white backdrop-blur-sm">
              <p>Last active: <strong>{dashboardData.lastActiveAt ? formatActivityDate(dashboardData.lastActiveAt) : "Today"}</strong></p>
              <p className="mt-0.5 text-[11px] text-[#FFFFFF]/80">
                {auth?.isAuthenticated
                  ? "SQLite Database + LocalStorage Sync"
                  : "Browser-Only Persistence (LocalStorage)"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Summary KPI Cards */}
      <SummaryKPICards
        progressStats={progressStats}
        scoreStats={scoreStats}
        streakStats={streakStats}
        earnedBadgesCount={badgeReport.earnedCount}
        totalBadgesCount={badgeReport.totalCount}
        latestBadgeName={latestBadge?.name || null}
        careerReadinessPct={careerReadinessPct}
      />

      {/* Dashboard Navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0" role="tablist">
        {[
          { id: "overview", label: "Performance & Charts" },
          { id: "career", label: `Career Path & Saved (${savedRolesList.length})` },
          { id: "badges", label: `Achievements (${badgeReport.earnedCount}/${badgeReport.totalCount}) & Activity` },
          { id: "settings", label: "Settings & Reset Data" }
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            onClick={() => setActiveTab(t.id)}
            className={`min-h-[42px] shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-[12px] font-bold transition ${
              activeTab === t.id
                ? "bg-[#1A7DF0] text-white shadow-sm"
                : "border border-[#080B35]/12 bg-white text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-5 lg:grid-cols-2">
            <ScoreTrendChart
              scoreRecords={scoreRecords}
              dateRange={dashboardData.preferences?.selectedDateRange || "all"}
              category={categoryFilter}
              onDateRangeChange={(range) =>
                setDashboardData(updateDashboardPreferences({ selectedDateRange: range }))
              }
              onCategoryChange={setCategoryFilter}
            />
            <DepartmentStrengthChart strengthReport={strengthReport} />
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <NextRecommendedLab nextLabInfo={nextLabInfo} />
            </div>
            <div className="lg:col-span-7">
              <WeakTopics weakTopics={weakTopics} />
            </div>
          </div>
        </div>
      )}

      {activeTab === "career" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <RecommendedPath recommendations={recommendations} />
          </div>
          <div className="lg:col-span-5">
            <SavedRoles savedRoles={savedRolesList} onRemoveRole={toggleSaveRole} />
          </div>
        </div>
      )}

      {activeTab === "badges" && (
        <div className="space-y-6">
          <AchievementBadges
            badges={badgeReport.badges}
            earnedCount={badgeReport.earnedCount}
            totalCount={badgeReport.totalCount}
          />
          <RecentActivity activities={dashboardData.activities} />
        </div>
      )}

      {activeTab === "settings" && (
        <DashboardSettings
          dashboardData={dashboardData}
          storageAvailable={storageOk}
          onSaveProfile={(name) => setDashboardData(updateStudentProfile({ displayName: name }))}
          onUpdatePreferences={(prefs) => setDashboardData(updateDashboardPreferences(prefs))}
          onRequestResetAnalytics={() => setResetDialog({ open: true, mode: "analytics" })}
          onRequestResetAll={() => setResetDialog({ open: true, mode: "all" })}
        />
      )}

      <ResetDashboardDialog
        open={resetDialog.open}
        mode={resetDialog.mode}
        onConfirm={handleConfirmReset}
        onCancel={() => setResetDialog((d) => ({ ...d, open: false }))}
      />
    </div>
  );
}
