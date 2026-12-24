import React from "react";
import { formatCrores } from "../../utils/financialFormatting";

export default function CorporateFinancialStatement({ yearData, year, basis }) {
  if (!yearData) return null;
  const { incomeStatement: inc, balanceSheet: bs, cashFlowStatement: cf } = yearData;

  return (
    <div className="space-y-6 text-[12.5px]">
      <div className="rounded-xl border border-[#080B35]/15 bg-[#F7F8FC] px-4 py-3 text-[#7957F5] dark:border-[#15D4D9]/35 dark:bg-[#171D58] dark:text-[#15D4D9]">
        <strong>Corporate Ind AS Format ({basis}, {year}):</strong> Includes Revenue from Operations, EBITDA/Operating Profit, Schedule III Balance Sheet, and Operating/Investing/Financing Cash Flows. Service companies without goods inventory display &ldquo;Not available&rdquo; for Inventory.
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Corporate Income Statement */}
        <div className="corp-card p-6">
          <h3 className="type-card text-[#10122F] dark:text-white">
            Statement of Profit &amp; Loss (₹ Crore)
          </h3>
          <div className="table-scroll mt-3">
            <table className="min-w-full text-left">
              <tbody className="divide-y divide-[#E8E8ED] tabular-nums dark:divide-[#080B35]">
                {[
                  ["Revenue from Operations", inc.revenueFromOperations, true],
                  ["Other Income", inc.otherIncome],
                  ["Total Income", inc.totalIncome, true],
                  ["Cost of Materials / Services", inc.costOfMaterialsOrServices],
                  ["Employee Benefit Expenses", inc.employeeBenefits],
                  ["Other Expenses", inc.otherExpenses],
                  ["EBITDA", inc.ebitda, true],
                  ["Depreciation & Amortisation", inc.depreciation],
                  ["Operating Profit (EBIT)", inc.operatingProfit, true],
                  ["Finance Costs", inc.financeCosts],
                  ["Profit Before Tax (PBT)", inc.profitBeforeTax, true],
                  ["Tax Expense", inc.taxExpense],
                  ["Net Profit", inc.netProfit, true]
                ].map(([lbl, val, bold]) => (
                  <tr key={lbl} className={bold ? "bg-[#F7F8FC]/70 font-bold dark:bg-[#171D58]/60" : ""}>
                    <td className="py-1.5 pr-3">{lbl}</td>
                    <td className="py-1.5 text-right">{formatCrores(val)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Corporate Balance Sheet */}
        <div className="corp-card p-6">
          <h3 className="type-card text-[#10122F] dark:text-white">
            Balance Sheet (₹ Crore)
          </h3>
          <div className="table-scroll mt-3">
            <table className="min-w-full text-left">
              <tbody className="divide-y divide-[#E8E8ED] tabular-nums dark:divide-[#080B35]">
                <tr className="bg-[#F7F8FC] font-bold uppercase text-[10px] text-[#626879] dark:bg-[#171D58] dark:text-[#D4D7E5]"><td colSpan={2} className="px-2 py-1.5">Equity &amp; Liabilities</td></tr>
                {[
                  ["Share Capital", bs.shareCapital],
                  ["Reserves & Surplus", bs.reservesAndSurplus],
                  ["Total Equity", bs.totalEquity, true],
                  ["Long-Term Borrowings", bs.longTermBorrowings],
                  ["Short-Term Borrowings", bs.shortTermBorrowings],
                  ["Trade Payables", bs.tradePayables],
                  ["Other Liabilities", bs.otherLiabilities],
                  ["Total Equity & Liabilities", bs.totalLiabilitiesAndEquity, true]
                ].map(([lbl, val, bold]) => (
                  <tr key={lbl} className={bold ? "bg-[#F7F8FC]/70 font-bold dark:bg-[#171D58]/60" : ""}>
                    <td className="py-1.5 pr-3">{lbl}</td>
                    <td className="py-1.5 text-right">{formatCrores(val)}</td>
                  </tr>
                ))}
                <tr className="bg-[#F7F8FC] font-bold uppercase text-[10px] text-[#626879] dark:bg-[#171D58] dark:text-[#D4D7E5]"><td colSpan={2} className="px-2 py-1.5">Assets</td></tr>
                {[
                  ["Property, Plant & Equipment", bs.ppe],
                  ["Intangible Assets", bs.intangibleAssets],
                  ["Investments", bs.investments],
                  ["Inventories", bs.inventories],
                  ["Trade Receivables", bs.tradeReceivables],
                  ["Cash & Cash Equivalents", bs.cashAndEquivalents],
                  ["Other Assets", bs.otherAssets],
                  ["Total Assets", bs.totalAssets, true]
                ].map(([lbl, val, bold]) => (
                  <tr key={lbl} className={bold ? "bg-[#F7F8FC]/70 font-bold dark:bg-[#171D58]/60" : ""}>
                    <td className="py-1.5 pr-3">{lbl}</td>
                    <td className="py-1.5 text-right">{formatCrores(val)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Cash Flow Statement */}
      {cf && (
        <div className="corp-card p-6">
          <h3 className="type-card text-[#10122F] dark:text-white">
            Cash Flow Statement ({year} — ₹ Crore)
          </h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ["Operating Cash Flow", cf.operatingCashFlow],
              ["Investing Cash Flow", cf.investingCashFlow],
              ["Financing Cash Flow", cf.financingCashFlow],
              ["Net Change in Cash", cf.netChangeInCash],
              ["Opening Cash", cf.openingCash],
              ["Closing Cash", cf.closingCash]
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-3.5 dark:border-white/15 dark:bg-[#080B35]">
                <span className="text-[11px] text-[#626879] dark:text-[#D4D7E5]">{k}</span>
                <strong className="mt-0.5 block text-[14px] tabular-nums text-[#10122F] dark:text-white">{formatCrores(v)}</strong>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
