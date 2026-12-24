import React from "react";
import ProgressBar from "../ProgressBar";

export default function LabProgress({ completionPct, accuracy }) {
  return (
    <div className="corp-card p-5">
      <h3 className="text-[14px] font-bold text-[#10122F] dark:text-white">Lab Progress</h3>
      <div className="mt-3 space-y-3">
        <ProgressBar label="Completion" value={completionPct} colorClass="bg-[#1A7DF0]" />
        <ProgressBar label="Latest Accuracy" value={accuracy} colorClass="bg-[#1A7DF0]" />
      </div>
      <p className="mt-3 text-[11px] text-[#626879] dark:text-[#D4D7E5]">
        Scores are saved locally in this browser per difficulty level.
      </p>
    </div>
  );
}
