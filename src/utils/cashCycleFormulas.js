/**
 * Pure Working Capital & Cash Conversion Cycle (CCC = DIO + DSO - DPO) formulas.
 */

export function calculateCashConversionCycle({
  openingInventory,
  closingInventory,
  openingReceivables,
  closingReceivables,
  openingPayables,
  closingPayables,
  annualCogs,
  annualCreditSales,
  annualCreditPurchases,
  daysInYear = 365
}) {
  const cogs = Number(annualCogs);
  const sales = Number(annualCreditSales);
  const purchases = Number(annualCreditPurchases);

  if (cogs <= 0 || sales <= 0 || purchases <= 0) {
    return { valid: false, error: "Annual COGS, Credit Sales, and Credit Purchases must exceed zero." };
  }

  const usedAverageBalances =
    openingInventory !== undefined &&
    openingInventory !== "" &&
    openingReceivables !== undefined &&
    openingReceivables !== "" &&
    openingPayables !== undefined &&
    openingPayables !== "";

  const avgInv = usedAverageBalances
    ? (Number(openingInventory) + Number(closingInventory)) / 2
    : Number(closingInventory);
  const avgRec = usedAverageBalances
    ? (Number(openingReceivables) + Number(closingReceivables)) / 2
    : Number(closingReceivables);
  const avgPay = usedAverageBalances
    ? (Number(openingPayables) + Number(closingPayables)) / 2
    : Number(closingPayables);

  if ([avgInv, avgRec, avgPay].some((v) => !Number.isFinite(v) || v < 0)) {
    return { valid: false, error: "Inventory, Receivables, and Payables cannot be negative." };
  }

  const dio = Math.round(((avgInv / cogs) * daysInYear) * 10) / 10;
  const dso = Math.round(((avgRec / sales) * daysInYear) * 10) / 10;
  const dpo = Math.round(((avgPay / purchases) * daysInYear) * 10) / 10;
  const ccc = Math.round((dio + dso - dpo) * 10) / 10;

  let interpretation = "Balanced working capital cycle.";
  if (ccc <= 0) {
    interpretation = "Negative CCC: Supplier credit funds inventory and receivables before cash is tied up.";
  } else if (ccc > 75) {
    interpretation = "Extended CCC (>75 days): Significant working capital cash is tied up in stock and debtors.";
  }

  return {
    valid: true,
    error: null,
    dio,
    dso,
    dpo,
    ccc,
    usedAverageBalances,
    assumptionNote: usedAverageBalances
      ? "Calculated using Average Opening & Closing balances."
      : "Calculated using Closing balances only (simplified assumption).",
    interpretation
  };
}
