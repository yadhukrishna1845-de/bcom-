import React, { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, ArrowLeft, Download, Plus, Trash2, X } from "lucide-react";
import companies from "../data/companies.json";
import companyFinancials from "../data/company-financials.json";
import { buildCompanyComparison } from "../utils/companyComparison";
import { formatCrores, formatMultiple, formatPct } from "../utils/financialFormatting";
import { buildCsvString, downloadCsvFile } from "../utils/csvExport";

const COMPARE_KEY = "bcom_compare_company_ids_v1";

export default function CompanyComparePage() {
  const [searchParams] = useSearchParams();
  const [selectedIds, setSelectedIds] = useState(() => {
    const fromQuery = (searchParams.get("ids") || "")
      .split(",")
      .map((s) => s.trim())
      .filter((id) => companies.some((c) => c.id === id));
    if (fromQuery.length >= 2) return fromQuery.slice(0, 4);
    try {
      const saved = JSON.parse(localStorage.getItem(COMPARE_KEY) || "[]");
      if (Array.isArray(saved) && saved.length >= 2) return saved.slice(0, 4);
    } catch {}
    return ["tcs", "infosys"];
  });

  const [year, setYear] = useState("FY 2024-25");
  const [basis, setBasis] = useState("consolidated");
  const [addSearch, setAddSearch] = useState("");

  const prevYear = year === "FY 2024-25" ? "FY 2023-24" : year === "FY 2023-24" ? "FY 2022-23" : "FY 2022-23";

  const selectedCompanies = useMemo(
    () => selectedIds.map((id) => companies.find((c) => c.id === id)).filter(Boolean),
    [selectedIds]
  );

  const comparison = useMemo(
    () =>
      buildCompanyComparison({
        selectedCompanies,
        financialsMap: companyFinancials,
        year,
        prevYear,
        basis
      }),
    [selectedCompanies, year, prevYear, basis]
  );

  const updateSelection = (next) => {
    setSelectedIds(next);
    try {
      localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
    } catch {}
  };

  const handleAddCompany = (id) => {
    if (selectedIds.includes(id) || selectedIds.length >= 4) return;
    updateSelection([...selectedIds, id]);
    setAddSearch("");
  };

  const handleRemoveCompany = (id) => {
    updateSelection(selectedIds.filter((x) => x !== id));
  };

  const handleClear = () => {
    updateSelection([]);
  };

  const addCandidates = useMemo(() => {
    const q = addSearch.trim().toLowerCase();
    return companies
      .filter((c) => !selectedIds.includes(c.id))
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.sector.toLowerCase().includes(q))
      .slice(0, 6);
  }, [addSearch, selectedIds]);

  const barChartData = useMemo(() => {
    if (!comparison.valid) return [];
    return comparison.snapshots.map((s) => ({
      name: s.company.shortName,
      topLine: s.topLineValue,
      netProfit: s.netProfit
    }));
  }, [comparison]);

  const trendComparisonData = useMemo(() => {
    const yrs = ["FY 2022-23", "FY 2023-24", "FY 2024-25"];
    return yrs.map((yr) => {
      const row = { year: yr };
      selectedCompanies.forEach((c) => {
        const yData = companyFinancials[c.id]?.[basis]?.[yr];
        row[c.shortName] =
          c.statementFormat === "bank"
            ? yData?.incomeStatement?.totalIncome ?? null
            : yData?.incomeStatement?.revenueFromOperations ?? null;
      });
      return row;
    });
  }, [selectedCompanies, basis]);

  const handleExportComparisonCsv = () => {
    if (!comparison.valid) return;
    const headers = ["Company", "Sector", "Format", "Year", "Basis", "Unit", "Status", "Revenue / Total Income", "Net Profit", "YoY Growth %", "Total Assets", "ROA %", "ROE %"];
    const rows = comparison.snapshots.map((s) => [
      s.company.name,
      s.company.sector,
      s.format,
      year,
      basis,
      s.unit,
      s.company.dataStatus,
      s.topLineValue,
      s.netProfit,
      s.topLineGrowthPct ?? "N/A",
      s.totalAssets,
      s.roaPct ?? "N/A",
      s.roePct ?? "N/A"
    ]);
    downloadCsvFile(`Company_Comparison_${year}.csv`, buildCsvString(headers, rows));
  };

  const LINE_COLORS = ["#7957F5", "#080B35", "#080B35", "#080B35"];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="corp-bento-ice p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link to="/companies" className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#7957F5] hover:underline dark:text-[#15D4D9]">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Company Library
            </Link>
            <h1 className="type-page mt-2 text-[#10122F] dark:text-white">
              Company Comparison Workspace (2–4 Companies)
            </h1>
          </div>
          <div className="flex flex-wrap gap-2 text-[12px]">
            <select aria-label="Comparison Year" value={year} onChange={(e) => setYear(e.target.value)} className="corp-input px-3 py-2 font-semibold">
              <option value="FY 2024-25">FY 2024-25</option>
              <option value="FY 2023-24">FY 2023-24</option>
              <option value="FY 2022-23">FY 2022-23</option>
            </select>
            <select aria-label="Comparison Basis" value={basis} onChange={(e) => setBasis(e.target.value)} className="corp-input px-3 py-2 font-semibold">
              <option value="consolidated">Consolidated</option>
              <option value="standalone">Standalone</option>
            </select>
            {comparison.valid && (
              <button type="button" onClick={handleExportComparisonCsv} className="inline-flex items-center gap-1 rounded-[10px] bg-[#1A7DF0] px-3.5 py-2 font-bold text-white hover:bg-[#7957F5]">
                <Download className="h-3.5 w-3.5" /> Export Comparison CSV
              </button>
            )}
            <button type="button" onClick={handleClear} className="inline-flex items-center gap-1 rounded-[10px] border border-rose-200 px-3 py-2 font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-300">
              <Trash2 className="h-3.5 w-3.5" /> Clear Comparison
            </button>
          </div>
        </div>

        {/* Selected Chips + Search Picker */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {selectedCompanies.map((c) => (
            <span key={c.id} className="inline-flex items-center gap-1.5 rounded-full bg-[#F7F8FC] px-3.5 py-1.5 text-[12px] font-bold text-[#7957F5] dark:bg-[#171D58] dark:text-[#15D4D9]">
              {c.shortName} ({c.sector})
              <button type="button" onClick={() => handleRemoveCompany(c.id)} aria-label={`Remove ${c.shortName}`} className="rounded-full p-0.5 hover:bg-[#7957F5]/15">
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>

        {selectedIds.length < 4 && (
          <div className="mt-4 space-y-2.5 text-[12px]">
            <input
              type="text"
              value={addSearch}
              onChange={(e) => setAddSearch(e.target.value)}
              placeholder="Search any of 26 companies to add (max 4)..."
              className="corp-input w-full max-w-md px-3 py-2"
            />
            <div className="flex flex-wrap gap-1.5">
              {addCandidates.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleAddCompany(c.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#080B35]/12 bg-[#F7F8FC] px-2.5 py-1 font-semibold text-[#10122F] transition hover:border-[#15D4D9] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#080B35] dark:text-white"
                >
                  <Plus className="h-3 w-3 text-[#7957F5]" /> {c.shortName}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Warnings & Validation */}
      {!comparison.valid && (
        <div className="rounded-2xl border border-[#080B35]/15 bg-[#F7F8FC] p-6 text-[14px] text-[#7957F5] dark:border-[#15D4D9]/35 dark:bg-[#171D58] dark:text-[#D4D7E5]">
          {comparison.error} Use the quick-add buttons above to pick at least 2 companies.
        </div>
      )}

      {comparison.warnings?.map((w) => (
        <div key={w} className="flex items-start gap-2.5 rounded-xl border border-[#080B35]/15 bg-[#F7F8FC] px-4 py-3 text-[12px] font-medium text-[#7957F5] dark:border-[#15D4D9]/35 dark:bg-[#171D58] dark:text-[#D4D7E5]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#7957F5]" />
          <span>{w}</span>
        </div>
      ))}

      {comparison.valid && (
        <>
          {/* Side-by-Side Table */}
          <div className="corp-card p-6">
            <h2 className="type-card text-[#10122F] dark:text-white">
              Side-by-Side Financial Comparison ({year}, {basis}, ₹ Crore)
            </h2>
            <div className="table-scroll mt-4">
              <table className="min-w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#080B35]/12 text-[#626879] dark:border-white/15">
                    <th className="py-2.5 pr-3">Metric</th>
                    {comparison.snapshots.map((s) => (
                      <th key={s.company.id} className="px-3 py-2.5 text-right font-bold text-[#10122F] dark:text-white">
                        {s.company.shortName}
                        <span className="block text-[11px] font-normal text-[#626879] dark:text-[#D4D7E5]">{s.company.sector}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E8ED] tabular-nums dark:divide-[#080B35]">
                  {[
                    ["Top Line (Corp Revenue / Bank Total Income)", (s) => `${formatCrores(s.topLineValue)} (${s.format === "bank" ? "Bank Inc" : "Corp Rev"})`],
                    ["YoY Top-Line Growth %", (s) => formatPct(s.topLineGrowthPct)],
                    ["Net Profit (₹ Cr)", (s) => formatCrores(s.netProfit)],
                    ["Total Assets (₹ Cr)", (s) => formatCrores(s.totalAssets)],
                    ["Return on Assets (ROA %)", (s) => formatPct(s.roaPct)],
                    ["Return on Equity (ROE %)", (s) => formatPct(s.roePct)],
                    ["Corporate Operating Margin %", (s) => (s.format === "corporate" ? formatPct(s.opmPct) : "N/A (Bank)")],
                    ["Corporate Net Margin %", (s) => (s.format === "corporate" ? formatPct(s.npmPct) : "N/A (Bank)")],
                    ["Corporate Debt-to-Equity", (s) => (s.format === "corporate" ? formatMultiple(s.debtToEquity) : "N/A (Bank)")],
                    ["Bank Net Interest Margin %", (s) => (s.format === "bank" ? formatPct(s.nimPct) : "N/A (Corp)")],
                    ["Bank Gross NPA %", (s) => (s.format === "bank" ? formatPct(s.gnpaPct) : "N/A (Corp)")],
                    ["Bank Capital Adequacy (CRAR %)", (s) => (s.format === "bank" ? formatPct(s.carPct) : "N/A (Corp)")]
                  ].map(([lbl, getter]) => (
                    <tr key={lbl} className="hover:bg-[#F3F4F8]/40 dark:hover:bg-[#171D58]/40">
                      <td className="py-2.5 pr-3 font-medium text-[#10122F] dark:text-white">{lbl}</td>
                      {comparison.snapshots.map((s) => (
                        <td key={s.company.id} className="px-3 py-2.5 text-right">{getter(s)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Comparison Charts */}
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="corp-card p-6">
              <h3 className="type-card text-[#10122F] dark:text-white">Scale Comparison — {year} (₹ Cr)</h3>
              <div className="mt-4 h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barChartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="topLine" name="Revenue / Total Income" fill="#7957F5" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="netProfit" name="Net Profit" fill="#080B35" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="corp-card p-6">
              <h3 className="type-card text-[#10122F] dark:text-white">Three-Year Top-Line Trajectory (₹ Cr)</h3>
              <div className="mt-4 h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendComparisonData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    {selectedCompanies.map((c, idx) => (
                      <Line key={c.id} type="monotone" dataKey={c.shortName} stroke={LINE_COLORS[idx % LINE_COLORS.length]} strokeWidth={2.5} />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
