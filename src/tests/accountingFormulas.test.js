import test from "node:test";
import assert from "node:assert/strict";
import {
  validateJournalEntry,
  postToTLedgers,
  generateTrialBalance,
  gradeJournalSubmission
} from "../utils/accountingFormulas.js";

test("Journal entry validates Dr = Cr equality", () => {
  const ok = validateJournalEntry({ debitAccount: "Cash A/c", creditAccount: "Capital A/c", debitAmount: 100000, creditAmount: 100000 });
  assert.equal(ok.valid, true);

  const bad = validateJournalEntry({ debitAccount: "Cash A/c", creditAccount: "Capital A/c", debitAmount: 100000, creditAmount: 90000 });
  assert.equal(bad.valid, false);
});

test("Ledger posting & balanced Trial Balance generation", () => {
  const entries = [
    { date: "01-Apr", debitAccount: "Cash A/c", creditAccount: "Capital A/c", debitAmount: 100000, creditAmount: 100000 },
    { date: "02-Apr", debitAccount: "Purchases A/c", creditAccount: "Cash A/c", debitAmount: 20000, creditAmount: 20000 }
  ];
  const ledgers = postToTLedgers(entries);
  assert.equal(ledgers["Cash A/c"].netBalance, 80000);
  assert.equal(ledgers["Cash A/c"].balanceSide, "Dr");

  const tb = generateTrialBalance(ledgers);
  assert.equal(tb.balanced, true);
  assert.equal(tb.totalDebit, 100000);
  assert.equal(tb.totalCredit, 100000);
});

test("Incorrect posting detection flags wrong account", () => {
  const expected = [{ id: "tx1", particulars: "Rent", debitAccount: "Rent Expense A/c", creditAccount: "Cash A/c", amount: 5000 }];
  const user = [{ debitAccount: "Salary Expense A/c", creditAccount: "Cash A/c", debitAmount: 5000, creditAmount: 5000 }];
  const graded = gradeJournalSubmission(user, expected);
  assert.equal(graded.itemResults[0].allCorrect, false);
  assert.equal(graded.itemResults[0].drAccOk, false);
  assert.equal(graded.itemResults[0].crAccOk, true);
});
