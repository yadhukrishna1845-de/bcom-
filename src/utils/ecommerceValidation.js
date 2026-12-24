/**
 * Pure E-Commerce Order State Transition & Inventory Oversell Validation.
 */

export const ORDER_STAGES = [
  "New Order",
  "Payment Verified",
  "Processing",
  "Packed",
  "Dispatched",
  "Delivered",
  "Cancelled / Returned"
];

export function validateOrderTransition(order, nextStage, inventoryMap = {}) {
  if (!order) return { valid: false, error: "Order record not found." };
  if (!ORDER_STAGES.includes(nextStage)) {
    return { valid: false, error: `Unknown target stage: ${nextStage}` };
  }
  if (order.stage === "Cancelled / Returned" && nextStage !== "Cancelled / Returned") {
    return { valid: false, error: `Order ${order.id} is already Cancelled / Returned and cannot move to ${nextStage}.` };
  }
  if (order.stage === "Delivered" && !["Delivered", "Cancelled / Returned"].includes(nextStage)) {
    return { valid: false, error: `Delivered order ${order.id} can only remain Delivered or enter return handling.` };
  }

  const paidRequiredStages = new Set(["Payment Verified", "Processing", "Packed", "Dispatched", "Delivered"]);
  if (paidRequiredStages.has(nextStage) && order.paymentStatus !== "Paid") {
    return {
      valid: false,
      error: `Blocked: Order ${order.id} has payment status "${order.paymentStatus}". Unpaid/Pending orders cannot enter ${nextStage}.`
    };
  }

  // Prevent overselling when allocating into Processing/Packed if inventory is insufficient
  if (["Processing", "Packed", "Dispatched"].includes(nextStage) && order.stage === "Payment Verified") {
    const skuStock = inventoryMap[order.sku];
    if (skuStock && Number(skuStock.available) < Number(order.qty)) {
      return {
        valid: false,
        error: `Stock Shortage: ${order.sku} has only ${skuStock.available} unit(s) available, cannot fulfill order quantity ${order.qty}.`
      };
    }
  }

  return { valid: true, error: null };
}

export function computeEcommerceAnalytics(orders = []) {
  const total = orders.length;
  const counts = Object.fromEntries(ORDER_STAGES.map((s) => [s, 0]));
  let returnRequested = 0;

  for (const o of orders) {
    if (counts[o.stage] !== undefined) counts[o.stage] += 1;
    if (o.returnStatus === "Return Requested" || o.returnStatus === "Returned") returnRequested += 1;
  }

  const deliveredPct = total > 0 ? Math.round((counts["Delivered"] / total) * 100) : 0;
  const cancelReturnPct = total > 0 ? Math.round((counts["Cancelled / Returned"] / total) * 100) : 0;
  const returnPct = total > 0 ? Math.round((returnRequested / total) * 100) : 0;

  return {
    total,
    counts,
    returnRequested,
    deliveredPct,
    cancelReturnPct,
    returnPct
  };
}
