import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Printer, RotateCcw } from "lucide-react";
import CareerMatchCard from "../components/CareerMatchCard";
import CareerFilters, { DEFAULT_CAREER_FILTERS } from "../components/CareerFilters";
import ProgressBar from "../components/ProgressBar";
import RoleCard from "../components/RoleCard";
import { getAllCertifications, getAllDepartments } from "../utils/dataHelpers";
import { downloadTextPdf } from "../utils/pdfExport";

const LEVEL_RANK = { Entry: 1, Intermediate: 2, Senior: 3 };

export default function CareerResults({ results, quizQuestions, onRetake }) {
  const departments = getAllDepartments();
  const certifications = getAllCertifications();
  const [appliedFilters, setAppliedFilters] = useState(DEFAULT_CAREER_FILTERS);

  const filterOptions = useMemo(() => {
    const industries = Array.from(new Set(results.allRoles.flatMap((r) => r.industrySectors || []))).sort();
    const skills = Array.from(new Set(results.allRoles.flatMap((r) => r.technicalSkills || []))).sort();
    const interests = Array.from(new Set(quizQuestions.map((q) => q.category)));
    return { industries, skills, interests };
  }, [results.allRoles, quizQuestions]);

  const filteredRoles = useMemo(() => {
    const list = results.allRoles.filter((r) => {
      if (appliedFilters.dept !== "all" && r.deptId !== appliedFilters.dept) return false;
      if (appliedFilters.careerLevel !== "all" && r.careerLevel !== appliedFilters.careerLevel) return false;
      if (r.minSalaryINR < appliedFilters.minSalary) return false;
      if (appliedFilters.industry !== "all" && !(r.industrySectors || []).includes(appliedFilters.industry)) return false;
      if (appliedFilters.skill !== "all" && !(r.technicalSkills || []).includes(appliedFilters.skill)) return false;
      if (appliedFilters.certification !== "all" && !(r.certificationIds || []).includes(appliedFilters.certification)) return false;
      if (appliedFilters.interest !== "all" && !(r.matchingInterests || []).includes(appliedFilters.interest)) return false;
      return true;
    });

    const sorted = [...list];
    if (appliedFilters.sortBy === "salary") {
      sorted.sort((a, b) => b.minSalaryINR - a.minSalaryINR || b.matchPct - a.matchPct);
    } else if (appliedFilters.sortBy === "level") {
      sorted.sort((a, b) => (LEVEL_RANK[a.careerLevel] || 9) - (LEVEL_RANK[b.careerLevel] || 9) || b.matchPct - a.matchPct);
    } else {
      sorted.sort((a, b) => b.matchPct - a.matchPct || a.id.localeCompare(b.id));
    }
    return sorted;
  }, [results.allRoles, appliedFilters]);

  const topCerts = useMemo(() => {
    const seen = new Set();
    const out = [];
    for (const item of [...results.topDepartments, ...results.topRoles]) {
      for (const c of item.suggestedCerts || []) {
        if (!seen.has(c.id)) {
          seen.add(c.id);
          out.push(c);
        }
      }
    }
    return out.slice(0, 5);
  }, [results]);

  const handleDownloadPdf = () => {
    downloadTextPdf("commercia-career-finder-results.pdf", "COMMERCIA — Career Match Results", [
      {
        heading: "Overall Profile",
        lines: [
          `Strongest Categories: ${results.strongestCategories.join(", ")}`,
          `Focus Areas to Strengthen: ${results.improvementAreas.join(", ")}`,
          `Matched Skills: ${results.topSkills.join(", ") || "Commerce Foundations"}`
        ]
      },
      {
        heading: "Top 3 Recommended Departments",
        lines: results.topDepartments.map((d, i) => `${i + 1}. ${d.title} - ${d.matchPct}% Match: ${d.explanation}`)
      },
      {
        heading: "Top 3 Recommended Job Roles",
        lines: results.topRoles.map((r, i) => `${i + 1}. ${r.title} (${r.departmentName}) - ${r.matchPct}% Match: ${r.explanation}`)
      },
      {
        heading: "Recommended Certifications",
        lines: topCerts.map((c) => `- ${c.name} (${c.provider}, ${c.duration})`)
      }
    ]);
  };

  return (
    <div className="space-y-10">
      {/* Banner & Actions */}
      <section className="corp-card border-t-4 border-t-[#080B35] p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center rounded-full bg-[#F7F8FC] px-3 py-1 text-[12px] font-bold text-[#7957F5] dark:bg-[#171D58] dark:text-[#15D4D9]">
              15-Question Assessment Complete
            </span>
            <h1 className="type-page mt-3 text-[#10122F] dark:text-white">
              Your Career Match Results
            </h1>
            <p className="mt-1.5 max-w-2xl text-[15px] text-[#626879] dark:text-[#D4D7E5]">
              Calculated deterministically from your 15 weighted responses across interests, commerce knowledge, tools, and work preferences.
            </p>
          </div>

          <div className="no-print flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#1A7DF0] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#7957F5]"
            >
              <Download className="h-3.5 w-3.5" />
              Download Results as PDF
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#080B35]/12 bg-white px-4 py-2 text-[12px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#171D58] dark:text-white"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Results
            </button>
            <button
              type="button"
              onClick={onRetake}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#080B35]/12 bg-white px-4 py-2 text-[12px] font-semibold text-[#626879] hover:bg-[#F3F4F8] hover:text-[#10122F] dark:border-white/15 dark:bg-[#171D58] dark:text-[#D4D7E5]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retake Quiz
            </button>
          </div>
        </div>

        {/* Profile Summary Grid */}
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-4 dark:border-white/15 dark:bg-[#080B35]">
            <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#7957F5]">
              Strongest Skill Categories
            </h2>
            <ul className="mt-2 space-y-1 text-[14px] font-semibold text-[#10122F] dark:text-white">
              {results.strongestCategories.map((c) => (
                <li key={c}>&bull; {c}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-4 dark:border-white/15 dark:bg-[#080B35]">
            <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#7957F5]">
              Areas for Improvement
            </h2>
            <ul className="mt-2 space-y-1 text-[14px] text-[#626879] dark:text-[#D4D7E5]">
              {results.improvementAreas.map((c) => (
                <li key={c}>&bull; Build confidence in {c}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-4 dark:border-white/15 dark:bg-[#080B35]">
            <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#7957F5] dark:text-[#15D4D9]">
              Suggested Next Steps
            </h2>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <Link
                to={`/departments/${results.topDepartments[0]?.id}`}
                className="rounded-lg bg-[#1A7DF0] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#7957F5]"
              >
                View Learning Roadmap
              </Link>
              <Link
                to="/departments"
                className="rounded-lg border border-[#080B35]/12 bg-white px-3 py-1.5 text-[12px] font-semibold text-[#10122F] dark:border-white/15 dark:bg-[#111648] dark:text-white"
              >
                Explore Recommended Careers
              </Link>
            </div>
          </div>
        </div>

        {/* Visual Overview Bars */}
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-[#080B35]/12 p-5 dark:border-white/15">
            <h2 className="text-[15px] font-bold text-[#10122F] dark:text-white">Top 3 Departments</h2>
            {results.topDepartments.map((d) => (
              <ProgressBar key={d.id} label={d.title} value={d.matchPct} colorClass="bg-[#1A7DF0]" />
            ))}
          </div>
          <div className="space-y-3 rounded-xl border border-[#080B35]/12 p-5 dark:border-white/15">
            <h2 className="text-[15px] font-bold text-[#10122F] dark:text-white">Top 3 Job Roles</h2>
            {results.topRoles.map((r) => (
              <ProgressBar key={r.id} label={r.title} value={r.matchPct} colorClass="bg-[#1A7DF0]" />
            ))}
          </div>
        </div>

        {topCerts.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2 text-[12px]">
            <span className="font-bold text-[#10122F] dark:text-white">
              Recommended Certifications:
            </span>
            {topCerts.map((c) => (
              <a
                key={c.id}
                href={c.officialWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-[#080B35]/12 bg-[#F7F8FC] px-2.5 py-1 font-semibold text-[#7957F5] hover:underline dark:border-white/15 dark:bg-[#171D58] dark:text-[#15D4D9]"
              >
                {c.name}
              </a>
            ))}
          </div>
        )}
      </section>

      {/* Top 3 Roles Detailed Breakdown */}
      <section>
        <h2 className="type-section text-[#10122F] dark:text-white">
          Original Assessment: Top 3 Recommended Job Roles
        </h2>
        <p className="mt-1 text-[13px] text-[#626879] dark:text-[#D4D7E5]">
          Ranked directly by your 15-question weighted match score.
        </p>
        <div className="mt-4 grid gap-5 lg:grid-cols-3">
          {results.topRoles.map((m, idx) => (
            <CareerMatchCard key={m.id} match={m} rank={idx + 1} />
          ))}
        </div>
      </section>

      {/* Top 3 Departments Breakdown */}
      <section>
        <h2 className="type-section text-[#10122F] dark:text-white">
          Original Assessment: Top 3 Recommended Departments
        </h2>
        <div className="mt-4 grid gap-5 lg:grid-cols-3">
          {results.topDepartments.map((d, idx) => (
            <CareerMatchCard key={d.id} match={d} rank={idx + 1} />
          ))}
        </div>
      </section>

      {/* Multi-Criteria Filter & Dynamic List */}
      <section className="no-print space-y-5">
        <CareerFilters
          departments={departments}
          certifications={certifications}
          industries={filterOptions.industries}
          skills={filterOptions.skills}
          interests={filterOptions.interests}
          appliedFilters={appliedFilters}
          onApply={setAppliedFilters}
          onClear={() => setAppliedFilters(DEFAULT_CAREER_FILTERS)}
        />

        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="type-card text-[#10122F] dark:text-white">
              Filtered &amp; Ranked Career Explorer ({filteredRoles.length} of {results.allRoles.length} Roles)
            </h2>
            <span className="text-[12px] text-[#626879] dark:text-[#D4D7E5]">
              Sorted by: <strong className="text-[#10122F] dark:text-white">{appliedFilters.sortBy}</strong>
            </span>
          </div>

          {filteredRoles.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredRoles.map((r) => (
                <RoleCard key={r.id} role={r} matchPct={r.matchPct} />
              ))}
            </div>
          ) : (
            <div className="corp-card p-10 text-center">
              <p className="text-[15px] font-semibold text-[#10122F] dark:text-white">
                No job roles match all of your active filter criteria.
              </p>
              <p className="mt-1 text-[13px] text-[#626879] dark:text-[#D4D7E5]">
                Try lowering the minimum starting salary or clearing one filter above.
              </p>
              <button
                type="button"
                onClick={() => setAppliedFilters(DEFAULT_CAREER_FILTERS)}
                className="mt-4 rounded-[10px] bg-[#1A7DF0] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#7957F5]"
              >
                Reset All Filters
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
