import React from "react";
import { Link } from "react-router-dom";

const VARIANTS = {
  primary:
    "bg-[#1A7DF0] text-white shadow-sm hover:bg-[#15D4D9] hover:text-[#080B35] focus-visible:ring-[#15D4D9]",
  navy:
    "bg-[#080B35] text-white shadow-sm hover:bg-[#7957F5] focus-visible:ring-[#7957F5]",
  secondary:
    "border border-[#10122F] bg-white text-[#10122F] hover:bg-[#E8E8ED] focus-visible:ring-[#080B35] dark:border-white/25 dark:bg-[#111648] dark:text-white dark:hover:bg-[#171D58]",
  accent:
    "bg-[#7957F5] text-white shadow-sm hover:bg-[#D92BEA] focus-visible:ring-[#7957F5]",
  teal:
    "bg-[#7BF2C0] text-[#080B35] shadow-sm hover:bg-[#C9F77B] focus-visible:ring-[#7BF2C0]",
  ghost:
    "text-[#10122F] hover:bg-[#E8E8ED] focus-visible:ring-[#080B35] dark:text-white dark:hover:bg-[#171D58]"
};

export default function Button({
  children,
  to,
  variant = "primary",
  size = "md",
  className = "",
  ...rest
}) {
  const sizeClass =
    size === "sm"
      ? "px-4 py-2 text-[12px]"
      : size === "lg"
      ? "px-7 py-3.5 text-[14px]"
      : "px-5 py-2.5 text-[13px]";

  const cls = `inline-flex items-center justify-center gap-2 rounded-full font-bold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 ${
    VARIANTS[variant] || VARIANTS.primary
  } ${sizeClass} ${className}`;

  if (to) {
    return (
      <Link to={to} className={cls} {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <button type={rest.type || "button"} className={cls} {...rest}>
      {children}
    </button>
  );
}
