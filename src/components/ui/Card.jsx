import React from "react";

export default function Card({ children, variant = "surface", hover = false, className = "" }) {
  const base =
    variant === "soft"
      ? "rounded-[24px] border border-[#080B35]/12 bg-[#F7F8FC]/75 dark:border-white/15 dark:bg-[#171D58]/65"
      : variant === "ice"
      ? "corp-bento-ice"
      : variant === "sapphire"
      ? "corp-bento-sapphire"
      : variant === "teal"
      ? "corp-bento-teal"
      : variant === "gold"
      ? "rounded-[24px] border border-[#080B35]/15 bg-[#F7F8FC] dark:border-[#15D4D9]/35 dark:bg-[#171D58]"
      : "corp-card";

  return (
    <div className={`${base} ${hover ? "corp-card-hover" : ""} ${className}`}>
      {children}
    </div>
  );
}
