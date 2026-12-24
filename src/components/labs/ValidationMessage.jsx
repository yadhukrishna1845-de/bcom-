import React from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";

export default function ValidationMessage({ type = "error", message }) {
  if (!message) return null;
  const styles =
    {
      error: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300",
      success: "border-[#080B35]/15 bg-[#F7F8FC] text-[#7957F5] dark:border-[#15D4D9]/35 dark:bg-[#171D58] dark:text-[#15D4D9]",
      info: "border-[#15D4D9]/25 bg-[#F7F8FC] text-[#7957F5] dark:border-[#15D4D9]/35 dark:bg-[#171D58] dark:text-[#15D4D9]"
    }[type] || "border-rose-200 bg-rose-50 text-rose-800";

  const Icon = type === "success" ? CheckCircle2 : type === "info" ? Info : AlertCircle;

  return (
    <div role="alert" className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-[12px] font-semibold ${styles}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
