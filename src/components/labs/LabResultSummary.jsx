import React from "react";
import { Link } from "react-router-dom";
import { RotateCcw } from "lucide-react";

export default function LabResultSummary({ result, difficulty, timeTakenSec, summaryNote, onRetry }) {
  if (!result) return null;

  return (
    <div className="rounded-2xl border border-[#080B35]/15 bg-[#F7F8FC] p-5 dark:border-[#15D4D9]/35 dark:bg-[#171D58]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-[16px] font-extrabold text-[#10122F] dark:text-white">
            Attempt Evaluated — {result.rating} ({result.finalScore}/100)
          </h3>
          <p className="mt-0.5 text-[12px] text-[#10122F] dark:text-white">
            Difficulty: <strong className="uppercase">{difficulty}</strong> &bull; Accuracy:{" "}
            <strong>{result.accuracyPct}%</strong> &bull; Correct: <strong>{result.correctCount}</strong> / Incorrect:{" "}
            <strong>{result.incorrectCount}</strong> &bull; Hint Penalty: <strong>-{result.hintPenalty} pts</strong> &bull; Time:{" "}
            <strong>{timeTakenSec}s</strong>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1A7DF0] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#7957F5]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry Exercise
            </button>
          )}
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#080B35]/15 bg-white px-4 py-2 text-[12px] font-semibold text-[#7957F5] hover:bg-[#F3F4F8] dark:border-[#15D4D9]/35 dark:bg-[#111648] dark:text-[#15D4D9]"
          >
            View Dashboard
          </Link>
        </div>
      </div>
      {summaryNote && (
        <p className="mt-3 border-t border-[#080B35]/15 pt-2.5 text-[13px] leading-relaxed text-[#10122F] dark:text-white">
          <strong>Learning Summary:</strong> {summaryNote}
        </p>
      )}
    </div>
  );
}
