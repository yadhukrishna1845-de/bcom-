import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export default function NextRecommendedLab({ nextLabInfo }) {
  if (!nextLabInfo?.lab) {
    return (
      <div className="corp-card p-6 text-[13px] text-[#626879] dark:text-[#D4D7E5]">
        Explore Practice Labs to begin your first interactive simulation.
      </div>
    );
  }
  const { lab, reason, currentProgress } = nextLabInfo;

  return (
    <div className="corp-bento-teal flex h-full flex-col justify-between p-6">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-[#7BF2C0] px-3 py-1 text-[11px] font-extrabold uppercase text-[#080B35]">
            Next Recommended Lab
          </span>
          {lab.estimatedMinutes && (
            <span className="text-[12px] font-semibold text-[#626879] dark:text-[#D4D7E5]">
              ~{lab.estimatedMinutes} min
            </span>
          )}
        </div>
        <h3 className="type-card mt-3.5 text-[#10122F] dark:text-white">{lab.title}</h3>
        <p className="mt-2 text-[14px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">{lab.shortDescription}</p>
        <p className="mt-3.5 rounded-2xl bg-white/90 p-3.5 text-[13px] font-medium text-[#7957F5] shadow-sm dark:bg-[#111648] dark:text-[#15D4D9]">
          Why recommended: {reason}
        </p>
        {currentProgress !== null && (
          <p className="mt-2.5 text-[12px] font-semibold text-[#626879] dark:text-[#D4D7E5]">
            Current Best Score (Easy): <strong className="text-[#10122F] dark:text-white">{currentProgress}%</strong>
          </p>
        )}
      </div>

      <div className="mt-5">
        <Link
          to={`/labs/${lab.id}`}
          className="inline-flex items-center gap-2 rounded-full bg-[#1A7DF0] px-5 py-2.5 text-[12px] font-bold text-white transition hover:bg-[#7957F5]"
        >
          Start Lab Now <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
