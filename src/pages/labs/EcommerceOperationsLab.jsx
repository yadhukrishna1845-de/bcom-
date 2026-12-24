import React, { useMemo, useState } from "react";
import { AlertTriangle, PackageCheck } from "lucide-react";
import LabShell from "../../components/labs/LabShell";
import ValidationMessage from "../../components/labs/ValidationMessage";
import ecomData from "../../data/ecommerceOrders.json";
import { ORDER_STAGES, computeEcommerceAnalytics, validateOrderTransition } from "../../utils/ecommerceValidation";
import { computeLabScore } from "../../utils/labScoring";
import { formatINR } from "../../utils/salaryFormatter";

export default function EcommerceOperationsLab({ lab }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [orders, setOrders] = useState(() => ecomData.orders.map((o) => ({ ...o })));
  const [inventory, setInventory] = useState(() => ecomData.inventory.map((i) => ({ ...i })));
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [opsErr, setOpsErr] = useState("");
  const [opsSuccess, setOpsSuccess] = useState("");
  const [actionsCount, setActionsCount] = useState(0);
  const [violationsBlocked, setViolationsBlocked] = useState(0);

  const visibleOrders = useMemo(() => {
    const slice =
      difficulty === "easy" ? orders.slice(0, 5) : difficulty === "medium" ? orders.slice(0, 15) : orders;
    if (priorityFilter === "ALL") return slice;
    return slice.filter((o) => o.priority === priorityFilter);
  }, [orders, difficulty, priorityFilter]);

  const inventoryMap = useMemo(() => {
    const m = {};
    inventory.forEach((item) => {
      m[item.sku] = item;
    });
    return m;
  }, [inventory]);

  const analytics = useMemo(() => computeEcommerceAnalytics(visibleOrders), [visibleOrders]);

  const handleStageChange = (orderId, nextStage) => {
    setOpsErr("");
    setOpsSuccess("");
    const ord = orders.find((o) => o.id === orderId);
    const check = validateOrderTransition(ord, nextStage, inventoryMap);
    if (!check.valid) {
      setViolationsBlocked((v) => v + 1);
      setOpsErr(check.error);
      return;
    }

    // Reserve stock if moving from Payment Verified -> Processing
    if (ord.stage === "Payment Verified" && nextStage === "Processing") {
      setInventory((prev) =>
        prev.map((sku) =>
          sku.sku === ord.sku
            ? { ...sku, available: sku.available - ord.qty, reserved: sku.reserved + ord.qty }
            : sku
        )
      );
    }

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, stage: nextStage } : o))
    );
    setActionsCount((c) => c + 1);
    setOpsSuccess(`Updated ${orderId} to "${nextStage}".`);
  };

  const handleVerifyPayment = (orderId) => {
    setOpsErr("");
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, paymentStatus: "Paid", stage: "Payment Verified" } : o
      )
    );
    setActionsCount((c) => c + 1);
    setOpsSuccess(`Verified payment for ${orderId}. Ready for warehouse allocation.`);
  };

  const handleRestockSku = (skuCode) => {
    setInventory((prev) =>
      prev.map((s) => (s.sku === skuCode ? { ...s, available: s.available + 10 } : s))
    );
    setOpsSuccess(`Replenished +10 units into ${skuCode}.`);
  };

  const handleSubmit = (hintsUsed, onSubmitAttempt) => {
    setOpsErr("");
    if (actionsCount === 0) {
      setOpsErr("Process at least one order stage, payment verification, or return resolution before submitting.");
      return;
    }
    const baseScore = Math.min(100, 65 + Math.min(35, actionsCount * 15));
    const scored = computeLabScore({ earnedPoints: baseScore, maxPoints: 100, hintsUsed });
    onSubmitAttempt(
      scored,
      `Processed ${actionsCount} queue update(s) across ${visibleOrders.length} orders (Delivered: ${analytics.deliveredPct}%, Invalid transitions blocked: ${violationsBlocked}).`
    );
  };

  const handleReset = () => {
    setOrders(ecomData.orders.map((o) => ({ ...o })));
    setInventory(ecomData.inventory.map((i) => ({ ...i })));
    setPriorityFilter("ALL");
    setOpsErr("");
    setOpsSuccess("");
    setActionsCount(0);
    setViolationsBlocked(0);
  };

  return (
    <LabShell
      lab={lab}
      difficulty={difficulty}
      onDifficultyChange={(d) => setDifficulty(d)}
      onResetWorkspace={handleReset}
      disclaimer="Educational Order Fulfillment Simulation: Synthetic orders and SKU counts; no live carrier or payment gateways connected."
      instructions={[
        "Never move Pending/Failed payment orders into Processing or Dispatched before verifying payment.",
        "Monitor SKU Available Stock to avoid overselling high-priority orders (restock if needed).",
        "Update orders across stages or resolve returns cleanly and submit queue metrics."
      ]}
    >
      {({ hintsUsed, onSubmitAttempt }) => (
        <div className="space-y-4 text-xs">
          {/* Operational Analytics */}
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-xl border bg-white p-3 dark:border-white/15 dark:bg-[#111648]"><span>Queue Orders</span><strong className="mt-1 block text-lg tabular-nums">{analytics.total}</strong></div>
            <div className="rounded-xl border bg-white p-3 dark:border-white/15 dark:bg-[#111648]"><span>Delivered Share</span><strong className="mt-1 block text-lg tabular-nums text-[#7957F5] dark:text-[#15D4D9]">{analytics.deliveredPct}%</strong></div>
            <div className="rounded-xl border bg-white p-3 dark:border-white/15 dark:bg-[#111648]"><span>Return Requests</span><strong className="mt-1 block text-lg tabular-nums text-amber-600">{analytics.returnRequested}</strong></div>
            <div className="rounded-xl border bg-white p-3 dark:border-white/15 dark:bg-[#111648]"><span>Actions Logged</span><strong className="mt-1 block text-lg tabular-nums">{actionsCount}</strong></div>
          </div>

          {/* SKU Inventory Panel */}
          <div className="corp-card p-4">
            <h3 className="text-sm font-bold flex items-center gap-1.5"><PackageCheck className="h-4 w-4 text-[#7957F5]" /> Warehouse SKU Stock Status</h3>
            <div className="mt-3 grid gap-2 sm:grid-cols-4">
              {inventory.map((sku) => {
                const low = sku.available <= sku.reorderThreshold;
                return (
                  <div key={sku.sku} className={`rounded-xl border p-2.5 ${low ? "border-amber-300 bg-[#F7F8FC]/50 dark:border-amber-800 dark:bg-amber-950/20" : "border-[#080B35]/12 dark:border-white/15"}`}>
                    <p className="font-bold text-[#10122F] dark:text-white">{sku.sku}</p>
                    <p className="text-[11px] text-[#626879]">{sku.name}</p>
                    <div className="mt-1.5 flex items-center justify-between">
                      <span>Avail: <strong className={low ? "text-rose-600" : ""}>{sku.available}</strong></span>
                      <button type="button" onClick={() => handleRestockSku(sku.sku)} className="rounded bg-[#1A7DF0] px-2 py-0.5 text-[10px] font-bold text-white dark:bg-[#1A7DF0]">
                        +10 Stock
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <ValidationMessage type="error" message={opsErr} />
          <ValidationMessage type="success" message={opsSuccess} />

          {/* Orders Queue Table */}
          <div className="corp-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold">Fulfillment Queue ({visibleOrders.length} Orders)</h3>
              <select aria-label="Filter priority" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="rounded-lg border px-2.5 py-1.5 dark:border-white/15 dark:bg-[#080B35]">
                <option value="ALL">All Priorities</option>
                <option value="Escalation">Escalation</option>
                <option value="High">High</option>
                <option value="Delayed">Delayed</option>
                <option value="Standard">Standard</option>
              </select>
            </div>

            <div className="table-scroll">
              <table className="min-w-full text-left text-xs">
                <thead>
                  <tr className="border-b dark:border-white/15 text-[11px] uppercase text-[#626879]">
                    <th className="py-2 pr-2">Order</th>
                    <th className="py-2 px-2">Product (SKU / Qty)</th>
                    <th className="py-2 px-2">Payment</th>
                    <th className="py-2 px-2">Priority</th>
                    <th className="py-2 pl-2">Workflow Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y dark:divide-[#080B35]">
                  {visibleOrders.map((ord) => (
                    <tr key={ord.id}>
                      <td className="py-2 pr-2">
                        <strong className="text-[#10122F] dark:text-white">{ord.id}</strong>
                        <span className="block text-[10px] text-[#626879]">{ord.customer} • {formatINR(ord.amount)}</span>
                      </td>
                      <td className="py-2 px-2">
                        <span>{ord.product}</span>
                        <span className="block text-[10px] text-[#626879]">{ord.sku} (Qty: {ord.qty}, Stk: {inventoryMap[ord.sku]?.available ?? 0})</span>
                      </td>
                      <td className="py-2 px-2">
                        <span className={`font-bold ${ord.paymentStatus === "Paid" ? "text-emerald-600" : "text-rose-600"}`}>
                          {ord.paymentStatus}
                        </span>
                        {ord.paymentStatus === "Pending" && (
                          <button type="button" onClick={() => handleVerifyPayment(ord.id)} className="mt-1 block rounded bg-[#1A7DF0] px-2 py-0.5 text-[10px] font-bold text-white">
                            Verify Pay
                          </button>
                        )}
                      </td>
                      <td className="py-2 px-2">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          ord.priority === "Escalation" || ord.priority === "Delayed"
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                            : "bg-[#F7F8FC] text-[#10122F] dark:bg-[#171D58] dark:text-[#D4D7E5]"
                        }`}>
                          {ord.priority === "Escalation" && <AlertTriangle className="h-3 w-3" />}
                          {ord.priority}
                        </span>
                      </td>
                      <td className="py-2 pl-2">
                        <select
                          aria-label={`Stage for ${ord.id}`}
                          value={ord.stage}
                          onChange={(e) => handleStageChange(ord.id, e.target.value)}
                          className="rounded-lg border px-2 py-1 text-[11px] dark:border-white/15 dark:bg-[#080B35]"
                        >
                          {ORDER_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={() => handleSubmit(hintsUsed, onSubmitAttempt)}
              className="rounded-full bg-[#1A7DF0] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#7957F5]"
            >
              Submit Operations Desk Shift Score
            </button>
          </div>
        </div>
      )}
    </LabShell>
  );
}
