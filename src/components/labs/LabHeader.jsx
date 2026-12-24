import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import DifficultySelector from "./DifficultySelector";
import { getDeptTheme } from "../../utils/theme";
import { getSourceMeta } from "../../utils/dataHelpers";

export default function LabHeader({
  lab,
  department,
  difficulty,
  onDifficultyChange,
  diffStats,
  latestResult,
  prevLab,
  nextLab,
  onRequestReset,
  onToggleInstructions
}) {
  const theme = getDeptTheme(department?.accent);
  const srcMeta = getSourceMeta(lab.sourceLabel);

  return (
    <div className="corp-bento-ice p-4 sm:p-6 lg:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/labs"
            className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#080B35]/12 bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#10122F] transition hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Labs
          </Link>
          <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-bold ${theme.badge}`}>
            {department?.name || lab.deptId}
          </span>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${srcMeta.badgeClass}`}>
            {srcMeta.text}
          </span>
          {lab.estimatedMinutes && (
            <span className="text-[12px] font-medium text-[#626879] dark:text-[#D4D7E5]">
              ~{lab.estimatedMinutes} mins
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {prevLab && (
            <Link
              to={`/labs/${prevLab.id}`}
              className="inline-flex items-center gap-1 rounded-full border border-[#080B35]/12 bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </Link>
          )}
          {nextLab && (
            <Link
              to={`/labs/${nextLab.id}`}
              className="inline-flex items-center gap-1 rounded-full border border-[#080B35]/12 bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          )}
          <button
            type="button"
            onClick={onToggleInstructions}
            className="min-h-[38px] rounded-full border border-[#080B35]/12 bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white lg:hidden"
          >
            View Instructions
          </button>
          <button
            type="button"
            onClick={onRequestReset}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-[12px] font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Lab
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-page text-[#10122F] dark:text-white">
            {lab.title}
          </h1>
          <p className="mt-1.5 max-w-3xl text-[14px] text-[#626879] dark:text-[#D4D7E5]">
            {lab.shortDescription}
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <DifficultySelector difficulty={difficulty} onChange={onDifficultyChange} />
          <div className="flex flex-wrap gap-3 text-[12px] text-[#626879] dark:text-[#D4D7E5]">
            <span>
              Best ({difficulty}):{" "}
              <strong className="tabular-nums text-[#10122F] dark:text-white">
                {diffStats ? `${diffStats.bestScore}/100` : "--"}
              </strong>
            </span>
            <span>
              Latest:{" "}
              <strong className="tabular-nums text-[#7957F5] dark:text-[#15D4D9]">
                {latestResult ? `${latestResult.finalScore}/100` : diffStats ? `${diffStats.latestScore}/100` : "--"}
              </strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
