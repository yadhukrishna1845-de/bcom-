import React from "react";

export default function StatCard({ label, value, sublabel, accent = "blue" }) {
  const accentBar =
    accent === "gold"
      ? "bg-[#F4EC00]"
      : accent === "green" || accent === "teal"
      ? "bg-[#7BF2C0]"
      : accent === "sky"
      ? "bg-[#15D4D9]"
      : "bg-[#7957F5]";

  return (
    <div className="corp-card corp-card-hover p-5">
      <div className="flex items-center gap-2">
        <span className={`h-2.5 w-2.5 rounded-full ${accentBar}`} />
        <p className="text-[12px] font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]">
          {label}
        </p>
      </div>
      <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-[#080B35] dark:text-white">
        {value}
      </p>
      {sublabel && (
        <p className="mt-1.5 text-[12px] text-[#626879] dark:text-[#D4D7E5]">{sublabel}</p>
      )}
    </div>
  );
}
