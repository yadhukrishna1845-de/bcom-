import React from "react";

const TIERS = [
  { id: "easy", label: "Easy", desc: "Guided & foundational" },
  { id: "medium", label: "Medium", desc: "B.Com exam & job level" },
  { id: "hard", label: "Hard", desc: "Complex multi-step case" }
];

export default function DifficultySelector({ difficulty, onChange }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select difficulty level">
      {TIERS.map((t) => {
        const active = difficulty === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            aria-pressed={active}
            title={t.desc}
            className={`rounded-full border px-4 py-1.5 text-[12px] font-bold transition ${
              active
                ? "border-[#15D4D9] bg-[#1A7DF0] text-white shadow-sm"
                : "border-[#080B35]/12 bg-white text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white dark:hover:bg-[#171D58]"
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
