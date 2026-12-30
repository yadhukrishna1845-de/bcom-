import React, { useEffect, useState } from "react";

export const DEFAULT_CAREER_FILTERS = {
  dept: "all",
  careerLevel: "all",
  minSalary: 0,
  industry: "all",
  skill: "all",
  certification: "all",
  interest: "all",
  sortBy: "match"
};

export default function CareerFilters({
  departments,
  certifications,
  industries,
  skills,
  interests,
  appliedFilters,
  onApply,
  onClear
}) {
  const [draft, setDraft] = useState(appliedFilters);

  useEffect(() => {
    setDraft(appliedFilters);
  }, [appliedFilters]);

  const update = (key, val) => setDraft((prev) => ({ ...prev, [key]: val }));

  const handleApply = (e) => {
    e.preventDefault();
    onApply(draft);
  };

  const handleClear = () => {
    setDraft(DEFAULT_CAREER_FILTERS);
    onClear();
  };

  return (
    <form onSubmit={handleApply} className="corp-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="type-card text-[#10122F] dark:text-white">
            Filter &amp; Sort Career Recommendations
          </h3>
          <p className="mt-0.5 text-[13px] text-[#626879] dark:text-[#D4D7E5]">
            Narrow down roles below without altering your original assessment match scores above.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleClear}
            className="rounded-full border border-[#080B35]/12 bg-white px-4 py-2 text-[12px] font-semibold text-[#10122F] transition hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white dark:hover:bg-[#171D58]"
          >
            Clear Filters
          </button>
          <button
            type="submit"
            className="rounded-full bg-[#1A7DF0] px-5 py-2 text-[12px] font-semibold text-white transition hover:bg-[#7957F5]"
          >
            Apply Filters
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="cf-dept" className="mb-1.5 block text-[12px] font-bold text-[#10122F] dark:text-white">
            Department
          </label>
          <select
            id="cf-dept"
            value={draft.dept}
            onChange={(e) => update("dept", e.target.value)}
            className="corp-input w-full px-3 py-2 text-[13px]"
          >
            <option value="all">All Departments ({departments.length})</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="cf-level" className="mb-1.5 block text-[12px] font-bold text-[#10122F] dark:text-white">
            Career Level
          </label>
          <select
            id="cf-level"
            value={draft.careerLevel}
            onChange={(e) => update("careerLevel", e.target.value)}
            className="corp-input w-full px-3 py-2 text-[13px]"
          >
            <option value="all">All Levels</option>
            <option value="Entry">Entry</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Senior">Senior</option>
          </select>
        </div>

        <div>
          <label htmlFor="cf-salary" className="mb-1.5 block text-[12px] font-bold text-[#10122F] dark:text-white">
            Min Starting Salary: ₹{(draft.minSalary / 100000).toFixed(1)} LPA
          </label>
          <input
            id="cf-salary"
            type="range"
            min={0}
            max={800000}
            step={50000}
            value={draft.minSalary}
            onChange={(e) => update("minSalary", Number(e.target.value))}
            className="mt-2.5 w-full accent-[#7957F5]"
          />
        </div>

        <div>
          <label htmlFor="cf-industry" className="mb-1.5 block text-[12px] font-bold text-[#10122F] dark:text-white">
            Preferred Industry
          </label>
          <select
            id="cf-industry"
            value={draft.industry}
            onChange={(e) => update("industry", e.target.value)}
            className="corp-input w-full px-3 py-2 text-[13px]"
          >
            <option value="all">All Industries</option>
            {industries.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="cf-skill" className="mb-1.5 block text-[12px] font-bold text-[#10122F] dark:text-white">
            Required Technical Skill
          </label>
          <select
            id="cf-skill"
            value={draft.skill}
            onChange={(e) => update("skill", e.target.value)}
            className="corp-input w-full px-3 py-2 text-[13px]"
          >
            <option value="all">Any Skill</option>
            {skills.map((sk) => (
              <option key={sk} value={sk}>
                {sk}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="cf-cert" className="mb-1.5 block text-[12px] font-bold text-[#10122F] dark:text-white">
            Certification Track
          </label>
          <select
            id="cf-cert"
            value={draft.certification}
            onChange={(e) => update("certification", e.target.value)}
            className="corp-input w-full px-3 py-2 text-[13px]"
          >
            <option value="all">Any Certification</option>
            {certifications.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {Array.isArray(interests) && interests.length > 0 && (
          <div>
            <label htmlFor="cf-interest" className="mb-1.5 block text-[12px] font-bold text-[#10122F] dark:text-white">
              Interest Category
            </label>
            <select
              id="cf-interest"
              value={draft.interest}
              onChange={(e) => update("interest", e.target.value)}
              className="corp-input w-full px-3 py-2 text-[13px]"
            >
              <option value="all">All Categories</option>
              {interests.map((intCat) => (
                <option key={intCat} value={intCat}>
                  {intCat}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor="cf-sort" className="mb-1.5 block text-[12px] font-bold text-[#10122F] dark:text-white">
            Sort Results By
          </label>
          <select
            id="cf-sort"
            value={draft.sortBy}
            onChange={(e) => update("sortBy", e.target.value)}
            className="corp-input w-full px-3 py-2 text-[13px]"
          >
            <option value="match">Match Percentage (High → Low)</option>
            <option value="salary">Starting Salary (High → Low)</option>
            <option value="level">Career Level (Entry → Senior)</option>
          </select>
        </div>
      </div>
    </form>
  );
}
