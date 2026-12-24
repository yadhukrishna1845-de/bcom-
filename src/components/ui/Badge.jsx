import React from "react";

const TONES = {
  navy: "bg-[#1A7DF0] text-white dark:bg-[#171D58] dark:text-white",
  blue: "bg-[#F7F8FC] text-[#7957F5] border border-[#15D4D9]/20 dark:bg-[#171D58] dark:text-[#15D4D9]",
  sky: "bg-[#F7F8FC] text-[#7957F5] border border-[#15D4D9]/30 dark:bg-[#171D58] dark:text-[#15D4D9]",
  gold: "bg-[#F7F8FC] text-[#7957F5] border border-[#080B35]/15 dark:bg-[#171D58] dark:text-[#D4D7E5]",
  green: "bg-[#F7F8FC] text-[#7957F5] border border-[#080B35]/15 dark:bg-[#171D58] dark:text-[#15D4D9]",
  warning: "bg-[#F7F8FC] text-[#7957F5] border border-[#080B35]/15 dark:bg-[#171D58] dark:text-[#D4D7E5]",
  neutral: "bg-[#F7F8FC] text-[#626879] border border-[#080B35]/12 dark:bg-[#171D58] dark:text-[#D4D7E5] dark:border-white/15"
};

export default function Badge({ children, tone = "blue", className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold leading-tight ${
        TONES[tone] || TONES.blue
      } ${className}`}
    >
      {children}
    </span>
  );
}
