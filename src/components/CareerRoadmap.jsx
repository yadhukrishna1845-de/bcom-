import React, { useState } from "react";
import { ChevronDown, CheckCircle2 } from "lucide-react";

export default function CareerRoadmap({ roadmap }) {
  const [openStage, setOpenStage] = useState(1);

  if (!roadmap || !roadmap.length) return null;

  return (
    <div className="grid gap-3">
      {roadmap.map((item) => {
        const isOpen = openStage === item.stage;
        return (
          <div key={item.stage} className="corp-card overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenStage(isOpen ? null : item.stage)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-[#F3F4F8]/60 dark:hover:bg-[#171D58]/60"
            >
              <div className="flex items-center gap-3.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#1A7DF0] font-display text-[12px] font-bold text-[#7957F5] dark:bg-[#1A7DF0] dark:text-white">
                  0{item.stage}
                </span>
                <div>
                  <h4 className="text-[16px] font-bold text-[#10122F] dark:text-white">
                    Stage {item.stage} — {item.title}
                  </h4>
                  <p className="text-[13px] text-[#626879] dark:text-[#D4D7E5]">{item.summary}</p>
                </div>
              </div>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-[#626879] transition-transform ${isOpen ? "rotate-180 text-[#7957F5]" : ""}`}
              />
            </button>

            {isOpen && (
              <div className="border-t border-[#080B35]/12 bg-[#F7F8FC] px-5 py-4 dark:border-white/15 dark:bg-[#080B35]">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <h5 className="text-[12px] font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]">
                      Key Tasks &amp; Milestones
                    </h5>
                    <ul className="mt-2.5 space-y-2 text-[14px] text-[#10122F] dark:text-white">
                      {item.tasks.map((t) => (
                        <li key={t} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7957F5]" />
                          <span>{t}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h5 className="text-[12px] font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]">
                      Expected Outcomes
                    </h5>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {item.outcomes.map((out) => (
                        <span
                          key={out}
                          className="rounded-lg border border-[#080B35]/12 bg-white px-3 py-1.5 text-[12px] font-semibold text-[#10122F] dark:border-white/15 dark:bg-[#111648] dark:text-white"
                        >
                          {out}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
