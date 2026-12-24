import React from "react";

export default function LabInstructions({ objectives = [], instructions = [], collapsed, onToggle }) {
  return (
    <div className="corp-card p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[14px] font-bold text-[#10122F] dark:text-white">Instructions &amp; Objectives</h3>
        <button
          type="button"
          onClick={onToggle}
          className="text-[12px] font-semibold text-[#7957F5] hover:underline dark:text-[#15D4D9] lg:hidden"
        >
          {collapsed ? "Show" : "Hide"}
        </button>
      </div>

      <div className={`${collapsed ? "hidden lg:block" : "block"} mt-3.5 space-y-4`}>
        {objectives.length > 0 && (
          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#7957F5] dark:text-[#15D4D9]">
              Learning Objectives
            </h4>
            <ul className="mt-1.5 list-disc space-y-1.5 pl-4 text-[13px] text-[#626879] dark:text-[#D4D7E5]">
              {objectives.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </div>
        )}
        {instructions.length > 0 && (
          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#7957F5] dark:text-[#15D4D9]">
              Steps
            </h4>
            <ol className="mt-1.5 list-decimal space-y-1.5 pl-4 text-[13px] text-[#10122F] dark:text-white">
              {instructions.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}
