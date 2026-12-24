import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Plus, RotateCcw, Search } from "lucide-react";
import companies from "../data/companies.json";
import companyFinancials from "../data/company-financials.json";
import { calculateGrowthPct } from "../utils/financialCalculations";
import { formatCrores, formatPct } from "../utils/financialFormatting";

const SECTORS = [
  "Banking",
  "IT & Technology",
  "FMCG",
  "Automobile & Manufacturing",
  "Pharmaceuticals",
  "Conglomerate, Energy & Telecom"
];

const COMPARE_KEY = "bcom_compare_company_ids_v1";

function loadCompareIds() {
  try {
    const raw = localStorage.getItem(COMPARE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 4) : [];
  } catch {
    return [];
  }
}

export default function CompaniesPage() {
  const [search, setSearch] = useState("");
  const [sectorFilter, setSectorFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [yearFilter, setYearFilter] = useState("FY 2024-25");
  const [sortBy, setSortBy] = useState("name");
  const [compareIds, setCompareIds] = useState(() => loadCompareIds());

  const companyTypes = useMemo(() => [...new Set(companies.map((c) => c.companyType))].sort(), []);

  const sectorCounts = useMemo(() => {
    const map = {};
    SECTORS.forEach((s) => (map[s] = 0));
    companies.forEach((c) => {
      map[c.sector] = (map[c.sector] || 0) + 1;
    });
    return map;
  }, []);

  const enrichedCompanies = useMemo(() => {
    const prevYr = yearFilter === "FY 2024-25" ? "FY 2023-24" : yearFilter === "FY 2023-24" ? "FY 2022-23" : null;
    return companies.map((c) => {
      const fin = companyFinancials[c.id]?.consolidated || {};
      const cur = fin[yearFilter];
      const prev = prevYr ? fin[prevYr] : null;
      const topLine =
        c.statementFormat === "bank"
          ? cur?.incomeStatement?.totalIncome ?? null
          : cur?.incomeStatement?.revenueFromOperations ?? null;
      const prevTop =
        c.statementFormat === "bank"
          ? prev?.incomeStatement?.totalIncome ?? null
          : prev?.incomeStatement?.revenueFromOperations ?? null;
      const netProfit = cur?.incomeStatement?.netProfit ?? null;
      const growthPct = calculateGrowthPct(topLine, prevTop);
      return { ...c, topLine, netProfit, growthPct };
    });
  }, [yearFilter]);

  const filtered = useMemo(() => {
    const cleanSearch = search.replace(/[^\w\s.&'-]/gi, "").trim().toLowerCase();
    return enrichedCompanies
      .filter((c) => {
        if (sectorFilter !== "ALL" && c.sector !== sectorFilter) return false;
        if (typeFilter !== "ALL" && c.companyType !== typeFilter) return false;
        if (
          cleanSearch &&
          !c.name.toLowerCase().includes(cleanSearch) &&
          !c.shortName.toLowerCase().includes(cleanSearch) &&
          !c.sector.toLowerCase().includes(cleanSearch) &&
          !c.headquarters.toLowerCase().includes(cleanSearch)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "revenue") return (b.topLine ?? -Infinity) - (a.topLine ?? -Infinity);
        if (sortBy === "profit") return (b.netProfit ?? -Infinity) - (a.netProfit ?? -Infinity);
        if (sortBy === "growth") return (b.growthPct ?? -Infinity) - (a.growthPct ?? -Infinity);
        return a.name.localeCompare(b.name);
      });
  }, [enrichedCompanies, search, sectorFilter, typeFilter, sortBy]);

  const toggleCompare = (id) => {
    setCompareIds((prev) => {
      let next;
      if (prev.includes(id)) next = prev.filter((x) => x !== id);
      else if (prev.length >= 4) next = [...prev.slice(1), id];
      else next = [...prev, id];
      try {
        localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const clearFilters = () => {
    setSearch("");
    setSectorFilter("ALL");
    setTypeFilter("ALL");
    setYearFilter("FY 2024-25");
    setSortBy("name");
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Bento Header Row */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="corp-bento-ice flex flex-col justify-between p-6 sm:p-8 lg:col-span-2">
          <div>
            <span className="inline-flex items-center rounded-full bg-white/90 px-3.5 py-1 text-[12px] font-bold text-[#7957F5] shadow-sm dark:bg-[#111648] dark:text-[#15D4D9]">
              26 Indian Companies &bull; 6 Sectors
            </span>
            <h1 className="type-page mt-3 text-[#10122F] dark:text-white">
              Company Financial Library
            </h1>
            <p className="mt-2 max-w-2xl text-[15px] text-[#626879] dark:text-[#D4D7E5]">
              Explore and analyse financial performance across industries with separate Banking and Corporate Ind AS statement layouts.
            </p>
          </div>

          {/* Sector Category Chips */}
          <div className="mt-6 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSectorFilter("ALL")}
              className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition ${
                sectorFilter === "ALL"
                  ? "bg-[#1A7DF0] text-white dark:bg-[#1A7DF0]"
                  : "border border-[#080B35]/12 bg-white text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
              }`}
            >
              All Sectors ({companies.length})
            </button>
            {SECTORS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSectorFilter(sec)}
                className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition ${
                  sectorFilter === sec
                    ? "bg-[#1A7DF0] text-white dark:bg-[#1A7DF0]"
                    : "border border-[#080B35]/12 bg-white text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
                }`}
              >
                {sec} ({sectorCounts[sec] || 0})
              </button>
            ))}
          </div>
        </div>

        {/* Right Sapphire Bento Peer Comparison Card */}
        <div className="corp-bento-sapphire flex flex-col justify-between p-6 sm:p-7">
          <div>
            <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-white">
              Peer Comparison Desk
            </span>
            <h2 className="mt-3 font-display text-[22px] font-extrabold text-white">
              Compare 2–4 Companies Side-by-Side
            </h2>
            <div className="mt-4 flex items-center -space-x-2">
              {[
                { abbr: "TCS", bg: "bg-[#7957F5] text-white" },
                { abbr: "SBI", bg: "bg-[#D92BEA] text-white" },
                { abbr: "INF", bg: "bg-[#F04450] text-white" },
                { abbr: "HDF", bg: "bg-[#F4EC00] text-[#080B35]" }
              ].map((c) => (
                <span
                  key={c.abbr}
                  className={`grid h-9 w-9 place-items-center rounded-full text-[10px] font-extrabold ring-2 ring-white/80 ${c.bg}`}
                >
                  {c.abbr}
                </span>
              ))}
              <span className="pl-3.5 text-[12px] font-semibold text-white/90">
                {compareIds.length}/4 selected
              </span>
            </div>
          </div>

          <Link
            to={compareIds.length >= 2 ? `/companies/compare?ids=${compareIds.join(",")}` : "/companies/compare"}
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-bold text-[#10122F] shadow-sm transition hover:bg-[#F3F4F8]"
          >
            Open Compare Desk
          </Link>
        </div>
      </div>

      {/* Search, Type, FY & Sort */}
      <div className="corp-card grid gap-3 p-4 text-[13px] sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#626879]" />
            <input
              type="text"
              aria-label="Search companies by name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company name, sector, or HQ..."
              className="corp-input w-full py-2 pl-9 pr-3 text-[13px]"
            />
          </div>
          <select
            aria-label="Filter by company type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="corp-input px-3 py-2 text-[13px]"
          >
            <option value="ALL">All Company Types</option>
            {companyTypes.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select
            aria-label="Filter by financial year"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="corp-input px-3 py-2 text-[13px]"
          >
            <option value="FY 2024-25">FY 2024-25</option>
            <option value="FY 2023-24">FY 2023-24</option>
            <option value="FY 2022-23">FY 2022-23</option>
          </select>
          <div className="flex gap-2">
            <select
              aria-label="Sort companies"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="corp-input flex-1 px-2.5 py-2 text-[13px]"
            >
              <option value="name">Sort: Name (A-Z)</option>
              <option value="revenue">Sort: Revenue / Income</option>
              <option value="profit">Sort: Net Profit</option>
              <option value="growth">Sort: YoY Growth %</option>
            </select>
            <button
              type="button"
              onClick={clearFilters}
              title="Clear filters"
              className="inline-flex items-center gap-1 rounded-full border border-[#080B35]/12 px-3.5 py-2 text-[12px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:text-white dark:hover:bg-[#171D58]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
      </div>

      {/* Company Grid */}
      {filtered.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => {
            const inCompare = compareIds.includes(c.id);
            return (
              <div key={c.id} className="corp-card corp-card-hover flex min-w-0 flex-col justify-between p-5 sm:p-6">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-[12px] font-extrabold text-white ${c.logoColor}`}>
                        {c.logoInitials}
                      </span>
                      <div>
                        <h2 className="type-card text-[#10122F] dark:text-white">{c.name}</h2>
                        <p className="text-[12px] font-medium text-[#626879] dark:text-[#D4D7E5]">
                          {c.sector} &bull; {c.headquarters}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                    <span className="rounded-full bg-[#F7F8FC] px-2.5 py-0.5 text-[#10122F] dark:bg-[#171D58] dark:text-white">
                      {c.companyType}
                    </span>
                    <span className="rounded-full bg-[#F7F8FC] px-2.5 py-0.5 text-[#7957F5] dark:bg-[#171D58] dark:text-[#D4D7E5]">
                      {c.dataStatus}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-2.5 text-[12px] sm:gap-2 sm:p-3 dark:border-white/15 dark:bg-[#080B35]">
                    <div className="min-w-0">
                      <span className="block truncate text-[10px] font-medium text-[#626879] dark:text-[#D4D7E5]">
                        {c.statementFormat === "bank" ? "Income" : "Revenue"} ({yearFilter.slice(3)})
                      </span>
                      <strong className="mt-0.5 block truncate tabular-nums text-[#10122F] dark:text-white">{formatCrores(c.topLine)}</strong>
                    </div>
                    <div className="min-w-0">
                      <span className="block truncate text-[10px] font-medium text-[#626879] dark:text-[#D4D7E5]">Net Profit</span>
                      <strong className="mt-0.5 block truncate tabular-nums text-[#7957F5] dark:text-[#15D4D9]">{formatCrores(c.netProfit)}</strong>
                    </div>
                    <div className="min-w-0">
                      <span className="block truncate text-[10px] font-medium text-[#626879] dark:text-[#D4D7E5]">YoY Growth</span>
                      <strong className="mt-0.5 block truncate tabular-nums text-[#7957F5] dark:text-[#15D4D9]">{formatPct(c.growthPct, 1)}</strong>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#080B35]/12 pt-3.5 dark:border-white/15">
                  <button
                    type="button"
                    onClick={() => toggleCompare(c.id)}
                    className={`inline-flex min-h-[42px] items-center gap-1 rounded-full px-3.5 py-2 text-[12px] font-semibold transition ${
                      inCompare
                        ? "bg-[#1A7DF0] text-white"
                        : "border border-[#080B35]/12 text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:text-white dark:hover:bg-[#171D58]"
                    }`}
                  >
                    {inCompare ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    {inCompare ? "Added" : "Compare"}
                  </button>

                  <Link
                    to={`/companies/${c.id}`}
                    className="inline-flex min-h-[42px] items-center gap-1 rounded-full bg-[#1A7DF0] px-4 py-2 text-[12px] font-bold text-white transition hover:bg-[#7957F5]"
                  >
                    Financial Profile
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="corp-card p-10 text-center text-[14px] text-[#626879] dark:text-[#D4D7E5]">
          No companies matched the active search and filters. Click Clear to view all 26 companies.
        </div>
      )}
    </div>
  );
}
