---
source_id: SRC-ACC-DOUBLE-ENTRY
title: Double-Entry Accounting, Trial Balance & Depreciation Rules
module: accounting
topic: Double-Entry Accounting, Errors & Depreciation
level: UG-Sem1-4
jurisdiction_or_standard: India / ICAI AS & Ind AS (Schedule III Companies Act 2013)
effective_year: 2024-25
route: /labs/accounting-journal-ledger
---

# Double-Entry Accounting Rules & Error Diagnostics

Every business transaction in Indian financial accounting (AS / Ind AS) affects at least two accounts such that **Total Debits (Dr) = Total Credits (Cr)** and the accounting equation `Assets = Liabilities + Capital (Equity)` remains balanced.

| Account Category | Normal Balance | Increase Rule | Decrease Rule | Statement Placement |
| --- | --- | --- | --- | --- |
| Assets | Debit | Debit (Dr) | Credit (Cr) | Balance Sheet (Assets) |
| Expenses / Losses | Debit | Debit (Dr) | Credit (Cr) | Statement of Profit & Loss |
| Liabilities | Credit | Credit (Cr) | Debit (Dr) | Balance Sheet (Liabilities) |
| Capital / Equity | Credit | Credit (Cr) | Debit (Dr) | Balance Sheet (Equity) |
| Revenue / Gains | Credit | Credit (Cr) | Debit (Dr) | Statement of Profit & Loss |

## Trial Balance Error Taxonomy (B.Com Core Concept)

When troubleshooting an out-of-balance Trial Balance or wrong posting:
- **Error of Omission:** Transaction completely omitted from journal/books (Trial Balance still tallies; audit required).
- **Error of Commission:** Posted to the wrong party/account of the same class, or wrong amount in one ledger (if one-sided, Trial Balance disagrees).
- **Error of Principle:** Violates fundamental accounting distinction between **Capital Expenditure** and **Revenue Expenditure** (e.g., debiting Machinery Repairs to Machinery Asset Account). Trial Balance still tallies.
- **Compensating Error:** Two or more errors equal in magnitude on opposite sides cancel each other out.
- **Wrong-Side Posting Shortcut:** If `|Dr - Cr|` is evenly divisible by 2, suspect posting an item of size `diff / 2` to the wrong side (Dr instead of Cr or vice versa).
- **Transposition Error Shortcut:** If `|Dr - Cr|` is evenly divisible by 9, suspect swapped adjacent digits (e.g., `540` written as `450`).

## Depreciation Methods (AS 10 / Ind AS 16 vs Income Tax WDV)

- **Straight-Line Method (SLM):** `Annual Depreciation = (Original Cost - Residual/Salvage Value) / Useful Life (Years)`. Book Value at end of year `t` is `Cost - (t * Annual Depreciation)`, floored at Salvage Value.
- **Written-Down Value (WDV) Method:** `Annual Depreciation_t = Opening Book Value_t * (Rate% / 100)`. Book value declines exponentially and never hits zero while rate < 100%.
- **Schedule III Balance Sheet Rule (India):** Companies Act 2013 Schedule III classifies Equity & Liabilities (Shareholders' Funds, Non-Current Liabilities, Current Liabilities) separate from Assets (Non-Current Assets including PPE & Intangibles, and Current Assets).
- **Note on US GAAP:** This platform teaches Indian Accounting Standards (**Ind AS / AS under ICAI**). Specific US GAAP / SEC 10-K codification rulings are outside the portal syllabus unless explicitly bridged.
