import React from "react";

export default function Tabs({ tabs = [], activeId, onChange, className = "" }) {
  return (
    <div
      className={`inline-flex max-w-full gap-1.5 overflow-x-auto no-scrollbar rounded-full border border-[#080B35]/12 bg-[#F7F8FC] p-1.5 sm:flex-wrap sm:overflow-visible dark:border-white/15 dark:bg-[#080B35] ${className}`}
      role="tablist"
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-[12px] font-semibold transition ${
              active
                ? "bg-[#1A7DF0] text-white shadow-sm"
                : "text-[#626879] hover:bg-white/80 hover:text-[#10122F] dark:text-[#D4D7E5] dark:hover:bg-[#171D58] dark:hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
