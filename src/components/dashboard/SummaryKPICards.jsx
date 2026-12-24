import React from "react";

export default function SummaryKPICards({
  progressStats,
  scoreStats,
  streakStats,
  earnedBadgesCount,
  totalBadgesCount,
  latestBadgeName,
  careerReadinessPct
}) {
  const cards = [
    {
      title: "Overall Progress",
      value: `${progressStats.overallPct}%`,
      sub: `${progressStats.completedUnits} / ${progressStats.totalUnits} learning units completed`,
      dot: "bg-[#15D4D9]",
      border: "hover:border-[#15D4D9]"
    },
    {
      title: "Labs Completed",
      value: `${progressStats.labsCompleted} / ${progressStats.totalLabsAvailable}`,
      sub: `${progressStats.labsRemaining} remaining in catalogue`,
      dot: "bg-[#7957F5]",
      border: "hover:border-[#7957F5]"
    },
    {
      title: "Average Lab Score",
      value: scoreStats.averageScore !== null ? `${scoreStats.averageScore}%` : "No scores yet",
      sub:
        scoreStats.bestScore !== null
          ? `Best: ${scoreStats.bestScore}% • Latest: ${scoreStats.latestScore}%`
          : "Complete a scored lab to calculate",
      dot: "bg-[#7BF2C0]",
      border: "hover:border-[#7BF2C0]"
    },
    {
      title: "Learning Streak",
      value: `${streakStats.currentStreak} day${streakStats.currentStreak === 1 ? "" : "s"}`,
      sub:
        streakStats.longestStreak > 0
          ? `Longest: ${streakStats.longestStreak} day(s)`
          : "Record activity today to start",
      dot: "bg-[#F04450]",
      border: "hover:border-[#F04450]"
    },
    {
      title: "Career Readiness",
      value: careerReadinessPct !== null ? `${careerReadinessPct}%` : "Pending activity",
      sub: "Portal learning indicator (not official eligibility)",
      dot: "bg-[#D92BEA]",
      border: "hover:border-[#D92BEA]"
    },
    {
      title: "Achievement Badges",
      value: `${earnedBadgesCount} / ${totalBadgesCount}`,
      sub: latestBadgeName ? `Latest: ${latestBadgeName}` : "Complete milestones to unlock",
      dot: "bg-[#F4EC00]",
      border: "hover:border-[#F4EC00]"
    }
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((c) => (
        <div key={c.title} className={`corp-card corp-card-hover p-5 ${c.border}`}>
          <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${c.dot}`} />
            <span className="text-[12px] font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]">
              {c.title}
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#080B35] dark:text-white">
            {c.value}
          </p>
          <p className="mt-1 text-[12px] text-[#626879] dark:text-[#D4D7E5]">{c.sub}</p>
        </div>
      ))}
    </div>
  );
}
