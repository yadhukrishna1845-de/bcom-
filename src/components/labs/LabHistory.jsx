import React from "react";

export default function LabHistory({ history = [] }) {
  return (
    <div className="corp-card p-5">
      <h3 className="text-[14px] font-bold text-[#10122F] dark:text-white">
        Recent Attempts
      </h3>
      {history.length > 0 ? (
        <ul className="mt-3 space-y-2 text-[12px]">
          {history.slice(0, 5).map((h, i) => (
            <li
              key={i}
              className="flex items-center justify-between rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] px-3 py-2 dark:border-white/15 dark:bg-[#080B35]"
            >
              <span className="font-semibold uppercase text-[#626879] dark:text-[#D4D7E5]">{h.difficulty}</span>
              <span className="tabular-nums font-bold text-[#10122F] dark:text-white">{h.score}/100</span>
              <span className="text-[11px] font-semibold text-[#7957F5] dark:text-[#15D4D9]">{h.accuracy}% acc</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2.5 text-[12px] text-[#626879] dark:text-[#D4D7E5]">No completed attempts yet.</p>
      )}
    </div>
  );
}
