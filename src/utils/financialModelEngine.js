/**
 * Pure Integrated Three-Statement Financial Modeling Engine (Years 1–5).
 * Maintains exact double-entry linkages without forced plug adjustments.
 */

const r2 = (n) => Math.round(Number(n) * 100) / 100;

export function runThreeStatementModel({
  yearsCount = 5,
  baseYearRevenue,
  openingBalanceSheet,
  assumptions
}) {
  if (!openingBalanceSheet || !assumptions) {
    return { valid: false, error: "Opening Balance Sheet and Financial Assumptions are required." };
  }
  const baseRev = Number(baseYearRevenue);
  if (!Number.isFinite(baseRev) || baseRev <= 0) {
    return { valid: false, error: "Base Year Revenue must exceed zero." };
  }

  const reqNums = [
    assumptions.revenueGrowthPct,
    assumptions.cogsPctOfRevenue,
    assumptions.opexPctOfRevenue,
    assumptions.depreciationPctOfGrossPpe,
    assumptions.interestRatePct,
    assumptions.taxRatePct,
    assumptions.capexPctOfRevenue,
    assumptions.arDays,
    assumptions.invDays,
    assumptions.apDays
  ];
  if (reqNums.some((v) => !Number.isFinite(Number(v)) || Number(v) < 0)) {
    return { valid: false, error: "Model assumptions must be valid non-negative numbers." };
  }

  const periods = [];
  let prevRev = baseRev;
  let prevBS = {
    cash: r2(openingBalanceSheet.cash),
    accountsReceivable: r2(openingBalanceSheet.accountsReceivable),
    inventory: r2(openingBalanceSheet.inventory),
    otherCurrentAssets: r2(openingBalanceSheet.otherCurrentAssets),
    ppeNet: r2(openingBalanceSheet.ppeNet),
    accountsPayable: r2(openingBalanceSheet.accountsPayable),
    shortTermDebt: r2(openingBalanceSheet.shortTermDebt),
    longTermDebt: r2(openingBalanceSheet.longTermDebt),
    shareCapital: r2(openingBalanceSheet.shareCapital),
    retainedEarnings: r2(openingBalanceSheet.retainedEarnings)
  };

  for (let yr = 1; yr <= yearsCount; yr++) {
    // Income Statement
    const revenue = r2(prevRev * (1 + Number(assumptions.revenueGrowthPct) / 100));
    const cogs = r2(revenue * (Number(assumptions.cogsPctOfRevenue) / 100));
    const grossProfit = r2(revenue - cogs);
    const opex = r2(revenue * (Number(assumptions.opexPctOfRevenue) / 100));
    const ebitda = r2(grossProfit - opex);
    const depreciation = r2(prevBS.ppeNet * (Number(assumptions.depreciationPctOfGrossPpe) / 100));
    const ebit = r2(ebitda - depreciation);
    const openingTotalDebt = r2(prevBS.shortTermDebt + prevBS.longTermDebt);
    const interest = r2(openingTotalDebt * (Number(assumptions.interestRatePct) / 100));
    const pbt = r2(ebit - interest);
    const tax = pbt > 0 ? r2(pbt * (Number(assumptions.taxRatePct) / 100)) : 0;
    const netIncome = r2(pbt - tax);
    const dividends = netIncome > 0 ? r2(netIncome * (Number(assumptions.dividendPayoutPct || 0) / 100)) : 0;

    // Balance Sheet Schedule Drivers
    const capex = r2(revenue * (Number(assumptions.capexPctOfRevenue) / 100));
    const ar = r2((revenue * Number(assumptions.arDays)) / 365);
    const inventory = r2((cogs * Number(assumptions.invDays)) / 365);
    const otherCurrentAssets = prevBS.otherCurrentAssets;
    const ppeNet = r2(prevBS.ppeNet + capex - depreciation);
    const ap = r2((cogs * Number(assumptions.apDays)) / 365);

    const shortTermDebt = prevBS.shortTermDebt;
    const longTermDebt = r2(
      Math.max(
        0,
        prevBS.longTermDebt + Number(assumptions.newDebtIssued || 0) - Number(assumptions.annualDebtRepayment || 0)
      )
    );
    const netDebtChange = r2((shortTermDebt + longTermDebt) - openingTotalDebt);
    const shareCapital = prevBS.shareCapital;
    const retainedEarnings = r2(prevBS.retainedEarnings + netIncome - dividends);

    // Cash Flow Statement (Exact Indirect Linkage)
    const dAr = r2(ar - prevBS.accountsReceivable);
    const dInv = r2(inventory - prevBS.inventory);
    const dAp = r2(ap - prevBS.accountsPayable);
    const cfo = r2(netIncome + depreciation - dAr - dInv + dAp);
    const cfi = r2(-capex);
    const cff = r2(netDebtChange - dividends);
    const netChangeInCash = r2(cfo + cfi + cff);
    const cash = r2(prevBS.cash + netChangeInCash);

    const totalAssets = r2(cash + ar + inventory + otherCurrentAssets + ppeNet);
    const totalLiabilities = r2(ap + shortTermDebt + longTermDebt);
    const totalEquity = r2(shareCapital + retainedEarnings);
    const balanceDiff = r2(totalAssets - (totalLiabilities + totalEquity));

    const period = {
      year: `Year ${yr}`,
      incomeStatement: {
        revenue,
        cogs,
        grossProfit,
        opex,
        ebitda,
        depreciation,
        ebit,
        interest,
        pbt,
        tax,
        netIncome,
        dividends
      },
      balanceSheet: {
        cash,
        accountsReceivable: ar,
        inventory,
        otherCurrentAssets,
        ppeNet,
        totalAssets,
        accountsPayable: ap,
        shortTermDebt,
        longTermDebt,
        totalLiabilities,
        shareCapital,
        retainedEarnings,
        totalEquity,
        balanceDiff
      },
      cashFlow: {
        netIncome,
        depreciation,
        changeInAr: -dAr,
        changeInInv: -dInv,
        changeInAp: dAp,
        cfo,
        capex: -capex,
        cfi,
        debtChange: netDebtChange,
        dividends: -dividends,
        cff,
        netChangeInCash,
        closingCash: cash
      }
    };

    periods.push(period);
    prevRev = revenue;
    prevBS = period.balanceSheet;
  }

  return {
    valid: true,
    error: null,
    periods
  };
}
