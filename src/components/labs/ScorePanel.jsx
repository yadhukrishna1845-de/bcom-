import React from "react";

export default function ScorePanel({ diffStats, latestResult, elapsedSec }) {
  const mins = Math.floor((elapsedSec || 0) / 60);
  const secs = String((elapsedSec || 0) % 60).padStart(2, "0");

  return (
    <div className="corp-bento-sapphire p-5">
      <h3 className="text-[14px] font-bold text-white">
        Score &amp; Timer
      </h3>
      <div className="mt-3 grid grid-cols-2 gap-2.5 text-[12px]">
        <div className="rounded-2xl bg-white p-3 text-[#10122F] shadow-sm">
          <span className="block text-[11px] text-[#626879]">Best Score</span>
          <strong className="font-display text-[17px] font-extrabold tabular-nums text-[#10122F]">
            {diffStats ? `${diffStats.bestScore}/100` : "--"}
          </strong>
        </div>
        <div className="rounded-2xl bg-white p-3 text-[#10122F] shadow-sm">
          <span className="block text-[11px] text-[#626879]">Latest Score</span>
          <strong className="font-display text-[17px] font-extrabold tabular-nums text-[#7957F5]">
            {latestResult ? `${latestResult.finalScore}/100` : diffStats ? `${diffStats.latestScore}/100` : "--"}
          </strong>
        </div>
        <div className="rounded-2xl bg-white/15 p-3 text-white backdrop-blur-sm">
          <span className="block text-[11px] text-white/80">Attempts</span>
          <strong className="font-display text-[15px] font-bold tabular-nums text-white">
            {diffStats?.attempts || 0}
          </strong>
        </div>
        <div className="rounded-2xl bg-white/15 p-3 text-white backdrop-blur-sm">
          <span className="block text-[11px] text-white/80">Elapsed Time</span>
          <strong className="font-mono text-[15px] font-bold tabular-nums text-[#7957F5]">
            {mins}:{secs}
          </strong>
        </div>
      </div>
    </div>
  );
}
