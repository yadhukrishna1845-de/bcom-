/**
 * Pure EOQ, Reorder Point, and Multi-Month Inventory Simulation Engine.
 */

export function calculateEOQ({ annualDemand, orderingCost, holdingCostPerUnit, workingDaysPerYear = 300 }) {
  const D = Number(annualDemand);
  const S = Number(orderingCost);
  const H = Number(holdingCostPerUnit);
  const days = Number(workingDaysPerYear);

  if (!Number.isFinite(D) || D <= 0) {
    return { valid: false, error: "Annual demand must be greater than zero." };
  }
  if (!Number.isFinite(S) || S < 0) {
    return { valid: false, error: "Ordering cost cannot be negative." };
  }
  if (!Number.isFinite(H) || H <= 0) {
    return { valid: false, error: "Annual holding cost per unit must be greater than zero (cannot divide by zero)." };
  }
  if (!Number.isFinite(days) || days <= 0) {
    return { valid: false, error: "Working days per year must be greater than zero." };
  }

  const eoqExact = Math.sqrt((2 * D * S) / H);
  const eoq = Math.round(eoqExact);
  const ordersPerYear = Math.round((D / Math.max(1, eoq)) * 100) / 100;
  const totalOrderingCost = Math.round((D / Math.max(1, eoq)) * S);
  const totalHoldingCost = Math.round((eoq / 2) * H);
  const totalRelevantCost = totalOrderingCost + totalHoldingCost;
  const dailyDemand = Math.round((D / days) * 100) / 100;

  const comparison = [0.5, 0.75, 1, 1.25, 1.5].map((mult) => {
    const qty = Math.max(1, Math.round(eoq * mult));
    const ordC = Math.round((D / qty) * S);
    const holdC = Math.round((qty / 2) * H);
    return {
      label: mult === 1 ? "EOQ Optimal" : `${Math.round(mult * 100)}% of EOQ`,
      qty,
      orderingCost: ordC,
      holdingCost: holdC,
      totalCost: ordC + holdC
    };
  });

  return {
    valid: true,
    error: null,
    eoq,
    eoqExact: Math.round(eoqExact * 100) / 100,
    ordersPerYear,
    totalOrderingCost,
    totalHoldingCost,
    totalRelevantCost,
    dailyDemand,
    comparison
  };
}

export function calculateReorderPoint({ dailyDemand, leadTimeDays, safetyStock = 0 }) {
  const dd = Number(dailyDemand);
  const lt = Number(leadTimeDays);
  const ss = Number(safetyStock);

  if (!Number.isFinite(dd) || dd < 0) return { valid: false, error: "Daily demand cannot be negative." };
  if (!Number.isFinite(lt) || lt <= 0) return { valid: false, error: "Supplier lead time must be positive." };
  if (!Number.isFinite(ss) || ss < 0) return { valid: false, error: "Safety stock cannot be negative." };

  const leadTimeDemand = Math.round(dd * lt);
  const reorderPoint = leadTimeDemand + Math.round(ss);

  return {
    valid: true,
    error: null,
    leadTimeDemand,
    safetyStock: Math.round(ss),
    reorderPoint
  };
}

export function simulateMonthlyInventory({
  months = 12,
  initialStock,
  dailyDemand,
  leadTimeDays,
  safetyStock,
  orderQty,
  monthlyMultipliers = [],
  delayMonths = []
}) {
  const ropRes = calculateReorderPoint({ dailyDemand, leadTimeDays, safetyStock });
  if (!ropRes.valid) return ropRes;
  if (Number(initialStock) < 0 || Number(orderQty) <= 0) {
    return { valid: false, error: "Initial stock cannot be negative and order quantity must be positive." };
  }

  let stock = Number(initialStock);
  const rop = ropRes.reorderPoint;
  const q = Number(orderQty);
  let stockouts = 0;
  let totalOrdersPlaced = 0;
  let excessMonths = 0;
  const timeline = [];

  for (let m = 1; m <= months; m++) {
    const mult = monthlyMultipliers[m - 1] ?? 1;
    const monthDemand = Math.round(Number(dailyDemand) * 25 * mult);
    const hasDelay = delayMonths.includes(m);
    const opening = stock;

    // Order placement triggered if stock at start or mid-month falls <= ROP
    let orderPlaced = false;
    let received = 0;
    if (stock - monthDemand * 0.5 <= rop) {
      orderPlaced = true;
      totalOrdersPlaced += 1;
      // Delay reduces immediate month receipt to half or pushes to next replenishment
      received = hasDelay ? Math.round(q * 0.4) : q;
    }

    const available = stock + received;
    let unmet = 0;
    if (available < monthDemand) {
      unmet = monthDemand - available;
      stockouts += 1;
      stock = 0;
    } else {
      stock = available - monthDemand;
    }

    if (stock > safetyStock + q) excessMonths += 1;

    timeline.push({
      month: `M${m}`,
      openingStock: opening,
      demand: monthDemand,
      received,
      closingStock: stock,
      reorderPoint: rop,
      stockoutUnits: unmet,
      orderPlaced,
      hasDelay
    });
  }

  return {
    valid: true,
    error: null,
    reorderPoint: rop,
    stockouts,
    excessMonths,
    totalOrdersPlaced,
    endingStock: stock,
    timeline
  };
}
