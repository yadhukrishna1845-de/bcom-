# B.Com Career Lab — Company Library Maintenance Guide

## 1. Architecture Overview
All 26 Company Profiles, 3-Year Statements, Financial Ratios, and Case Questions are data-driven across three JSON files inside `src/data/`:

1. `src/data/companies.json`: Master company directory (26 companies across Banking, IT & Technology, FMCG, Automobile & Manufacturing, Pharmaceuticals, and Conglomerate, Energy & Telecom).
2. `src/data/company-financials.json`: Keyed by stable company `id`, structured under `consolidated` and `standalone` keys for each financial year (e.g., `"FY 2022-23"`, `"FY 2023-24"`, `"FY 2024-25"`).
3. `src/data/company-questions.json`: Array of at least 5 practical case/ratio/interpretation questions per company ID.

---

## 2. How to Add a New Company
1. Add the company metadata object in `src/data/companies.json` with a unique kebab-case `id`, `"sector"`, and `"statementFormat"` set to either `"bank"` (for Banks/NBFCs) or `"corporate"` (for non-bank companies).
2. Add its corresponding `"consolidated"` and (optionally) `"standalone"` yearly entries inside `src/data/company-financials.json` using matching keys for its `statementFormat`:
   - Banking companies require `incomeStatement` (`interestEarned`, `interestExpended`, `provisionsAndContingencies`, etc.), `balanceSheet` (`deposits`, `borrowings`, `advances`, etc.), and `bankingIndicators` (`nii`, `nimPct`, `grossNpaPct`, `netNpaPct`, `casaPct`, `carPct`).
   - Corporate companies require `incomeStatement` (`revenueFromOperations`, `costOfMaterialsOrServices`, `operatingProfit`, etc.), `balanceSheet` (Ind AS Equity, Liabilities, Assets; use `null` for `inventories` if service-based), and `cashFlowStatement`.
3. Add 5 interactive case questions keyed by the company `id` inside `src/data/company-questions.json`.

---

## 3. Replacing Educational Sample Data with Verified Published Figures
- Update `dataStatus` in both `companies.json` and `company-financials.json` from `"Educational Sample Data"` to `"Verified Published Data"` (or `"Partially Available Data"` when individual fields remain unavailable — set missing numbers to `null`, never `0`).
- Record the exact exchange filing / investor relations document title in `sourceInfo` and set `lastUpdated` to the verification date (`YYYY-MM-DD`).
- Run `npm test` (validates Balance Sheet equality `Total Assets === Total Liabilities + Equity` and Cash Flow tie-out across every company & year) followed by `npm run build`.
