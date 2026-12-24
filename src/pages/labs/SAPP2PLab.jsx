import React, { useMemo, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import LabShell from "../../components/labs/LabShell";
import ValidationMessage from "../../components/labs/ValidationMessage";
import sapData from "../../data/sapP2PScenarios.json";
import { checkThreeWayMatch, generateP2PAccountingEntries } from "../../utils/sapP2PValidation";
import { computeLabScore } from "../../utils/labScoring";
import { formatINR } from "../../utils/salaryFormatter";

export default function SAPP2PLab({ lab }) {
  const [difficulty, setDifficulty] = useState("easy");
  const scenario = useMemo(
    () => sapData.scenarios.find((s) => s.difficulty === difficulty) || sapData.scenarios[0],
    [difficulty]
  );

  const [stepCompleted, setStepCompleted] = useState(0); // 0=PR .. 5=Payment
  const [grQtyInput, setGrQtyInput] = useState(() => String(scenario.receivedQty));
  const [invQtyInput, setInvQtyInput] = useState(() => String(scenario.invoiceQty));
  const [invPriceInput, setInvPriceInput] = useState(() => String(scenario.invoiceUnitPrice));
  const [invoiceNumber, setInvoiceNumber] = useState("VINV-2026-88");
  const [err, setErr] = useState("");
  const [matchStatus, setMatchStatus] = useState(null);

  const accounting = useMemo(
    () =>
      generateP2PAccountingEntries({
        grQty: Number(grQtyInput) || 0,
        unitPrice: scenario.unitPrice,
        gstRatePct: scenario.gstRatePct
      }),
    [grQtyInput, scenario]
  );

  const syncScenarioInputs = (d) => {
    const sc = sapData.scenarios.find((s) => s.difficulty === d) || sapData.scenarios[0];
    setStepCompleted(0);
    setGrQtyInput(String(sc.receivedQty));
    setInvQtyInput(String(sc.invoiceQty));
    setInvPriceInput(String(sc.invoiceUnitPrice));
    setMatchStatus(null);
    setErr("");
  };

  const handleAdvanceStep = (targetStep) => {
    setErr("");
    if (targetStep > stepCompleted + 1) {
      setErr(`Sequence Violation: Complete Step ${stepCompleted + 1} before moving to Step ${targetStep}.`);
      return;
    }
    if (targetStep === 5) {
      const m = checkThreeWayMatch({
        poQty: scenario.orderedQty,
        poPrice: scenario.unitPrice,
        grQty: Number(grQtyInput),
        invoiceQty: Number(invQtyInput),
        invoiceUnitPrice: Number(invPriceInput),
        invoiceNumber,
        seenInvoices: []
      });
      setMatchStatus(m);
      if (!m.matched) {
        setErr(`3-Way Match Blocked Payment: ${m.errors.join(" | ")} Correct invoice quantity/price to match GR & PO before posting.`);
        return;
      }
    }
    setStepCompleted(targetStep);
  };

  const handleSubmit = (hintsUsed, onSubmitAttempt) => {
    setErr("");
    if (stepCompleted < 5) {
      setErr("Complete all P2P steps cleanly through 3-Way Match & Payment Verification before submitting.");
      return;
    }
    const scored = computeLabScore({ earnedPoints: 100, maxPoints: 100, hintsUsed });
    onSubmitAttempt(
      scored,
      `Clean 3-way match posted for ${scenario.material}: ${formatINR(accounting.totalPayable)} settled via Bank Outgoing A/c.`
    );
  };

  const LABELS = ["1. Purchase Req (ME51N)", "2. Purchase Order (ME21N)", "3. Goods Receipt (MIGO)", "4. Vendor Invoice (MIRO)", "5. 3-Way Match Check", "6. Payment Posting (F-53)"];

  return (
    <LabShell
      lab={lab}
      difficulty={difficulty}
      onDifficultyChange={(d) => {
        setDifficulty(d);
        syncScenarioInputs(d);
      }}
      onResetWorkspace={() => syncScenarioInputs(difficulty)}
      disclaimer={sapData.metadata.disclaimer}
      instructions={[
        "Progress strictly through Purchase Requisition -> Purchase Order -> Goods Receipt -> Invoice -> 3-Way Match -> Payment.",
        "If GR received fewer units or vendor billed higher price than PO, fix invoice qty/unit price to clear the 3-way match."
      ]}
    >
      {({ hintsUsed, onSubmitAttempt }) => (
        <div className="space-y-4 text-xs">
          <div className="corp-card p-5 space-y-3">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <span className="font-bold text-[#7957F5] dark:text-[#15D4D9]">{scenario.companyCode}</span>
                <h3 className="text-base font-bold text-[#10122F] dark:text-white">{scenario.vendorRef} — {scenario.material}</h3>
                <p className="text-[#626879]">{scenario.note}</p>
              </div>
              <span className="rounded-full bg-teal-500/10 px-3 py-1 font-bold text-[#7957F5] dark:text-[#15D4D9]">
                PO Qty: {scenario.orderedQty} @ {formatINR(scenario.unitPrice)} (+{scenario.gstRatePct}% GST)
              </span>
            </div>

            <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {LABELS.map((lbl, idx) => {
                const done = stepCompleted >= idx + 1;
                return (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => handleAdvanceStep(idx + 1)}
                    className={`rounded-xl border p-2.5 text-left font-semibold transition ${
                      done
                        ? "border-emerald-500 bg-[#F7F8FC] text-[#7957F5] dark:bg-emerald-950/30 dark:text-emerald-300"
                        : "border-[#080B35]/12 bg-[#F7F8FC] hover:border-teal-500 dark:border-white/15 dark:bg-[#080B35]"
                    }`}
                  >
                    {done && <CheckCircle2 className="mb-1 h-3.5 w-3.5 inline mr-1" />}
                    {lbl}
                  </button>
                );
              })}
            </div>
          </div>

          <ValidationMessage type="error" message={err} />

          <div className="corp-card p-5 space-y-4">
            <h3 className="text-sm font-bold">MIGO Goods Receipt &amp; MIRO Invoice Verification</h3>
            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label htmlFor="sap-gr-qty" className="mb-1 block font-bold">Goods Received Qty (GR)</label>
                <input id="sap-gr-qty" type="number" value={grQtyInput} onChange={(e) => setGrQtyInput(e.target.value)} className="w-full rounded-xl border px-3 py-2 tabular-nums dark:border-white/15 dark:bg-[#080B35]" />
              </div>
              <div>
                <label htmlFor="sap-inv-no" className="mb-1 block font-bold">Vendor Invoice Ref</label>
                <input id="sap-inv-no" type="text" value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} className="w-full rounded-xl border px-3 py-2 dark:border-white/15 dark:bg-[#080B35]" />
              </div>
              <div>
                <label htmlFor="sap-inv-qty" className="mb-1 block font-bold">Billed Invoice Qty</label>
                <input id="sap-inv-qty" type="number" value={invQtyInput} onChange={(e) => setInvQtyInput(e.target.value)} className="w-full rounded-xl border px-3 py-2 tabular-nums dark:border-white/15 dark:bg-[#080B35]" />
              </div>
              <div>
                <label htmlFor="sap-inv-price" className="mb-1 block font-bold">Billed Unit Price (₹)</label>
                <input id="sap-inv-price" type="number" value={invPriceInput} onChange={(e) => setInvPriceInput(e.target.value)} className="w-full rounded-xl border px-3 py-2 tabular-nums dark:border-white/15 dark:bg-[#080B35]" />
              </div>
            </div>

            {matchStatus?.matched && (
              <ValidationMessage type="success" message="3-Way Match Passed: PO Qty & Price align with Goods Receipt and Supplier Invoice." />
            )}

            <div className="table-scroll">
              <table className="min-w-full text-left">
                <thead><tr className="border-b dark:border-white/15 text-[#626879]"><th className="py-1.5">P2P Stage</th><th className="py-1.5">Debit Account</th><th className="py-1.5">Credit Account</th><th className="py-1.5 text-right">Amount</th></tr></thead>
                <tbody className="divide-y dark:divide-[#080B35] tabular-nums">
                  {accounting.entries.map((e) => (
                    <tr key={e.stage}>
                      <td className="py-1.5 font-bold">{e.stage}</td>
                      <td className="py-1.5">{e.drAccount}</td>
                      <td className="py-1.5">{e.crAccount}</td>
                      <td className="py-1.5 text-right">{formatINR(e.drAmount)}</td>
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
              Submit P2P Flow Completion
            </button>
          </div>
        </div>
      )}
    </LabShell>
  );
}
