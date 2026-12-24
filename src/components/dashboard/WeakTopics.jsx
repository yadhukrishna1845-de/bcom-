import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export default function WeakTopics({ weakTopics = [] }) {
  const handleAskSanta = (topicName) => {
    window.dispatchEvent(
      new CustomEvent("santa:ask-topic", {
        detail: {
          topic: topicName,
          prompt: `Give me a quick hint and step-by-step revision plan for "${topicName}".`
        }
      })
    );
  };

  return (
    <div className="corp-card h-full p-6">
      <h3 className="type-card text-[#10122F] dark:text-white">
        Weak Topics &amp; Improvement Areas ({weakTopics.length})
      </h3>

      {weakTopics.length > 0 ? (
        <div className="mt-4 space-y-3">
          {weakTopics.map((wt) => (
            <div key={wt.labId} className="rounded-xl border border-[#080B35]/15 bg-[#F7F8FC] p-4 text-[13px] dark:border-[#15D4D9]/35 dark:bg-[#171D58]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-[14px] text-[#10122F] dark:text-white">{wt.topicName}</strong>
                <span className="font-bold tabular-nums text-[#7957F5] dark:text-[#D4D7E5]">
                  Avg {wt.averageScore}% ({wt.attempts} attempt{wt.attempts === 1 ? "" : "s"})
                </span>
              </div>
              <p className="mt-1 text-[#626879] dark:text-[#D4D7E5]">{wt.suggestedAction}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  to={wt.path}
                  className="inline-flex items-center gap-1 rounded-full bg-[#1A7DF0] px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-[#7957F5]"
                >
                  Practise Again <ArrowRight className="h-3 w-3" />
                </Link>
                <button
                  type="button"
                  onClick={() => handleAskSanta(wt.topicName)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#080B35]/15 bg-[#F7F8FC] px-3.5 py-1.5 text-[12px] font-semibold text-[#7957F5] hover:bg-[#E8E8ED] dark:bg-[#171D58] dark:text-[#15D4D9]"
                >
                  Ask SANTA AI
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-[#080B35]/12 p-6 text-center text-[13px] text-[#626879] dark:border-white/15 dark:text-[#D4D7E5]">
          Complete more labs and practice questions to identify your improvement areas.
        </div>
      )}
    </div>
  );
}
