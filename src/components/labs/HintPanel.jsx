import React from "react";
import { DEFAULT_HINT_PENALTIES, calculateHintPenalty } from "../../utils/labScoring";

export default function HintPanel({ hints = [], unlockedCount, onUnlockHint }) {
  const maxHints = Math.min(3, hints.length);
  const totalPenalty = calculateHintPenalty(unlockedCount);
  const nextPenalty = unlockedCount < maxHints ? DEFAULT_HINT_PENALTIES[unlockedCount] : 0;

  return (
    <div className="corp-card p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[14px] font-bold text-[#10122F] dark:text-white">
          Hints ({unlockedCount}/{maxHints})
        </h3>
        <span className="text-[11px] font-bold text-[#7957F5] dark:text-[#D4D7E5]">
          Penalty: -{totalPenalty} pts
        </span>
      </div>

      <div className="mt-3 space-y-2">
        {hints.slice(0, unlockedCount).map((hint, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-[#080B35]/15 bg-[#F7F8FC] p-3 text-[12px] text-[#7957F5] dark:border-[#15D4D9]/35 dark:bg-[#171D58] dark:text-[#D4D7E5]"
          >
            <strong>Hint {idx + 1} (-{DEFAULT_HINT_PENALTIES[idx]} pts):</strong> {hint}
          </div>
        ))}
        {unlockedCount === 0 && (
          <p className="text-[12px] text-[#626879] dark:text-[#D4D7E5]">
            Need help? Unlock hints below. Each hint level deducts points once per attempt.
          </p>
        )}
      </div>

      {unlockedCount < maxHints && (
        <button
          type="button"
          onClick={onUnlockHint}
          className="mt-3 w-full rounded-full border border-[#080B35]/15 bg-[#F7F8FC] px-4 py-2 text-[12px] font-semibold text-[#7957F5] transition hover:bg-[#E8E8ED] dark:border-[#15D4D9]/35 dark:bg-[#171D58] dark:text-[#D4D7E5]"
        >
          Reveal Hint {unlockedCount + 1} (-{nextPenalty} pts)
        </button>
      )}
    </div>
  );
}
