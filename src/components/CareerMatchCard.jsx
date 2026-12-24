import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import ProgressBar from "./ProgressBar";
import { getDeptTheme } from "../utils/theme";

export default function CareerMatchCard({ match, rank }) {
  const theme = getDeptTheme(match.accent);
  const targetPath = match.kind === "department" ? `/departments/${match.id}` : `/roles/${match.id}`;
  const barColor =
    {
      green: "bg-[#7BF2C0]",
      blue: "bg-[#15D4D9]",
      orange: "bg-[#F04450]",
      purple: "bg-[#7957F5]",
      teal: "bg-[#C9F77B]"
    }[match.accent] || "bg-[#15D4D9]";

  return (
    <article className="corp-card corp-card-hover flex flex-col justify-between p-6 sm:p-7">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${theme.badge}`}>
            #{rank} {match.kind === "department" ? "Department Match" : match.departmentName}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#1A7DF0] px-3 py-1 text-[11px] font-extrabold tabular-nums text-white shadow-sm">
            {match.matchPct}% Matched
          </span>
        </div>

        <h3 className="type-card mt-3.5 text-[#10122F] dark:text-white">{match.title}</h3>

        <div className="mt-3">
          <ProgressBar value={match.matchPct} colorClass={barColor} />
        </div>

        <p className="mt-3.5 text-[14px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
          {match.explanation}
        </p>

        <div className="mt-4 space-y-3 text-[12px]">
          <div>
            <span className="font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]">
              Matching Interests
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {(match.matchingInterests || []).map((it) => (
                <span key={it} className="rounded-lg bg-[#F7F8FC] px-2.5 py-0.5 font-medium text-[#10122F] dark:bg-[#171D58] dark:text-white">
                  {it}
                </span>
              ))}
            </div>
          </div>

          <div>
            <span className="font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]">
              Matching Skills
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {(match.matchingSkills || []).map((sk) => (
                <span key={sk} className="rounded-lg bg-[#F7F8FC] px-2.5 py-0.5 font-semibold text-[#7957F5] dark:bg-[#171D58] dark:text-[#15D4D9]">
                  {sk}
                </span>
              ))}
            </div>
          </div>

          <div>
            <span className="font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]">
              Skills to Improve Next
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {(match.skillsToImprove || []).map((sk) => (
                <span key={sk} className="rounded-lg bg-[#F7F8FC] px-2.5 py-0.5 font-semibold text-[#7957F5] dark:bg-[#171D58] dark:text-[#D4D7E5]">
                  {sk}
                </span>
              ))}
            </div>
          </div>

          {match.suggestedCerts?.length > 0 && (
            <div>
              <span className="font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]">
                Suggested Certifications
              </span>
              <p className="mt-1 text-[#626879] dark:text-[#D4D7E5]">
                {match.suggestedCerts.map((c) => c.name).join(" • ")}
              </p>
            </div>
          )}

          {match.relatedRoles?.length > 0 && (
            <div>
              <span className="font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]">
                Related Job Opportunities
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {match.relatedRoles.map((rr) => (
                  <Link
                    key={rr.id}
                    to={`/roles/${rr.id}`}
                    className="rounded-lg border border-[#080B35]/12 px-2.5 py-0.5 font-semibold text-[#10122F] transition hover:border-[#15D4D9] hover:bg-[#F3F4F8] dark:border-white/15 dark:text-white dark:hover:bg-[#171D58]"
                  >
                    {rr.title}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 border-t border-[#080B35]/12 pt-3.5 dark:border-white/15">
        <Link
          to={targetPath}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1A7DF0] px-4 py-2.5 text-[12px] font-semibold text-white transition hover:bg-[#7957F5]"
        >
          View Details
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
