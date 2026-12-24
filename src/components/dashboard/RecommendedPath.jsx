import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export default function RecommendedPath({ recommendations = [] }) {
  return (
    <div className="corp-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="type-card text-[#10122F] dark:text-white">Recommended Career &amp; Learning Path</h3>
          <p className="mt-0.5 text-[12px] text-[#626879] dark:text-[#D4D7E5]">
            Weighted across Career Finder match (40%), Department strength (25%), Labs (20%), and Saved interest (15%).
          </p>
        </div>
        <Link to="/career-finder" className="text-[12px] font-bold text-[#7957F5] hover:underline dark:text-[#15D4D9]">
          Update Career Quiz &rarr;
        </Link>
      </div>

      <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
        {recommendations.map((rec) => (
          <div key={rec.role.id} className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-4 text-[13px] dark:border-white/15 dark:bg-[#080B35]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-[15px] font-bold text-[#10122F] dark:text-white">{rec.role.title}</h4>
                <span className="text-[11px] text-[#626879] dark:text-[#D4D7E5]">
                  {rec.limitedData ? "Suggested Starter Path (Limited Activity)" : `Weighted Alignment: ${rec.readinessScore}%`}
                </span>
              </div>
              <span className="rounded-full bg-[#F7F8FC] px-2.5 py-0.5 text-[10px] font-bold text-[#7957F5] dark:bg-[#171D58] dark:text-[#15D4D9]">
                Labs {rec.labCompletionPct}%
              </span>
            </div>
            <p className="mt-2 line-clamp-2 text-[13px] text-[#626879] dark:text-[#D4D7E5]">{rec.role.shortDescription}</p>
            <div className="mt-3.5 flex flex-wrap gap-2">
              <Link
                to={`/roles/${rec.role.id}`}
                className="inline-flex items-center gap-1 rounded-full bg-[#1A7DF0] px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-[#7957F5]"
              >
                View Career <ArrowRight className="h-3 w-3" />
              </Link>
              <Link
                to={`/departments/${rec.role.deptId}`}
                className="inline-flex items-center gap-1 rounded-full border border-[#080B35]/12 bg-white px-3 py-1.5 text-[12px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
              >
                Department
              </Link>
              {rec.recommendedLab && (
                <Link
                  to={`/labs/${rec.recommendedLab.id}`}
                  className="inline-flex items-center gap-1 rounded-full border border-[#15D4D9]/25 bg-[#F7F8FC] px-3 py-1.5 text-[12px] font-semibold text-[#7957F5] dark:border-[#15D4D9]/35 dark:bg-[#171D58] dark:text-[#15D4D9]"
                >
                  Start Lab
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
