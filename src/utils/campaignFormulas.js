/**
 * Pure Digital Marketing Campaign & ROI Calculation Engine.
 */

export function calculateCampaignMetrics({
  budget,
  impressions,
  clicks,
  conversions,
  aov,
  productCostPerConversion = 0
}) {
  const spend = Number(budget);
  const imp = Number(impressions);
  const clk = Number(clicks);
  const conv = Number(conversions);
  const orderVal = Number(aov);
  const unitCogs = Number(productCostPerConversion) || 0;

  if (!Number.isFinite(spend) || spend <= 0) {
    return { valid: false, error: "Campaign budget/spend must be greater than zero." };
  }
  if (!Number.isFinite(imp) || imp <= 0) {
    return { valid: false, error: "Impressions must be greater than zero." };
  }
  if (!Number.isFinite(clk) || clk <= 0 || clk > imp) {
    return { valid: false, error: "Clicks must exceed zero and cannot exceed Impressions." };
  }
  if (!Number.isFinite(conv) || conv < 0 || conv > clk) {
    return { valid: false, error: "Conversions cannot be negative or exceed Clicks." };
  }
  if (!Number.isFinite(orderVal) || orderVal < 0 || unitCogs < 0) {
    return { valid: false, error: "Average Order Value and Product Cost cannot be negative." };
  }

  const ctrPct = Math.round(((clk / imp) * 100) * 100) / 100;
  const conversionRatePct = Math.round(((conv / clk) * 100) * 100) / 100;
  const cpc = Math.round((spend / clk) * 100) / 100;
  const cpa = conv > 0 ? Math.round((spend / conv) * 100) / 100 : null;

  const revenue = Math.round(conv * orderVal);
  const productCosts = Math.round(conv * unitCogs);
  const totalCost = spend + productCosts;
  const netProfit = revenue - totalCost;

  const roas = Math.round((revenue / spend) * 100) / 100;
  const roiPct = totalCost > 0 ? Math.round(((netProfit / totalCost) * 100) * 10) / 10 : 0;

  return {
    valid: true,
    error: null,
    spend,
    impressions: imp,
    clicks: clk,
    conversions: conv,
    revenue,
    productCosts,
    totalCost,
    netProfit,
    ctrPct,
    conversionRatePct,
    cpc,
    cpa,
    roas,
    roiPct
  };
}
