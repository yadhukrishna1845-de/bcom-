import React, { useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Download } from "lucide-react";
import companies from "../data/companies.json";
import companyFinancials from "../data/company-financials.json";
import companyQuestions from "../data/company-questions.json";
import BankFinancialStatement from "../components/companies/BankFinancialStatement";
import CorporateFinancialStatement from "../components/companies/CorporateFinancialStatement";
import FinancialTrendCharts from "../components/companies/FinancialTrendCharts";
import CaseQuestionPanel from "../components/companies/CaseQuestionPanel";
import DataInformationPanel from "../components/companies/DataInformationPanel";
import { computeCorporateRatios } from "../utils/financialCalculations";
import { computeBankingRatios } from "../utils/bankingCalculations";
import { formatCrores, formatMultiple, formatPct } from "../utils/financialFormatting";
import { buildCsvString, downloadCsvFile } from "../utils/csvExport";

const LEGACY_COMPANY_ALIASES = {
  reliance: "reliance-industries",
  "hcl-tech": "hcltech",
  mahindra: "mahindra-and-mahindra",
  lt: "larsen-and-toubro",
  britannia: "britannia-industries",
  "sun-pharma": "sun-pharmaceutical"
};

export default function CompanyDetailPage() {
  const { id } = useParams();
  const [selectedYear, setSelectedYear] = useState("FY 2024-25");
  const [basis, setBasis] = useState("consolidated");
  const [activeTab, setActiveTab] = useState("statements");

  const resolvedId = id && LEGACY_COMPANY_ALIASES[id] ? LEGACY_COMPANY_ALIASES[id] : id;
  const company = companies.find((c) => c.id === resolvedId);

  const financials = company ? companyFinancials[company.id] : null;
  const questions = company ? companyQuestions[company.id] || [] : [];

  const yearIndex = company?.availableYears?.indexOf(selectedYear) ?? -1;
  const prevYear = company && yearIndex > 0 ? company.availableYears[yearIndex - 1] : null;
  const basisMap = financials?.[basis] || financials?.consolidated || {};
  const yearData = basisMap[selectedYear];
  const prevYearData = prevYear ? basisMap[prevYear] : null;

  const computedRatios = useMemo(() => {
    if (!company || !yearData) return [];
    if (company.statementFormat === "bank") {
      return computeBankingRatios(yearData, company.companyType);
    }
    return computeCorporateRatios(yearData, prevYearData);
  }, [company, yearData, prevYearData]);

  if (id && LEGACY_COMPANY_ALIASES[id]) {
    return <Navigate to={`/companies/${LEGACY_COMPANY_ALIASES[id]}`} replace />;
  }

  if (!company) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="corp-card p-8">
          <AlertTriangle className="mx-auto h-10 w-10 text-[#7957F5]" />
          <h1 className="type-page mt-4 text-[#10122F] dark:text-white">
            Company Not Found (404)
          </h1>
          <p className="mt-2 text-[14px] text-[#626879] dark:text-[#D4D7E5]">
            No company matched <code className="rounded bg-[#F7F8FC] px-1.5 py-0.5 font-mono text-xs dark:bg-[#171D58]">{id}</code> inside the 26-company library.
          </p>
          <Link
            to="/companies"
            className="mt-6 inline-flex items-center gap-1.5 rounded-[10px] bg-[#1A7DF0] px-4 py-2 text-[13px] font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Company Library
          </Link>
        </div>
      </div>
    );
  }

  const isBank = company.statementFormat === "bank";
  const inc = yearData?.incomeStatement || {};
  const bs = yearData?.balanceSheet || {};
  const ind = yearData?.bankingIndicators || {};

  const handleExportCsv = (stmtType) => {
    const metaHeaders = ["Company", "Financial Year", "Basis", "Reporting Unit", "Statement Type", "Source", "Data Status", "Line Item", "Value"];
    const baseRow = [company.name, selectedYear, basis, financials?.unit || "₹ Crore", stmtType, company.sourceInfo, company.dataStatus];
    let rows = [];

    if (stmtType === "Income Statement") {
      rows = Object.entries(inc).map(([k, v]) => [...baseRow, k, v ?? "Not available"]);
    } else if (stmtType === "Balance Sheet") {
      rows = Object.entries(bs).map(([k, v]) => [...baseRow, k, v ?? "Not available"]);
    } else if (stmtType === "Cash Flow Statement" && yearData?.cashFlowStatement) {
      rows = Object.entries(yearData.cashFlowStatement).map(([k, v]) => [...baseRow, k, v ?? "Not available"]);
    } else if (stmtType === "Financial Ratios") {
      rows = computedRatios.map((r) => [...baseRow, `${r.name} (${r.sourceKind})`, r.value === null ? "Not available" : `${r.value} ${r.unit}`]);
    } else {
      const years = company.availableYears || [];
      const sumHeaders = ["Company", "Basis", "Reporting Unit", "Statement Type", "Source", "Data Status", "Metric", ...years];
      const sumRows = [
        [
          company.name, basis, financials?.unit || "₹ Crore", "Three-Year Financial Summary", company.sourceInfo, company.dataStatus,
          isBank ? "Total Income" : "Revenue from Operations",
          ...years.map((y) => basisMap[y]?.incomeStatement?.[isBank ? "totalIncome" : "revenueFromOperations"] ?? "N/A")
        ],
        [
          company.name, basis, financials?.unit || "₹ Crore", "Three-Year Financial Summary", company.sourceInfo, company.dataStatus,
          "Net Profit",
          ...years.map((y) => basisMap[y]?.incomeStatement?.netProfit ?? "N/A")
        ],
        [
          company.name, basis, financials?.unit || "₹ Crore", "Three-Year Financial Summary", company.sourceInfo, company.dataStatus,
          "Total Assets",
          ...years.map((y) => basisMap[y]?.balanceSheet?.totalAssets ?? "N/A")
        ]
      ];
      downloadCsvFile(`${company.id}_3Year_Summary.csv`, buildCsvString(sumHeaders, sumRows));
      return;
    }

    downloadCsvFile(`${company.id}_${stmtType.replace(/\s+/g, "_")}_${selectedYear}.csv`, buildCsvString(metaHeaders, rows));
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header & Overview */}
      <div className="corp-bento-ice p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/companies" className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#7957F5] hover:underline dark:text-[#15D4D9]">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Company Library
          </Link>
          <span className="rounded-full border border-[#080B35]/15 bg-[#F7F8FC] px-3 py-1 text-[11px] font-bold text-[#7957F5] dark:bg-[#171D58] dark:text-[#D4D7E5]">
            {company.dataStatus}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div className="flex max-w-3xl items-start gap-4">
            <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-sm font-extrabold text-white ${company.logoColor}`}>
              {company.logoInitials}
            </span>
            <div>
              <h1 className="type-page text-[#10122F] dark:text-white">
                {company.name}
              </h1>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-[#626879] dark:text-[#D4D7E5]">
                <span className="font-semibold text-[#10122F] dark:text-white">{company.sector}</span>
                <span>&bull; {company.companyType}</span>
                <span>&bull; {company.headquarters}</span>
              </p>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[#10122F] dark:text-white">
                {company.businessOverview}
              </p>
            </div>
          </div>

          <Link
            to={`/companies/compare?ids=${company.id},${isBank ? (company.id === "sbi" ? "hdfc-bank" : "sbi") : company.id === "tcs" ? "infosys" : "tcs"}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1A7DF0] px-5 py-2.5 text-[12px] font-bold text-white transition hover:bg-[#7957F5]"
          >
            Compare Peers
          </Link>
        </div>

        <div className="mt-5 grid gap-4 border-t border-[#080B35]/12 pt-4 text-[13px] dark:border-white/15 sm:grid-cols-2">
          <div>
            <p className="font-bold text-[#10122F] dark:text-white">Products &amp; Services</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {company.productsAndServices.map((p) => (
                <span key={p} className="rounded-lg bg-[#F7F8FC] px-2.5 py-1 text-[12px] font-medium text-[#10122F] dark:bg-[#171D58] dark:text-white">
                  {p}
                </span>
              ))}
            </div>
          </div>
          <div>
            <p className="font-bold text-[#10122F] dark:text-white">Business Model</p>
            <p className="mt-1.5 text-[#626879] dark:text-[#D4D7E5]">{company.businessModel}</p>
          </div>
        </div>
      </div>

      {/* Period / Basis Controls & Summary Cards */}
      <div className="corp-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 text-[12px]">
          <div className="flex flex-wrap gap-2">
            {(company.availableYears || []).map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                className={`rounded-full px-4 py-2 font-bold transition ${
                  selectedYear === yr
                    ? "bg-[#1A7DF0] text-white dark:bg-[#1A7DF0]"
                    : "border border-[#080B35]/12 text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:text-white"
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            {["consolidated", "standalone"].map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBasis(b)}
                className={`rounded-full px-4 py-1.5 font-semibold capitalize transition ${
                  basis === b
                    ? "bg-[#1A7DF0] text-white"
                    : "border border-[#080B35]/12 text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:text-white"
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>

        {/* Summary KPI Grid */}
        <div className="grid gap-3 text-[12px] sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-3 dark:border-white/15 dark:bg-[#080B35]">
            <span className="text-[#626879] dark:text-[#D4D7E5]">{isBank ? "Total Income" : "Revenue from Ops"}</span>
            <strong className="mt-0.5 block text-[14px] tabular-nums text-[#10122F] dark:text-white">{formatCrores(isBank ? inc.totalIncome : inc.revenueFromOperations)}</strong>
          </div>
          <div className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-3 dark:border-white/15 dark:bg-[#080B35]">
            <span className="text-[#626879] dark:text-[#D4D7E5]">{isBank ? "Net Interest Income" : "Operating Profit"}</span>
            <strong className="mt-0.5 block text-[14px] tabular-nums text-[#10122F] dark:text-white">{formatCrores(isBank ? ind.nii : inc.operatingProfit)}</strong>
          </div>
          <div className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-3 dark:border-white/15 dark:bg-[#080B35]">
            <span className="text-[#626879] dark:text-[#D4D7E5]">{isBank ? "NIM %" : "EBITDA"}</span>
            <strong className="mt-0.5 block text-[14px] tabular-nums text-[#7957F5] dark:text-[#15D4D9]">{isBank ? formatPct(ind.nimPct) : formatCrores(inc.ebitda)}</strong>
          </div>
          <div className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-3 dark:border-white/15 dark:bg-[#080B35]">
            <span className="text-[#626879] dark:text-[#D4D7E5]">Profit Before Tax</span>
            <strong className="mt-0.5 block text-[14px] tabular-nums text-[#10122F] dark:text-white">{formatCrores(inc.profitBeforeTax)}</strong>
          </div>
          <div className="rounded-xl border border-[#080B35]/15 bg-[#F7F8FC] p-3 dark:bg-[#171D58]">
            <span className="text-[#7957F5] dark:text-[#15D4D9]">Net Profit</span>
            <strong className="mt-0.5 block text-[14px] tabular-nums text-[#7957F5] dark:text-[#15D4D9]">{formatCrores(inc.netProfit)}</strong>
          </div>
          <div className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-3 dark:border-white/15 dark:bg-[#080B35]">
            <span className="text-[#626879] dark:text-[#D4D7E5]">Total Assets</span>
            <strong className="mt-0.5 block text-[14px] tabular-nums text-[#10122F] dark:text-white">{formatCrores(bs.totalAssets)}</strong>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist">
        {[
          { id: "statements", label: "Financial Statements" },
          { id: "ratios", label: "Financial Ratio Analysis" },
          { id: "charts", label: "Three-Year Trend Charts" },
          { id: "questions", label: `Case Questions (${questions.length})` },
          { id: "data", label: "Data Info & CSV Export" }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-full px-4 py-2 text-[12px] font-bold transition ${
              activeTab === tab.id
                ? "bg-[#1A7DF0] text-white shadow-sm"
                : "border border-[#080B35]/12 bg-white text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "statements" && (
        isBank ? (
          <BankFinancialStatement yearData={yearData} year={selectedYear} basis={basis} companyType={company.companyType} />
        ) : (
          <CorporateFinancialStatement yearData={yearData} year={selectedYear} basis={basis} />
        )
      )}

      {activeTab === "ratios" && (
        <div className="corp-card p-6">
          <h3 className="type-card text-[#10122F] dark:text-white">
            {isBank ? "Banking Performance & Regulatory Ratios" : "Corporate Profitability, Liquidity, Solvency & Efficiency Ratios"} ({selectedYear}, {basis})
          </h3>
          <div className="mt-4 grid gap-3.5 text-[12px] md:grid-cols-2 lg:grid-cols-3">
            {computedRatios.map((r) => (
              <div key={r.id} className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-4 dark:border-white/15 dark:bg-[#080B35]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-bold text-[#10122F] dark:text-white">{r.name}</span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#626879] dark:bg-[#111648] dark:text-[#D4D7E5]">
                    {r.sourceKind}
                  </span>
                </div>
                <p className="mt-1.5 font-display text-xl font-extrabold tabular-nums text-[#7957F5] dark:text-[#15D4D9]">
                  {r.value === null
                    ? "Not available"
                    : r.unit === "%"
                    ? formatPct(r.value)
                    : r.unit === "x"
                    ? formatMultiple(r.value)
                    : formatCrores(r.value)}
                </p>
                <p className="mt-1 font-mono text-[10px] text-[#626879] dark:text-[#D4D7E5]">{r.formula}</p>
                <p className="mt-1.5 text-[#10122F] dark:text-white">{r.explanation}</p>
                <p className="mt-1 font-semibold text-[#7957F5] dark:text-[#15D4D9]">{r.interpretation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "charts" && (
        <FinancialTrendCharts company={company} financials={financials} basis={basis} />
      )}

      {activeTab === "questions" && (
        <CaseQuestionPanel companyId={company.id} companyName={company.shortName} questions={questions} />
      )}

      {activeTab === "data" && (
        <div className="space-y-4">
          <DataInformationPanel company={company} financials={financials} selectedYear={selectedYear} basis={basis} />
          <div className="corp-card p-6 text-[13px]">
            <h3 className="type-card text-[#10122F] dark:text-white">Export Financial Statements &amp; Ratios (CSV)</h3>
            <p className="mt-1 text-[#626879] dark:text-[#D4D7E5]">
              Every exported CSV includes Company Name, Financial Year, Reporting Basis, Unit, Source, and Sample/Verified Data Status metadata.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {["Income Statement", "Balance Sheet", ...(isBank ? [] : ["Cash Flow Statement"]), "Financial Ratios", "Three-Year Financial Summary"].map((stmt) => (
                <button
                  key={stmt}
                  type="button"
                  onClick={() => handleExportCsv(stmt)}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#080B35]/12 bg-white px-3.5 py-2 text-[12px] font-semibold text-[#10122F] transition hover:border-[#15D4D9] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#171D58] dark:text-white"
                >
                  <Download className="h-3.5 w-3.5 text-[#7957F5] dark:text-[#15D4D9]" />
                  Export {stmt}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
