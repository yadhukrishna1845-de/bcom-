/**
 * Pure accounting utilities for Journal entries, T-Ledgers, Trial Balance, and grading.
 */

export const ACCOUNT_TYPES = {
  "Cash A/c": { type: "Asset (Real)", normal: "Dr" },
  "Bank A/c": { type: "Asset (Personal/Real)", normal: "Dr" },
  "Capital A/c": { type: "Capital (Personal)", normal: "Cr" },
  "Drawings A/c": { type: "Capital Contra", normal: "Dr" },
  "Purchases A/c": { type: "Expense/Goods (Nominal)", normal: "Dr" },
  "Sales A/c": { type: "Revenue (Nominal)", normal: "Cr" },
  "Furniture A/c": { type: "Fixed Asset (Real)", normal: "Dr" },
  "Machinery A/c": { type: "Fixed Asset (Real)", normal: "Dr" },
  "Office Equipment A/c": { type: "Fixed Asset (Real)", normal: "Dr" },
  "Debtors A/c": { type: "Asset (Personal)", normal: "Dr" },
  "Creditors A/c": { type: "Liability (Personal)", normal: "Cr" },
  "Rent Expense A/c": { type: "Expense (Nominal)", normal: "Dr" },
  "Salary Expense A/c": { type: "Expense (Nominal)", normal: "Dr" },
  "Stationery Expense A/c": { type: "Expense (Nominal)", normal: "Dr" },
  "Commission Received A/c": { type: "Income (Nominal)", normal: "Cr" },
  "Salary Payable A/c": { type: "Liability (Personal)", normal: "Cr" },
  "Prepaid Insurance A/c": { type: "Asset (Personal)", normal: "Dr" },
  "Insurance Expense A/c": { type: "Expense (Nominal)", normal: "Dr" },
  "Depreciation A/c": { type: "Expense (Nominal)", normal: "Dr" }
};

export function validateJournalEntry(entry) {
  const errors = [];
  if (!entry) return { valid: false, errors: ["Entry is missing."] };
  const debitAcc = String(entry.debitAccount || "").trim();
  const creditAcc = String(entry.creditAccount || "").trim();
  const debitAmt = Number(entry.debitAmount);
  const creditAmt = Number(entry.creditAmount);

  if (!debitAcc) errors.push("Select a Debit ledger account.");
  if (!creditAcc) errors.push("Select a Credit ledger account.");
  if (debitAcc && creditAcc && debitAcc === creditAcc) {
    errors.push("Debit and Credit accounts cannot be identical.");
  }
  if (!Number.isFinite(debitAmt) || debitAmt <= 0) {
    errors.push("Debit amount must be greater than zero.");
  }
  if (!Number.isFinite(creditAmt) || creditAmt <= 0) {
    errors.push("Credit amount must be greater than zero.");
  }
  if (Number.isFinite(debitAmt) && Number.isFinite(creditAmt) && Math.abs(debitAmt - creditAmt) > 0.01) {
    errors.push(`Debits (₹${debitAmt}) must equal Credits (₹${creditAmt}).`);
  }

  return { valid: errors.length === 0, errors };
}

export function postToTLedgers(entries) {
  const ledgers = {};
  const ensure = (acc) => {
    if (!ledgers[acc]) {
      ledgers[acc] = {
        account: acc,
        debits: [],
        credits: [],
        totalDebit: 0,
        totalCredit: 0,
        netBalance: 0,
        balanceSide: "Balanced"
      };
    }
    return ledgers[acc];
  };

  for (const e of entries) {
    const dAmt = Number(e.debitAmount) || 0;
    const cAmt = Number(e.creditAmount) || 0;
    if (e.debitAccount && dAmt > 0) {
      const l = ensure(e.debitAccount);
      l.debits.push({ date: e.date || "-", contra: e.creditAccount || "-", amount: dAmt, narration: e.narration || "" });
      l.totalDebit += dAmt;
    }
    if (e.creditAccount && cAmt > 0) {
      const l = ensure(e.creditAccount);
      l.credits.push({ date: e.date || "-", contra: e.debitAccount || "-", amount: cAmt, narration: e.narration || "" });
      l.totalCredit += cAmt;
    }
  }

  Object.values(ledgers).forEach((l) => {
    l.totalDebit = Math.round(l.totalDebit * 100) / 100;
    l.totalCredit = Math.round(l.totalCredit * 100) / 100;
    const diff = l.totalDebit - l.totalCredit;
    if (Math.abs(diff) < 0.01) {
      l.netBalance = 0;
      l.balanceSide = "Balanced";
    } else if (diff > 0) {
      l.netBalance = Math.round(diff * 100) / 100;
      l.balanceSide = "Dr";
    } else {
      l.netBalance = Math.round(Math.abs(diff) * 100) / 100;
      l.balanceSide = "Cr";
    }
  });

  return ledgers;
}

export function generateTrialBalance(ledgers, expectedAccounts = []) {
  const rows = [];
  let totalDebit = 0;
  let totalCredit = 0;

  for (const l of Object.values(ledgers)) {
    const debitBalance = l.balanceSide === "Dr" ? l.netBalance : 0;
    const creditBalance = l.balanceSide === "Cr" ? l.netBalance : 0;
    totalDebit += debitBalance;
    totalCredit += creditBalance;
    rows.push({
      account: l.account,
      debitBalance,
      creditBalance
    });
  }

  totalDebit = Math.round(totalDebit * 100) / 100;
  totalCredit = Math.round(totalCredit * 100) / 100;
  const difference = Math.round(Math.abs(totalDebit - totalCredit) * 100) / 100;
  const balanced = difference < 0.01 && (totalDebit > 0 || rows.length > 0);

  const present = new Set(rows.map((r) => r.account));
  const missingAccounts = expectedAccounts.filter((acc) => !present.has(acc));

  return {
    rows,
    totalDebit,
    totalCredit,
    difference,
    balanced,
    missingAccounts
  };
}

export function explainAccountRule(accountName) {
  const info = ACCOUNT_TYPES[accountName];
  if (!info) return "Verify whether the account is an Asset, Liability, Capital, Expense, or Income.";
  if (info.normal === "Dr") {
    return `${accountName} is ${info.type}: increases are Debited (Dr) and decreases are Credited (Cr).`;
  }
  return `${accountName} is ${info.type}: increases are Credited (Cr) and decreases are Debited (Dr).`;
}

export function gradeJournalSubmission(userEntries, expectedTransactions) {
  let scoreUnits = 0;
  const maxUnits = expectedTransactions.length * 3; // Dr account, Cr account, amount
  const itemResults = expectedTransactions.map((tx, idx) => {
    const u = userEntries[idx] || {};
    const validation = validateJournalEntry(u);
    const drAccOk = u.debitAccount === tx.debitAccount;
    const crAccOk = u.creditAccount === tx.creditAccount;
    const amtOk =
      validation.valid &&
      Math.abs(Number(u.debitAmount) - tx.amount) < 0.01 &&
      Math.abs(Number(u.creditAmount) - tx.amount) < 0.01;

    if (drAccOk) scoreUnits += 1;
    if (crAccOk) scoreUnits += 1;
    if (amtOk) scoreUnits += 1;

    const allCorrect = drAccOk && crAccOk && amtOk;
    const mistakes = [];
    if (!drAccOk) mistakes.push(`Debit account expected "${tx.debitAccount}" (${explainAccountRule(tx.debitAccount)})`);
    if (!crAccOk) mistakes.push(`Credit account expected "${tx.creditAccount}" (${explainAccountRule(tx.creditAccount)})`);
    if (!amtOk) mistakes.push(`Amount expected ₹${tx.amount.toLocaleString("en-IN")} with Dr = Cr.`);

    return {
      id: tx.id,
      particulars: tx.particulars,
      allCorrect,
      drAccOk,
      crAccOk,
      amtOk,
      mistakes,
      expected: tx
    };
  });

  const earnedRatio = maxUnits > 0 ? scoreUnits / maxUnits : 0;
  const correctCount = itemResults.filter((r) => r.allCorrect).length;

  return {
    earnedRatio,
    correctCount,
    totalCount: expectedTransactions.length,
    itemResults
  };
}
