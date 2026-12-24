import React, { useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import LabShell from "../../components/labs/LabShell";
import ValidationMessage from "../../components/labs/ValidationMessage";
import accountingData from "../../data/accountingScenarios.json";
import {
  ACCOUNT_TYPES,
  generateTrialBalance,
  gradeJournalSubmission,
  postToTLedgers,
  validateJournalEntry
} from "../../utils/accountingFormulas";
import { computeLabScore } from "../../utils/labScoring";
import { formatINR } from "../../utils/salaryFormatter";

const ACCOUNT_LIST = Object.keys(ACCOUNT_TYPES);

function makeInitialRows(difficulty) {
  const txs = accountingData.journalTransactions[difficulty] || accountingData.journalTransactions.easy;
  return txs.map((tx) => ({
    id: tx.id,
    date: tx.date,
    particulars: tx.particulars,
    debitAccount: "",
    creditAccount: "",
    debitAmount: "",
    creditAmount: "",
    narration: ""
  }));
}

export default function JournalLedgerLab({ lab }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [rows, setRows] = useState(() => makeInitialRows("easy"));
  const [postedEntries, setPostedEntries] = useState([]);
  const [activeLedgerAcc, setActiveLedgerAcc] = useState("Cash A/c");
  const [viewTab, setViewTab] = useState("journal");
  const [validationErr, setValidationErr] = useState("");
  const [gradedDetail, setGradedDetail] = useState(null);

  const expectedTxs = accountingData.journalTransactions[difficulty] || accountingData.journalTransactions.easy;

  useEffect(() => {
    setRows(makeInitialRows(difficulty));
    setPostedEntries([]);
    setGradedDetail(null);
    setValidationErr("");
  }, [difficulty]);

  const ledgers = useMemo(() => postToTLedgers(postedEntries), [postedEntries]);
  const expectedAccounts = useMemo(() => {
    const set = new Set();
    expectedTxs.forEach((t) => {
      set.add(t.debitAccount);
      set.add(t.creditAccount);
    });
    return Array.from(set);
  }, [expectedTxs]);

  const trialBalance = useMemo(() => generateTrialBalance(ledgers, expectedAccounts), [ledgers, expectedAccounts]);
  const ledgerAccountNames = Object.keys(ledgers);

  const updateRow = (idx, field, val) => {
    setValidationErr("");
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: val } : r)));
  };

  const addCustomRow = () => {
    setRows((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        date: "30-Apr",
        particulars: "Custom adjustment entry",
        debitAccount: "",
        creditAccount: "",
        debitAmount: "",
        creditAmount: "",
        narration: ""
      }
    ]);
  };

  const deleteRow = (idx) => {
    if (rows.length <= expectedTxs.length) return;
    setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handlePostAndGrade = (hintsUsed, onSubmitAttempt) => {
    setValidationErr("");
    for (let i = 0; i < rows.length; i++) {
      const check = validateJournalEntry(rows[i]);
      if (!check.valid) {
        setValidationErr(`Row ${i + 1} (${rows[i].particulars}): ${check.errors.join(" ")}`);
        return;
      }
    }

    setPostedEntries(rows);
    const firstAcc = rows[0]?.debitAccount;
    if (firstAcc) setActiveLedgerAcc(firstAcc);

    const graded = gradeJournalSubmission(rows, expectedTxs);
    const scored = computeLabScore({
      baseScore: 100,
      correctCount: graded.correctCount,
      totalCount: graded.totalCount,
      earnedRatio: graded.earnedRatio,
      hintsUsed
    });

    setGradedDetail(graded);
    onSubmitAttempt(
      scored,
      "Note: A balanced Trial Balance proves arithmetical Dr = Cr equality, NOT that all errors (such as errors of omission, commission, or principle) have been eliminated."
    );
  };

  const handleReset = () => {
    setRows(makeInitialRows(difficulty));
    setPostedEntries([]);
    setGradedDetail(null);
    setValidationErr("");
  };

  return (
    <LabShell
      lab={lab}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      onResetWorkspace={handleReset}
      disclaimer="Educational Accounting Simulation (Sample Data). Practice double-entry bookkeeping, T-ledgers, and Trial Balance verification."
      instructions={[
        "Read the accounting rules summary if needed.",
        `Complete all ${expectedTxs.length} ${difficulty.toUpperCase()} transactions by choosing Debit Account, Credit Account, and equal Dr/Cr amounts.`,
        "Click Post to Ledgers & Grade to generate T-Accounts and the Trial Balance."
      ]}
    >
      {({ hintsUsed, onSubmitAttempt }) => (
        <div className="space-y-4">
          {/* Intro Guide */}
          <details className="corp-card p-4">
            <summary className="cursor-pointer text-sm font-bold text-[#10122F] dark:text-white">
              Quick Refresher: Journal, Ledger, Debit/Credit Rules &amp; Trial Balance
            </summary>
            <div className="mt-3 grid gap-2 text-xs leading-relaxed text-[#626879] dark:text-[#D4D7E5] sm:grid-cols-2">
              <p><strong>Journal:</strong> Chronological book of original entry recording both Debit and Credit effects of each transaction.</p>
              <p><strong>Ledger (T-Account):</strong> Groups all postings for a single account to calculate its closing Dr or Cr balance.</p>
              <p><strong>Debit &amp; Credit Rules:</strong> Assets &amp; Expenses increase on Debit (Dr); Liabilities, Capital &amp; Revenue increase on Credit (Cr).</p>
              <p><strong>Trial Balance:</strong> Lists closing Dr/Cr balances to test arithmetical equality—though compensating errors or omissions can still exist.</p>
            </div>
          </details>

          {/* Sub-navigation */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: "journal", label: `Journal Workspace (${rows.length})` },
              { id: "ledgers", label: `T-Ledgers (${ledgerAccountNames.length})` },
              { id: "trial", label: "Trial Balance" }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setViewTab(t.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  viewTab === t.id
                    ? "bg-[#1A7DF0] text-white"
                    : "border border-[#080B35]/12 bg-white text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <ValidationMessage type="error" message={validationErr} />

          {viewTab === "journal" && (
            <div className="corp-card p-4">
              <div className="table-scroll">
                <table className="min-w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#080B35]/12 text-[11px] font-bold uppercase text-[#626879] dark:border-white/15 dark:text-[#626879]">
                      <th className="py-2 pr-2">Date &amp; Transaction</th>
                      <th className="py-2 px-2">Debit Account (Dr)</th>
                      <th className="py-2 px-2">Credit Account (Cr)</th>
                      <th className="py-2 px-2">Dr (₹)</th>
                      <th className="py-2 px-2">Cr (₹)</th>
                      <th className="py-2 pl-2">Narration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8E8ED] dark:divide-[#080B35]">
                    {rows.map((r, idx) => (
                      <tr key={r.id} className="align-top">
                        <td className="py-2.5 pr-2 min-w-[200px]">
                          <span className="font-mono text-[10px] font-bold text-[#626879]">{r.date}</span>
                          <p className="font-medium text-[#10122F] dark:text-white">{r.particulars}</p>
                        </td>
                        <td className="py-2.5 px-2 min-w-[155px]">
                          <select
                            aria-label={`Row ${idx + 1} Debit Account`}
                            value={r.debitAccount}
                            onChange={(e) => updateRow(idx, "debitAccount", e.target.value)}
                            className="w-full rounded-lg border border-[#080B35]/12 bg-white px-2 py-1.5 text-xs dark:border-white/15 dark:bg-[#080B35] dark:text-white"
                          >
                            <option value="">-- Select Dr --</option>
                            {ACCOUNT_LIST.map((a) => (
                              <option key={a} value={a}>{a}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 px-2 min-w-[155px]">
                          <select
                            aria-label={`Row ${idx + 1} Credit Account`}
                            value={r.creditAccount}
                            onChange={(e) => updateRow(idx, "creditAccount", e.target.value)}
                            className="w-full rounded-lg border border-[#080B35]/12 bg-white px-2 py-1.5 text-xs dark:border-white/15 dark:bg-[#080B35] dark:text-white"
                          >
                            <option value="">-- Select Cr --</option>
                            {ACCOUNT_LIST.map((a) => (
                              <option key={a} value={a}>{a}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 px-2 min-w-[95px]">
                          <input
                            type="number"
                            aria-label={`Row ${idx + 1} Debit Amount`}
                            value={r.debitAmount}
                            onChange={(e) => updateRow(idx, "debitAmount", e.target.value)}
                            placeholder="Dr"
                            className="w-full rounded-lg border border-[#080B35]/12 bg-white px-2 py-1.5 text-xs tabular-nums dark:border-white/15 dark:bg-[#080B35] dark:text-white"
                          />
                        </td>
                        <td className="py-2.5 px-2 min-w-[95px]">
                          <input
                            type="number"
                            aria-label={`Row ${idx + 1} Credit Amount`}
                            value={r.creditAmount}
                            onChange={(e) => updateRow(idx, "creditAmount", e.target.value)}
                            placeholder="Cr"
                            className="w-full rounded-lg border border-[#080B35]/12 bg-white px-2 py-1.5 text-xs tabular-nums dark:border-white/15 dark:bg-[#080B35] dark:text-white"
                          />
                        </td>
                        <td className="py-2.5 pl-2 min-w-[130px]">
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              aria-label={`Row ${idx + 1} Narration`}
                              value={r.narration}
                              onChange={(e) => updateRow(idx, "narration", e.target.value)}
                              placeholder="Being..."
                              className="w-full rounded-lg border border-[#080B35]/12 bg-white px-2 py-1.5 text-xs dark:border-white/15 dark:bg-[#080B35] dark:text-white"
                            />
                            {idx >= expectedTxs.length && (
                              <button
                                type="button"
                                onClick={() => deleteRow(idx)}
                                aria-label="Delete custom entry"
                                className="rounded p-1 text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={addCustomRow}
                  className="inline-flex items-center gap-1 rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-xs font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#080B35] dark:text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Extra Row
                </button>
                <button
                  type="button"
                  onClick={() => handlePostAndGrade(hintsUsed, onSubmitAttempt)}
                  className="rounded-full bg-[#1A7DF0] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#7957F5]"
                >
                  Post to Ledgers &amp; Grade
                </button>
              </div>
            </div>
          )}

          {viewTab === "ledgers" && (
            <div className="corp-card p-5">
              {ledgerAccountNames.length > 0 ? (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {ledgerAccountNames.map((acc) => (
                      <button
                        key={acc}
                        type="button"
                        onClick={() => setActiveLedgerAcc(acc)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          activeLedgerAcc === acc
                            ? "bg-[#1A7DF0] text-white dark:bg-white dark:text-[#10122F]"
                            : "bg-[#F7F8FC] text-[#10122F] dark:bg-[#171D58] dark:text-[#D4D7E5]"
                        }`}
                      >
                        {acc}
                      </button>
                    ))}
                  </div>

                  {ledgers[activeLedgerAcc] && (
                    <div className="mt-4 rounded-full border border-[#080B35]/12 p-4 dark:border-white/15">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#080B35]/12 pb-2 dark:border-white/15">
                        <h3 className="text-base font-bold text-[#10122F] dark:text-white">{activeLedgerAcc}</h3>
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-[#7957F5] dark:bg-emerald-950/60 dark:text-emerald-300">
                          Closing: {formatINR(ledgers[activeLedgerAcc].netBalance)} ({ledgers[activeLedgerAcc].balanceSide})
                        </span>
                      </div>
                      <div className="mt-3 grid gap-4 sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-bold uppercase text-[#626879]">Debit (Dr) Side</p>
                          <ul className="mt-2 space-y-1 text-xs">
                            {ledgers[activeLedgerAcc].debits.map((d, i) => (
                              <li key={i} className="flex justify-between rounded bg-[#F7F8FC] px-2.5 py-1.5 dark:bg-[#080B35]">
                                <span>{d.date} &bull; To {d.contra}</span>
                                <strong className="tabular-nums">{formatINR(d.amount)}</strong>
                              </li>
                            ))}
                            {!ledgers[activeLedgerAcc].debits.length && <li className="text-[#626879]">No debit postings</li>}
                          </ul>
                        </div>
                        <div>
                          <p className="text-xs font-bold uppercase text-[#626879]">Credit (Cr) Side</p>
                          <ul className="mt-2 space-y-1 text-xs">
                            {ledgers[activeLedgerAcc].credits.map((c, i) => (
                              <li key={i} className="flex justify-between rounded bg-[#F7F8FC] px-2.5 py-1.5 dark:bg-[#080B35]">
                                <span>{c.date} &bull; By {c.contra}</span>
                                <strong className="tabular-nums">{formatINR(c.amount)}</strong>
                              </li>
                            ))}
                            {!ledgers[activeLedgerAcc].credits.length && <li className="text-[#626879]">No credit postings</li>}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-[#626879] dark:text-[#D4D7E5]">
                  Post valid journal entries first to inspect individual T-Ledgers.
                </p>
              )}
            </div>
          )}

          {viewTab === "trial" && (
            <div className="corp-card p-5">
              {trialBalance.rows.length > 0 ? (
                <>
                  <div className="table-scroll">
                    <table className="min-w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#080B35]/12 text-[11px] font-bold uppercase text-[#626879] dark:border-white/15">
                          <th className="py-2">Account Name</th>
                          <th className="py-2 text-right">Debit Balance (₹)</th>
                          <th className="py-2 text-right">Credit Balance (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E8E8ED] dark:divide-[#080B35]">
                        {trialBalance.rows.map((r) => (
                          <tr key={r.account}>
                            <td className="py-2 font-medium text-[#10122F] dark:text-white">{r.account}</td>
                            <td className="py-2 text-right tabular-nums">{r.debitBalance ? formatINR(r.debitBalance) : "-"}</td>
                            <td className="py-2 text-right tabular-nums">{r.creditBalance ? formatINR(r.creditBalance) : "-"}</td>
                          </tr>
                        ))}
                        <tr className="bg-[#F7F8FC] font-bold dark:bg-[#080B35]">
                          <td className="py-2">Total</td>
                          <td className="py-2 text-right tabular-nums">{formatINR(trialBalance.totalDebit)}</td>
                          <td className="py-2 text-right tabular-nums">{formatINR(trialBalance.totalCredit)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-3 space-y-1.5 text-xs">
                    <p className={`font-bold ${trialBalance.balanced ? "text-[#7957F5] dark:text-[#15D4D9]" : "text-rose-700"}`}>
                      {trialBalance.balanced
                        ? "Trial Balance Status: Balanced (Total Debit = Total Credit)"
                        : `Unbalanced by ${formatINR(trialBalance.difference)}`}
                    </p>
                    {trialBalance.missingAccounts.length > 0 && (
                      <p className="text-amber-700 dark:text-amber-400">
                        Missing expected accounts: {trialBalance.missingAccounts.join(", ")}
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-sm text-[#626879] dark:text-[#D4D7E5]">
                  Post valid journal entries to generate the Trial Balance.
                </p>
              )}
            </div>
          )}

          {/* Detailed Grading Feedback */}
          {gradedDetail && (
            <div className="corp-card p-5">
              <h3 className="text-sm font-bold text-[#10122F] dark:text-white">
                Transaction-by-Transaction Review ({gradedDetail.correctCount}/{gradedDetail.totalCount} Exact)
              </h3>
              <ul className="mt-3 space-y-2 text-xs">
                {gradedDetail.itemResults.map((item, i) => (
                  <li
                    key={item.id}
                    className={`rounded-xl border p-3 ${
                      item.allCorrect
                        ? "border-[#080B35]/15 bg-[#F7F8FC]/50 dark:border-emerald-900/50 dark:bg-emerald-950/20"
                        : "border-rose-200 bg-rose-50/50 dark:border-rose-900/50 dark:bg-rose-950/20"
                    }`}
                  >
                    <strong className="text-[#10122F] dark:text-white">
                      {i + 1}. {item.particulars} — {item.allCorrect ? "✓ Correct" : "✗ Needs Correction"}
                    </strong>
                    {!item.allCorrect && (
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-rose-800 dark:text-rose-300">
                        {item.mistakes.map((m) => (
                          <li key={m}>{m}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </LabShell>
  );
}
