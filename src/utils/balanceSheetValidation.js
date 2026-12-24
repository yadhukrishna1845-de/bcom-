/**
 * Pure Balance Sheet Reconciliation Validator (NO plug adjustments).
 */

export function validateBalanceSheet(balanceSheet, tolerance = 0.05) {
  if (!balanceSheet) {
    return { valid: false, balanced: false, difference: 0, error: "Missing Balance Sheet object." };
  }
  const assets =
    Number(balanceSheet.cash || 0) +
    Number(balanceSheet.accountsReceivable || 0) +
    Number(balanceSheet.inventory || 0) +
    Number(balanceSheet.otherCurrentAssets || 0) +
    Number(balanceSheet.ppeNet || 0);

  const liabilities =
    Number(balanceSheet.accountsPayable || 0) +
    Number(balanceSheet.shortTermDebt || 0) +
    Number(balanceSheet.longTermDebt || 0) +
    Number(balanceSheet.otherLiabilities || 0);

  const equity =
    Number(balanceSheet.shareCapital || 0) + Number(balanceSheet.retainedEarnings || 0);

  const difference = Math.round((assets - (liabilities + equity)) * 100) / 100;
  const balanced = Math.abs(difference) <= Number(tolerance);

  const diagnostics = [];
  if (!balanced) {
    diagnostics.push(`Assets (₹${assets.toFixed(2)}) != Liabilities + Equity (₹${(liabilities + equity).toFixed(2)}).`);
    diagnostics.push("Inspect whether Net Income flowed into Retained Earnings, or whether Cash matches Closing Cash from Cash Flow Statement.");
  }

  return {
    valid: true,
    balanced,
    totalAssets: Math.round(assets * 100) / 100,
    totalLiabilities: Math.round(liabilities * 100) / 100,
    totalEquity: Math.round(equity * 100) / 100,
    difference,
    diagnostics
  };
}
