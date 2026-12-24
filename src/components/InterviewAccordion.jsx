import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

export default function InterviewAccordion({ questions }) {
  const [openIndices, setOpenIndices] = useState(new Set([0]));

  if (!questions || !questions.length) return null;

  const toggleIdx = (idx) => {
    setOpenIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const expandAll = () => setOpenIndices(new Set(questions.map((_, i) => i)));
  const collapseAll = () => setOpenIndices(new Set());

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-[#626879] dark:text-[#D4D7E5]">
          {questions.length} B.Com Interview Questions &amp; Model Answers
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={expandAll}
            className="rounded-full border border-[#080B35]/12 bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#10122F] transition hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="rounded-full border border-[#080B35]/12 bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#10122F] transition hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
          >
            Collapse All
          </button>
        </div>
      </div>

      <div className="grid gap-3">
        {questions.map((item, idx) => {
          const isOpen = openIndices.has(idx);
          return (
            <div key={`${idx}-${item.question.slice(0, 20)}`} className="corp-card overflow-hidden">
              <button
                type="button"
                onClick={() => toggleIdx(idx)}
                aria-expanded={isOpen}
                className="flex w-full items-start justify-between gap-3 px-5 py-4 text-left transition hover:bg-[#F3F4F8]/50 dark:hover:bg-[#171D58]/60"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12px] font-bold text-[#7957F5] dark:text-[#15D4D9]">
                      Q{idx + 1}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        item.difficulty === "Beginner"
                          ? "bg-[#F7F8FC] text-[#7957F5] dark:bg-[#171D58] dark:text-[#15D4D9]"
                          : "bg-[#F7F8FC] text-[#7957F5] dark:bg-[#171D58] dark:text-[#15D4D9]"
                      }`}
                    >
                      {item.difficulty}
                    </span>
                    <span className="rounded-lg bg-[#F7F8FC] px-2.5 py-0.5 text-[11px] font-semibold text-[#626879] dark:bg-[#171D58] dark:text-[#D4D7E5]">
                      {item.skill}
                    </span>
                  </div>
                  <p className="mt-2 text-[15px] font-bold text-[#10122F] dark:text-white">
                    {item.question}
                  </p>
                </div>
                <ChevronDown
                  className={`mt-1 h-4 w-4 shrink-0 text-[#626879] transition-transform ${isOpen ? "rotate-180 text-[#7957F5]" : ""}`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-[#080B35]/12 bg-[#F7F8FC] px-5 py-4 text-[14px] leading-relaxed text-[#10122F] dark:border-white/15 dark:bg-[#080B35] dark:text-white">
                  <strong className="font-bold text-[#10122F] dark:text-[#15D4D9]">Model Answer: </strong>
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
