/**
 * Pure SAP FICO P2P Training Sequence & 3-Way Match Validation Engine.
 */

export const P2P_STEPS = [
  "PR",
  "PO",
  "GR",
  "INVOICE",
  "THREE_WAY_MATCH",
  "PAYMENT"
];

export function checkThreeWayMatch({
  poQty,
  poPrice,
  grQty,
  invoiceQty,
  invoiceUnitPrice,
  invoiceNumber,
  seenInvoices = []
}) {
  const errors = [];
  if (seenInvoices.includes(String(invoiceNumber || "").trim())) {
    errors.push(`Duplicate Vendor Invoice detected: ${invoiceNumber}`);
  }
  if (!Number.isFinite(Number(grQty)) || Number(grQty) <= 0) {
    errors.push("Missing Goods Receipt (MIGO): Cannot verify invoice before goods are received.");
  }
  if (Number(invoiceQty) > Number(grQty)) {
    errors.push(`Quantity Mismatch: Vendor billed ${invoiceQty} units, but only ${grQty} units recorded in Goods Receipt.`);
  }
  if (Number(invoiceQty) > Number(poQty)) {
    errors.push(`PO Overbilling: Invoice quantity (${invoiceQty}) exceeds PO ordered quantity (${poQty}).`);
  }
  if (Math.abs(Number(invoiceUnitPrice) - Number(poPrice)) > 0.01) {
    errors.push(`Price Mismatch: Invoice price ₹${invoiceUnitPrice} differs from PO agreed price ₹${poPrice}.`);
  }

  return {
    matched: errors.length === 0,
    errors
  };
}

export function generateP2PAccountingEntries({ grQty, unitPrice, gstRatePct = 18 }) {
  const q = Number(grQty) || 0;
  const p = Number(unitPrice) || 0;
  const netVal = Math.round(q * p);
  const taxVal = Math.round((netVal * Number(gstRatePct)) / 100);
  const totalPayable = netVal + taxVal;

  return {
    netVal,
    taxVal,
    totalPayable,
    entries: [
      {
        stage: "Goods Receipt (MIGO)",
        drAccount: "Inventory / Raw Material A/c",
        drAmount: netVal,
        crAccount: "GR/IR Clearing A/c",
        crAmount: netVal
      },
      {
        stage: "Invoice Verification (MIRO)",
        drAccount: taxVal > 0 ? "GR/IR Clearing A/c + Input GST A/c" : "GR/IR Clearing A/c",
        drAmount: totalPayable,
        crAccount: "Vendor Payable A/c",
        crAmount: totalPayable
      },
      {
        stage: "Outgoing Payment (F-53)",
        drAccount: "Vendor Payable A/c",
        drAmount: totalPayable,
        crAccount: "Bank Outgoing A/c",
        crAmount: totalPayable
      }
    ]
  };
}
