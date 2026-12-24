import React from "react";

export default function TypingIndicator() {
  return (
    <div
      className="flex items-center gap-2 rounded-2xl rounded-tl-sm border border-[#080B35]/12 bg-white px-3.5 py-2.5 text-[12px] text-[#626879] dark:border-white/15 dark:bg-[#111648] dark:text-[#D4D7E5]"
      aria-live="polite"
    >
      <span className="flex gap-1">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1A7DF0] [animation-delay:-0.2s] dark:bg-[#1A7DF0]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1A7DF0] [animation-delay:-0.1s] dark:bg-[#1A7DF0]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1A7DF0] dark:bg-[#1A7DF0]" />
      </span>
      <span>SANTA AI is thinking...</span>
    </div>
  );
}
