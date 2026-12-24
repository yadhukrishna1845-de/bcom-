import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Search } from "lucide-react";
import DepartmentCard from "../components/DepartmentCard";
import { getAllDepartments } from "../utils/dataHelpers";

export default function DepartmentsIndex() {
  const departments = getAllDepartments();
  const [query, setQuery] = useState("");
  const [accentFilter, setAccentFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return departments.filter((d) => {
      if (accentFilter !== "all" && d.accent !== accentFilter) return false;
      if (q) {
        const hay = `${d.name} ${d.shortDescription} ${(d.technicalSkills || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [departments, query, accentFilter]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      {/* Bento Hero Banner matching reference aesthetic */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="corp-bento-ice flex min-w-0 flex-col justify-between p-5 sm:p-8 lg:col-span-2">
          <div>
            <span className="inline-flex items-center rounded-full bg-white/90 px-3.5 py-1 text-[12px] font-semibold text-[#7957F5] shadow-sm dark:bg-[#111648] dark:text-[#15D4D9]">
              Academic Specializations
            </span>
            <h1 className="type-page mt-3 text-[#10122F] dark:text-white">
              All {departments.length} Commerce Departments
            </h1>
            <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
              Explore department overviews, day-in-the-life workflows, technical skill tracks, certifications, indicative INR salaries, roadmaps, and 10 interview Q&amp;As per track.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative w-full sm:min-w-[210px] sm:max-w-xs sm:flex-1">
              <label htmlFor="dept-index-search" className="sr-only">
                Search departments
              </label>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#626879]" />
              <input
                id="dept-index-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search departments..."
                className="min-h-[44px] w-full rounded-full border border-[#080B35]/12 bg-white py-2.5 pl-10 pr-4 text-[13px] text-[#10122F] focus:border-[#15D4D9] focus:outline-none dark:border-white/15 dark:bg-[#111648] dark:text-white"
              />
            </div>
            <select
              aria-label="Filter by department color track"
              value={accentFilter}
              onChange={(e) => setAccentFilter(e.target.value)}
              className="min-h-[44px] w-full rounded-full border border-[#080B35]/12 bg-white px-4 py-2.5 text-[13px] font-semibold text-[#10122F] focus:border-[#15D4D9] focus:outline-none sm:w-auto dark:border-white/15 dark:bg-[#111648] dark:text-white"
            >
              <option value="all">All Tracks</option>
              <option value="green">Accounting / Tax / Audit</option>
              <option value="blue">Banking &amp; Insurance</option>
              <option value="orange">Corporate / HR / Sales</option>
              <option value="purple">Government Sector</option>
              <option value="teal">Tech / FinTech / SCM</option>
            </select>
          </div>
        </div>

        {/* Right Bento Action Card */}
        <div className="corp-bento-sapphire flex flex-col justify-between p-7 sm:p-8">
          <div>
            <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-white">
              Not Sure Where to Start?
            </span>
            <h2 className="mt-3 font-display text-[22px] font-extrabold leading-snug text-white">
              Match Your B.Com Strengths in 3 Minutes
            </h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#FFFFFF]/90">
              Take our 15-question weighted assessment to rank your top 3 departments and career roles.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Link
              to="/career-finder"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-[13px] font-bold text-[#10122F] shadow-sm transition hover:bg-[#F3F4F8]"
            >
              Start Quiz <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/labs"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-4 py-2.5 text-[13px] font-semibold text-white transition hover:bg-white/20"
            >
              19 Labs
            </Link>
          </div>
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((dept) => (
            <DepartmentCard key={dept.id} dept={dept} />
          ))}
        </div>
      ) : (
        <div className="corp-card p-10 text-center">
          <p className="text-[14px] text-[#626879] dark:text-[#D4D7E5]">
            No departments matched your search.
          </p>
        </div>
      )}
    </div>
  );
}
