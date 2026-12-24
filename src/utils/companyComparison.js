/**
 * Pure Company Comparison & Cross-Sector Compatibility Validator.
 */

import { calculateGrowthPct, computeCorporateRatios } from "./financialCalculations.js";
import { computeBankingRatios } from "./bankingCalculations.js";

export function buildCompanyComparison({
  selectedCompanies = [],
  financialsMap = {},
  year = "FY 2024-25",
  prevYear = "FY 2023-24",
  basis = "consolidated"
}) {
  if (!Array.isArray(selectedCompanies) || selectedCompanies.length < 2) {
    return { valid: false, error: "Select at least 2 companies (up to 4) to compare.", warnings: [], rows: [] };
  }
  if (selectedCompanies.length > 4) {
    return { valid: false, error: "Comparison supports a maximum of 4 companies side-by-side.", warnings: [], rows: [] };
  }

  const formats = new Set(selectedCompanies.map((c) => c.statementFormat));
  const sectors = new Set(selectedCompanies.map((c) => c.sector));
  const isMixedFormat = formats.size > 1;
  const isCrossSector = sectors.size > 1;

  const warnings = [];
  if (isMixedFormat) {
    warnings.push(
      "Format Warning: You combined Banking and Corporate companies. Never compare Bank Interest Income / Customer Deposits directly with Corporate Operating Revenue or Inventory Ratios; incompatible ratios are isolated safely."
    );
  } else if (isCrossSector) {
    warnings.push(
      "Cross-Sector Context Warning: Different industries (e.g., IT vs Auto or Pharma vs FMCG) operate with structurally different asset intensity, margins, and working-capital cycles."
    );
  }

  const snapshots = selectedCompanies.map((comp) => {
    const fin = financialsMap[comp.id];
    const basisObj = fin?.[basis] || fin?.consolidated;
    const curYr = basisObj?.[year];
    const prevYr = basisObj?.[prevYear];
    const unit = fin?.unit || "₹ Crore";

    if (!curYr) {
      return { company: comp, unit, missing: true };
    }

    if (comp.statementFormat === "bank") {
      const ratios = computeBankingRatios(curYr, comp.companyType);
      const findR = (id) => ratios.find((r) => r.id === id)?.value ?? null;
      return {
        company: comp,
        unit,
        basis,
        year,
        format: "bank",
        topLineLabel: "Total Income (Bank)",
        topLineValue: curYr.incomeStatement.totalIncome,
        topLineGrowthPct: calculateGrowthPct(
          curYr.incomeStatement.totalIncome,
          prevYr?.incomeStatement?.totalIncome ?? null
        ),
        netProfit: curYr.incomeStatement.netProfit,
        totalAssets: curYr.balanceSheet.totalAssets,
        totalLiabilities:
          curYr.balanceSheet.deposits + curYr.balanceSheet.borrowings + curYr.balanceSheet.otherLiabilities,
        roaPct: findR("roa"),
        roePct: findR("roe"),
        nimPct: findR("nim"),
        gnpaPct: findR("gnpa"),
        carPct: findR("car"),
        npmPct: null,
        opmPct: null,
        debtToEquity: null
      };
    }

    const ratios = computeCorporateRatios(curYr, prevYr);
    const findR = (id) => ratios.find((r) => r.id === id)?.value ?? null;
    const liab =
      curYr.balanceSheet.longTermBorrowings +
      curYr.balanceSheet.shortTermBorrowings +
      curYr.balanceSheet.tradePayables +
      curYr.balanceSheet.otherLiabilities;

    return {
      company: comp,
      unit,
      basis,
      year,
      format: "corporate",
      topLineLabel: "Revenue from Operations",
      topLineValue: curYr.incomeStatement.revenueFromOperations,
      topLineGrowthPct: calculateGrowthPct(
        curYr.incomeStatement.revenueFromOperations,
        prevYr?.incomeStatement?.revenueFromOperations ?? null
      ),
      netProfit: curYr.incomeStatement.netProfit,
      totalAssets: curYr.balanceSheet.totalAssets,
      totalLiabilities: liab,
      roaPct: findR("roa"),
      roePct: findR("roe"),
      nimPct: null,
      gnpaPct: null,
      carPct: null,
      npmPct: findR("npm"),
      opmPct: findR("opm"),
      debtToEquity: findR("debtToEquity")
    };
  });

  return {
    valid: true,
    error: null,
    isMixedFormat,
    isCrossSector,
    warnings,
    snapshots
  };
}
