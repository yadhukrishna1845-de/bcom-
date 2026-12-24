import test from "node:test";
import assert from "node:assert/strict";
import { calculateGST } from "../utils/gstFormulas.js";

test("Intra-state GST splits equally into CGST and SGST", () => {
  const res = calculateGST({ taxableValue: 100000, rate: 18, sellerState: "Kerala", buyerState: "Kerala" });
  assert.equal(res.valid, true);
  assert.equal(res.cgst, 9000);
  assert.equal(res.sgst, 9000);
  assert.equal(res.igst, 0);
  assert.equal(res.invoiceTotal, 118000);
});

test("Inter-state GST charges IGST and deducts ITC", () => {
  const res = calculateGST({ taxableValue: 250000, rate: 18, sellerState: "Maharashtra", buyerState: "Karnataka", inputCredit: 28000 });
  assert.equal(res.igst, 45000);
  assert.equal(res.netPayable, 17000);
});

test("GST-inclusive back calculation", () => {
  const res = calculateGST({ taxableValue: 118000, rate: 18, sellerState: "Kerala", buyerState: "Kerala", isInclusive: true });
  assert.equal(res.baseTaxable, 100000);
  assert.equal(res.gstAmount, 18000);
});

test("Invalid GST inputs return structured errors", () => {
  assert.equal(calculateGST({ taxableValue: -100, rate: 18, sellerState: "Kerala", buyerState: "Kerala" }).valid, false);
  assert.equal(calculateGST({ taxableValue: 1000, rate: 15, sellerState: "Kerala", buyerState: "Kerala" }).valid, false);
});
