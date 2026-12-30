import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, KeyRound, RotateCcw, Search } from "lucide-react";
import labsData from "../data/labs.json";
import departments from "../data/departments.json";
import { getDeptTheme } from "../utils/theme";
import { loadAllLabProgress, resetAllLabProgress } from "../utils/labProgress";
import ConfirmResetModal from "../components/labs/ConfirmResetModal";

const ACTIVE_LAB_IDS = new Set(labsData.map((l) => l.id));

export default function LabsIndex() {
  const [filterDept, setFilterDept] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [diffFilter, setDiffFilter] = useState("all");
  const [allProgress, setAllProgress] = useState(() => loadAllLabProgress());
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  const deptMap = useMemo(() => {
    const map = {};
    departments.forEach((d) => {
      map[d.id] = d;
    });
    return map;
  }, []);

  const stats = useMemo(() => {
    let completedCount = 0;
    let totalAttempts = 0;
    const bestScores = [];
    ACTIVE_LAB_IDS.forEach((id) => {
      const p = allProgress[id];
      if (!p || !p.byDifficulty) return;
      const diffs = Object.values(p.byDifficulty);
      if (diffs.length > 0) {
        completedCount += 1;
        const maxBest = Math.max(...diffs.map((d) => Number(d.bestScore) || 0));
        bestScores.push(maxBest);
        diffs.forEach((d) => {
          totalAttempts += Number(d.attempts) || 0;
        });
      }
    });
    const avgBest =
      bestScores.length > 0
        ? Math.round(bestScores.reduce((s, v) => s + v, 0) / bestScores.length)
        : null;
    return { completedCount, totalAttempts, avgBest };
  }, [allProgress]);

  const filteredLabs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return labsData.filter((l) => {
      if (filterDept !== "all" && l.deptId !== filterDept) return false;
      if (diffFilter !== "all" && !(l.difficultyTiers || []).includes(diffFilter)) return false;
      if (q) {
        const hay = `${l.title} ${l.shortDescription} ${deptMap[l.deptId]?.name || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [filterDept, diffFilter, searchQuery, deptMap]);

  const handleConfirmResetAll = () => {
    resetAllLabProgress();
    setAllProgress({});
    setConfirmResetAll(false);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
      {/* Reference-Matched 4-Card Asymmetric Bento Showcase for All Labs */}
      <div className="grid gap-5 lg:grid-cols-3 lg:grid-rows-2">
        {/* Top-Left Wide Bento Hero (2 cols) */}
        <div className="corp-bento-ice flex min-w-0 flex-col justify-between p-5 sm:p-8 lg:col-span-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-white/90 px-3.5 py-1 text-[12px] font-bold text-[#7957F5] shadow-sm dark:bg-[#111648] dark:text-[#15D4D9]">
                All {labsData.length} Practice Laboratories
              </span>
              <Link
                to="/syllabus/labs"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1A7DF0] px-3.5 py-1 text-[12px] font-bold text-white shadow-sm transition hover:bg-[#7957F5]"
              >
                <KeyRound className="h-3.5 w-3.5" />
                3-Tier Syllabus Labs
              </Link>
            </div>
            <h1 className="type-page mt-3 text-[#10122F] dark:text-white">
              B.Com Practical Simulation Labs
            </h1>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
              Practise double-entry ledgers, GST &amp; income tax computations, company ratios, loan underwriting, ERP workflows, government mock exams, and 3-statement financial modeling.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative w-full sm:min-w-[220px] sm:max-w-sm sm:flex-1">
              <label htmlFor="labs-catalogue-search" className="sr-only">
                Search practice labs
              </label>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#626879]" />
              <input
                id="labs-catalogue-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search labs by title or topic..."
                className="w-full rounded-full border border-[#080B35]/12 bg-white py-2.5 pl-10 pr-4 text-[13px] text-[#10122F] focus:border-[#15D4D9] focus:outline-none dark:border-white/15 dark:bg-[#111648] dark:text-white"
              />
            </div>

            <select
              id="labs-diff-filter"
              aria-label="Filter by difficulty tier"
              value={diffFilter}
              onChange={(e) => setDiffFilter(e.target.value)}
              className="rounded-full border border-[#080B35]/12 bg-white px-4 py-2.5 text-[12.5px] font-semibold text-[#10122F] focus:border-[#15D4D9] focus:outline-none dark:border-white/15 dark:bg-[#111648] dark:text-white"
            >
              <option value="all">All Tiers</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>

            <button
              type="button"
              onClick={() => setConfirmResetAll(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-2.5 text-[12px] font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset All
            </button>
          </div>
        </div>

        {/* Right Tall Bento Card (row-span-2) — Flagship Tracks & Quick Launch */}
        <div className="corp-card corp-card-hover flex flex-col justify-between p-7 sm:p-8 lg:row-span-2">
          <div>
            <h2 className="font-display text-[26px] font-extrabold leading-tight text-[#10122F] dark:text-white">
              5 Lab Tracks
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
              Every track pairs real B.Com coursework with instant deterministic validation and step-by-step hints.
            </p>

            {/* Stacked Track Circles */}
            <div className="mt-5 flex items-center -space-x-2.5">
              {[
                { label: "AC", bg: "bg-[#7957F5] text-white" },
                { label: "BK", bg: "bg-[#D92BEA] text-white" },
                { label: "CP", bg: "bg-[#F04450] text-white" },
                { label: "GV", bg: "bg-[#F4EC00] text-[#080B35]" },
                { label: "TC", bg: "bg-[#15D4D9] text-[#080B35]" }
              ].map((t) => (
                <span
                  key={t.label}
                  className={`grid h-10 w-10 place-items-center rounded-full text-[11px] font-extrabold ring-2 ring-white dark:ring-[#111648] ${t.bg}`}
                >
                  {t.label}
                </span>
              ))}
              <span className="pl-4 text-[12px] font-semibold text-[#626879] dark:text-[#D4D7E5]">
                {labsData.length} Labs
              </span>
            </div>
          </div>

          <div className="mt-6 space-y-2.5 rounded-2xl bg-gradient-to-br from-[#C9F77B]/35 via-[#7BF2C0]/25 to-[#15D4D9]/30 p-4 dark:from-[#080B35] dark:to-[#171D58]">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#7957F5] dark:text-[#15D4D9]">
              Flagship Launchers
            </p>
            {[
              { title: "Journal & T-Ledger Lab", to: "/labs/accounting-journal-ledger" },
              { title: "GST & Income Tax Workbench", to: "/labs/accounting-tax-workbench" },
              { title: "Timed Govt Mock Exam Room", to: "/labs/mock-exam" },
              { title: "3-Statement Financial Model", to: "/labs/tech-three-statement-model" }
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center justify-between rounded-xl bg-white/95 px-3.5 py-2.5 text-[12.5px] font-bold text-[#10122F] shadow-sm transition hover:text-[#7957F5] dark:bg-[#111648] dark:text-white dark:hover:text-[#FFFFFF]"
              >
                <span className="truncate">{item.title}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#7957F5]" />
              </Link>
            ))}
          </div>
        </div>

        {/* Bottom-Left Bento Card — Workflows & Guidance */}
        <div className="corp-card corp-card-hover flex flex-col justify-between p-7">
          <div>
            <h2 className="font-display text-[22px] font-extrabold text-[#10122F] dark:text-white">
              Guided Workflows
            </h2>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
              Switch seamlessly across Easy, Medium, and Hard modes with transparent scoring.
            </p>
          </div>
          <div className="mt-4 flex items-center justify-between rounded-2xl border border-[#080B35]/12 bg-[#F7F8FC] p-4 dark:border-white/15 dark:bg-[#080B35]">
            <div>
              <span className="block text-[11px] font-semibold text-[#626879] dark:text-[#D4D7E5]">Labs Attempted</span>
              <strong className="font-display text-2xl font-extrabold tabular-nums text-[#10122F] dark:text-white">
                {stats.completedCount} / {ACTIVE_LAB_IDS.size}
              </strong>
            </div>
            <Link
              to="/dashboard"
              className="rounded-full bg-[#1A7DF0] px-4 py-2 text-[12px] font-semibold text-white transition hover:bg-[#7957F5]"
            >
              Dashboard
            </Link>
          </div>
        </div>

        {/* Bottom-Middle Vivid Sapphire Bento Card — Tilted Telemetry Card */}
        <div className="corp-bento-sapphire corp-card-hover relative flex flex-col justify-between overflow-hidden p-7">
          <div>
            <h2 className="font-display text-[22px] font-extrabold text-white">
              Score Tracking
            </h2>
            <p className="mt-1.5 text-[13.5px] text-[#FFFFFF]/90">
              Real-time best &amp; latest scores saved locally per difficulty tier.
            </p>
          </div>

          <div className="mt-5 translate-y-2 -rotate-2 rounded-2xl border-4 border-[#15D4D9] bg-white p-4 text-[#10122F] shadow-2xl transition duration-300 hover:rotate-0">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block text-[10px] font-semibold text-[#626879]">Avg Best Score</span>
                <strong className="font-display text-xl font-extrabold tabular-nums text-[#7957F5]">
                  {stats.avgBest !== null ? `${stats.avgBest}%` : "--"}
                </strong>
              </div>
              <div>
                <span className="block text-[10px] font-semibold text-[#626879]">Attempts</span>
                <strong className="font-display text-xl font-extrabold tabular-nums text-[#7957F5]">
                  {stats.totalAttempts}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Department Filter Pills */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter labs by department">
        {[
          { id: "all", label: `All Labs (${labsData.length})` },
          { id: "accounting", label: `Accounting & Finance (${labsData.filter((l) => l.deptId === "accounting").length})` },
          { id: "banking", label: `Banking & Insurance (${labsData.filter((l) => l.deptId === "banking").length})` },
          { id: "corporate", label: `Corporate & Management (${labsData.filter((l) => l.deptId === "corporate").length})` },
          { id: "government", label: `Government Sector (${labsData.filter((l) => l.deptId === "government").length})` },
          { id: "tech", label: `Technology & Modern Roles (${labsData.filter((l) => l.deptId === "tech").length})` }
        ].map((tab) => {
          const active = filterDept === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilterDept(tab.id)}
              className={`rounded-full px-4 py-2 text-[12px] font-semibold transition ${
                active
                  ? "bg-[#1A7DF0] text-white shadow-sm"
                  : "border border-[#080B35]/12 bg-white text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white dark:hover:bg-[#171D58]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* All Labs Bento Grid (Clean Reference Cards without boxy border-t-4) */}
      {filteredLabs.length > 0 ? (
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filteredLabs.map((lab, idx) => {
          const dept = deptMap[lab.deptId];
          const theme = getDeptTheme(dept?.accent);
          const isReady = ACTIVE_LAB_IDS.has(lab.id);
          const prog = allProgress[lab.id];
          const diffEntries = ["easy", "medium", "hard"].map((tier) => ({
            tier,
            stat: prog?.byDifficulty?.[tier] || null
          }));
          const bestOverall = diffEntries.reduce((mx, d) => Math.max(mx, d.stat?.bestScore ?? -1), -1);

          // Alternate bright EdTech surface blocks for rhythm
          const cardSurface =
            idx % 5 === 0
              ? "corp-bento-ice"
              : idx % 5 === 2
              ? "corp-bento-teal"
              : idx % 5 === 4
              ? "ed-block-lime"
              : "corp-card";

          return (
            <div
              key={lab.id}
              className={`${cardSurface} corp-card-hover flex flex-col justify-between p-6 sm:p-7`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${theme.badge}`}>
                    <span className={`h-2 w-2 rounded-full ${theme.dot}`} />
                    {dept?.shortName || lab.deptId}
                  </span>
                  <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11.5px] font-semibold tabular-nums text-[#626879] dark:bg-[#080B35] dark:text-[#D4D7E5]">
                    ~{lab.estimatedMinutes || 15} mins
                  </span>
                </div>

                <h2 className="mt-4 font-display text-[20px] font-extrabold leading-snug text-[#10122F] dark:text-white">
                  {lab.title}
                </h2>
                <p className="mt-2 text-[14px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
                  {lab.shortDescription}
                </p>

                {isReady && (
                  <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-[#080B35]/15 bg-white/90 p-3 text-center shadow-sm dark:border-white/15 dark:bg-[#080B35]">
                    {diffEntries.map(({ tier, stat }) => (
                      <div key={tier}>
                        <p className="text-[10px] font-bold uppercase text-[#626879] dark:text-[#D4D7E5]">
                          {tier}
                        </p>
                        <p className="mt-0.5 text-[12.5px] font-extrabold tabular-nums text-[#10122F] dark:text-white">
                          {stat ? `${stat.bestScore}/100` : "—"}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 pt-2">
                <div className="text-[12px] text-[#626879] dark:text-[#D4D7E5]">
                  {bestOverall >= 0 ? (
                    <span className="font-bold text-[#7957F5] dark:text-[#15D4D9]">Best: {bestOverall}%</span>
                  ) : (
                    <span>3 Tiers</span>
                  )}
                </div>

                <Link
                  to={`/labs/${lab.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1A7DF0] px-4 py-2 text-[12px] font-semibold text-white transition hover:bg-[#7957F5] dark:bg-[#1A7DF0]"
                >
                  Launch Lab
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
      ) : (
        <div className="corp-card p-10 text-center">
          <p className="text-[14px] font-semibold text-[#10122F] dark:text-white">
            No practice labs matched your search or filters.
          </p>
          <p className="mt-1 text-[13px] text-[#626879] dark:text-[#D4D7E5]">
            Try clearing your search term, switching difficulty tier, or selecting All Labs.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterDept("all");
              setSearchQuery("");
              setDiffFilter("all");
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#1A7DF0] px-5 py-2.5 text-[12.5px] font-bold text-white transition hover:bg-[#7957F5]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Filters
          </button>
        </div>
      )}

      <ConfirmResetModal
        open={confirmResetAll}
        onConfirm={handleConfirmResetAll}
        onCancel={() => setConfirmResetAll(false)}
      />
    </div>
  );
}
