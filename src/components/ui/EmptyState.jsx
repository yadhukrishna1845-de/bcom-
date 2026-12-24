import React from "react";
import Button from "./Button";

export default function EmptyState({ title, description, actionLabel, actionTo, onAction }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#080B35]/12 bg-white p-8 text-center dark:border-white/15 dark:bg-[#111648]">
      <h3 className="text-[18px] font-bold text-[#10122F] dark:text-white">{title}</h3>
      {description && (
        <p className="mx-auto mt-1.5 max-w-md text-[14px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
          {description}
        </p>
      )}
      {actionLabel && (actionTo || onAction) && (
        <div className="mt-5">
          <Button to={actionTo} onClick={onAction} size="sm" variant="primary">
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
