import React from "react";

export default function ProgressBar({ value = 0, label, colorClass = "bg-[#15D4D9]" }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div>
      {label && (
        <div className="mb-1.5 flex items-center justify-between text-[12px] font-semibold">
          <span className="text-[#10122F] dark:text-white">{label}</span>
          <span className="tabular-nums text-[#7957F5] dark:text-[#15D4D9]">{clamped}%</span>
        </div>
      )}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E8E8ED] dark:bg-[#171D58]">
        <div
          className={`h-full rounded-full transition-all duration-300 ${colorClass}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
