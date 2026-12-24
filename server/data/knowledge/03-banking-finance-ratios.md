---
source_id: SRC-FIN-RATIOS-BANKING
title: Corporate Ratios, Banking CAMEL Framework & Working Capital Operations
module: banking
topic: Financial Ratios, Banking vs Corporate Formats, EMI, FOIR, EOQ & CCC
level: UG-Sem3-6
jurisdiction_or_standard: India / ICAI Ind AS & RBI Banking Prudential Norms
effective_year: 2024-25
route: /companies
---

# Corporate vs Banking Financial Statement Distinction (Critical B.Com Rule)

Never compare a **Commercial Bank** (e.g., SBI, HDFC Bank, ICICI Bank) with a **Corporate / Manufacturing / IT Company** (e.g., TCS, Infosys, Reliance) using corporate inventory or Current Ratio metrics:
- **Corporates (Schedule III / Ind AS)** report Revenue from Operations, Cost of Materials/COGS, Inventory, Trade Receivables, Current Assets, Current Liabilities, Debt-to-Equity, Current Ratio, Quick Ratio.
- **Banks (Banking Regulation Act / RBI)** treat customer deposits as liabilities and advances as assets; they do **not** report Inventory or standard Current Ratio. Instead, banks evaluate **NII (Net Interest Income = Interest Earned - Interest Expended)**, **NIM**, **Cost-to-Income Ratio**, **CASA Ratio**, **GNPA / NNPA %**, **CD Ratio (Credit-Deposit Ratio)**, and **CRAR (Capital Adequacy)**.

| Ratio / Metric | Formula | Category / Standard | Watch-Out Edge Case |
| --- | --- | --- | --- |
| Current Ratio | `Current Assets / Current Liabilities` | Corporate Liquidity | Denominator = 0 is Undefined (never compute as 0/Infinity) |
| Quick Ratio (Acid Test) | `(Current Assets - Inventory - Prepaid) / Current Liabilities` | Corporate Liquidity | Preserve null/missing Inventory cleanly; never coerce missing Inventory to 0 silently without noting assumption |
| Debt-to-Equity | `Total Debt / Shareholders' Equity` | Corporate Solvency | Exclude/distinguish negative equity cases |
| Net Profit Margin (%) | `(Net Profit / Revenue) * 100` | Profitability | Check consolidated vs standalone basis |
| Return on Equity (ROE %) | `(Net Profit / Shareholders' Equity) * 100` | Profitability | Applies to both Corporate & Banking |
| Cost-to-Income (%) | `(Operating Expenses / Total Operating Income) * 100` | Banking Efficiency | Lower is better in CAMEL Efficiency |
| Credit-Deposit (CD %) | `(Advances / Total Deposits) * 100` | Banking Liquidity | Core RBI banking indicator |

## Banking Credit Appraisal, Inventory & Supply Chain Formulas

- **Monthly Loan EMI:** `EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)`, where `P` = Principal, `r = (Annual Rate% / 12) / 100`, `n` = Tenure in months. If `r === 0`, `EMI = P / n`.
- **FOIR (Fixed Obligation to Income Ratio %):** `((Existing EMIs + Proposed EMI) / Net Monthly Income) * 100`.
- **LTV (Loan-to-Value %):** `(Loan Amount / Property Appraised Value) * 100`.
- **CAMEL Banking Rating Framework:** **C**apital Adequacy (CRAR — higher is better), **A**sset Quality (GNPA/NNPA — lower is better), **M**anagement Efficiency (Business/Profit per employee, Cost-to-Income), **E**arnings (ROA, NIM — higher is better), **L**iquidity (LCR, CD ratio).
- **EOQ (Economic Order Quantity):** `sqrt((2 * Annual Demand * Ordering Cost) / Annual Holding Cost per unit)`.
- **Reorder Point (ROP):** `(Daily Demand * Lead Time in Days) + Safety Stock`.
- **Cash Conversion Cycle (CCC):** `DIO + DSO - DPO` (Days Inventory Outstanding + Days Sales Outstanding - Days Payable Outstanding).
- **Three-Statement Reconciliation Check:** `Total Assets - (Total Liabilities + Total Equity) === 0`.
