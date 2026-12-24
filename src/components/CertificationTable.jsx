import React, { useMemo, useState } from "react";
import { ExternalLink, Search } from "lucide-react";

export default function CertificationTable({ certifications, title = "Certifications & Courses" }) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [diffFilter, setDiffFilter] = useState("All");

  const types = ["All", "Professional Qualification", "Certification", "Short-Term Course"];
  const diffs = ["All", "Beginner", "Intermediate", "Advanced"];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return certifications.filter((c) => {
      if (typeFilter !== "All" && c.type !== typeFilter) return false;
      if (diffFilter !== "All" && c.difficulty !== diffFilter) return false;
      if (q) {
        const hay = `${c.name} ${c.provider} ${c.category} ${c.relevance} ${c.eligibility}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [certifications, search, typeFilter, diffFilter]);

  return (
    <div className="corp-card p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="type-card text-[#10122F] dark:text-white">{title}</h3>
          <p className="mt-1 text-[13px] text-[#626879] dark:text-[#D4D7E5]">
            Professional qualifications (CA/CMA/ACCA/CFA), industry certifications, and short-term courses serve different goals—not every credential is mandatory for entry-level employment.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="relative">
          <label htmlFor="cert-search" className="sr-only">
            Search certifications
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#626879]" />
          <input
            id="cert-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, provider, skill..."
            className="corp-input w-full py-2 pl-9 pr-3 text-[13px]"
          />
        </div>
        <select
          aria-label="Filter by credential type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="corp-input px-3 py-2 text-[13px]"
        >
          {types.map((t) => (
            <option key={t} value={t}>
              {t === "All" ? "All Types" : t}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by difficulty"
          value={diffFilter}
          onChange={(e) => setDiffFilter(e.target.value)}
          className="corp-input px-3 py-2 text-[13px]"
        >
          {diffs.map((d) => (
            <option key={d} value={d}>
              {d === "All" ? "All Difficulty Levels" : d}
            </option>
          ))}
        </select>
      </div>

      <div className="table-scroll mt-5 rounded-xl border border-[#080B35]/12 dark:border-white/15">
        <table className="min-w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="bg-[#F7F8FC] text-[11px] font-bold uppercase tracking-wider text-[#626879] dark:bg-[#171D58] dark:text-[#D4D7E5]">
              <th className="px-4 py-3">Certification</th>
              <th className="px-4 py-3">Issuing Organization</th>
              <th className="px-4 py-3">Type &amp; Level</th>
              <th className="px-4 py-3">Eligibility</th>
              <th className="px-4 py-3">Est. Duration</th>
              <th className="px-4 py-3">Career Relevance</th>
              <th className="px-4 py-3">Official Link</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E8ED] dark:divide-[#080B35]">
            {filtered.length > 0 ? (
              filtered.map((c) => (
                <tr key={c.id} className="transition hover:bg-[#F3F4F8]/50 dark:hover:bg-[#171D58]/50">
                  <td className="px-4 py-3 font-semibold text-[#10122F] dark:text-white">{c.name}</td>
                  <td className="px-4 py-3 text-[#626879] dark:text-[#D4D7E5]">{c.provider}</td>
                  <td className="px-4 py-3">
                    <span className="inline-block rounded-md bg-[#F7F8FC] px-2 py-0.5 text-[11px] font-semibold text-[#10122F] dark:bg-[#171D58] dark:text-white">
                      {c.type}
                    </span>
                    <div className="mt-1 text-[11px] text-[#626879] dark:text-[#D4D7E5]">{c.difficulty}</div>
                  </td>
                  <td className="px-4 py-3 text-[12px] text-[#626879] dark:text-[#D4D7E5]">{c.eligibility}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-[12px] font-medium text-[#10122F] dark:text-white">
                    {c.duration}
                  </td>
                  <td className="px-4 py-3 text-[12px] text-[#626879] dark:text-[#D4D7E5]">{c.relevance}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <a
                      href={c.officialWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#7957F5] hover:underline dark:text-[#15D4D9]"
                    >
                      Visit
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-[13px] text-[#626879] dark:text-[#D4D7E5]">
                  No certifications match your search or filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
