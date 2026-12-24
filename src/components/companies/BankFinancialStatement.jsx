import React from "react";
import { formatCrores, formatPct } from "../../utils/financialFormatting";

export default function BankFinancialStatement({ yearData, year, basis, companyType = "Bank" }) {
  if (!yearData) return null;
  const { incomeStatement: inc, balanceSheet: bs, bankingIndicators: ind } = yearData;
  const isNbfc = String(companyType).toLowerCase().includes("nbfc");

  return (
    <div className="space-y-6 text-[12.5px]">
      <div className="rounded-xl border border-[#15D4D9]/25 bg-[#F7F8FC] px-4 py-3 text-[#10122F] dark:border-[#15D4D9]/35 dark:bg-[#171D58] dark:text-white">
        <strong>Banking Reporting Format ({basis}, {year}):</strong> Banks report Interest Earned, Interest Expended, Provisions, Customer Deposits, and Advances rather than corporate trading revenue or physical inventory.
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Bank Income Statement */}
        <div className="corp-card p-6">
          <h3 className="type-card text-[#10122F] dark:text-white">
            Profit &amp; Loss Statement (Banking Layout — ₹ Crore)
          </h3>
          <div className="table-scroll mt-3">
            <table className="min-w-full text-left">
              <tbody className="divide-y divide-[#E8E8ED] tabular-nums dark:divide-[#080B35]">
                {[
                  ["Interest Earned", inc.interestEarned],
                  ["Other Income", inc.otherIncome],
                  ["Total Income", inc.totalIncome, true],
                  ["Less: Interest Expended", inc.interestExpended],
                  ["Less: Operating Expenses", inc.operatingExpenses],
                  ["Less: Provisions & Contingencies", inc.provisionsAndContingencies],
                  ["Profit Before Tax (PBT)", inc.profitBeforeTax, true],
                  ["Less: Tax Expense", inc.taxExpense],
                  ["Net Profit", inc.netProfit, true]
                ].map(([label, val, bold]) => (
                  <tr key={label} className={bold ? "bg-[#F7F8FC]/70 font-bold dark:bg-[#171D58]/60" : ""}>
                    <td className="py-2 pr-3">{label}</td>
                    <td className="py-2 text-right">{formatCrores(val)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bank Balance Sheet */}
        <div className="corp-card p-6">
          <h3 className="type-card text-[#10122F] dark:text-white">
            Balance Sheet (Capital, Deposits &amp; Advances — ₹ Crore)
          </h3>
          <div className="table-scroll mt-3">
            <table className="min-w-full text-left">
              <tbody className="divide-y divide-[#E8E8ED] tabular-nums dark:divide-[#080B35]">
                <tr className="bg-[#F7F8FC] font-bold uppercase text-[10px] text-[#626879] dark:bg-[#171D58] dark:text-[#D4D7E5]"><td colSpan={2} className="px-2 py-1.5">Capital &amp; Liabilities</td></tr>
                {[
                  ["Share Capital", bs.capital],
                  ["Reserves & Surplus", bs.reservesAndSurplus],
                  [isNbfc ? "Public Deposits (if applicable)" : "Customer Deposits", bs.deposits],
                  ["Borrowings", bs.borrowings],
                  ["Other Liabilities & Provisions", bs.otherLiabilities],
                  ["Total Capital & Liabilities", bs.totalLiabilitiesAndEquity, true]
                ].map(([label, val, bold]) => (
                  <tr key={label} className={bold ? "bg-[#F7F8FC]/70 font-bold dark:bg-[#171D58]/60" : ""}>
                    <td className="py-1.5 pr-3">{label}</td>
                    <td className="py-1.5 text-right">{formatCrores(val)}</td>
                  </tr>
                ))}
                <tr className="bg-[#F7F8FC] font-bold uppercase text-[10px] text-[#626879] dark:bg-[#171D58] dark:text-[#D4D7E5]"><td colSpan={2} className="px-2 py-1.5">Assets</td></tr>
                {[
                  ["Cash & Balances with RBI", bs.cashAndRbi],
                  ["Balances with Banks & Money at Call", bs.balancesWithBanks],
                  ["Investments", bs.investments],
                  ["Advances (Loans)", bs.advances],
                  ["Fixed Assets", bs.fixedAssets],
                  ["Other Assets", bs.otherAssets],
                  ["Total Assets", bs.totalAssets, true]
                ].map(([label, val, bold]) => (
                  <tr key={label} className={bold ? "bg-[#F7F8FC]/70 font-bold dark:bg-[#171D58]/60" : ""}>
                    <td className="py-1.5 pr-3">{label}</td>
                    <td className="py-1.5 text-right">{formatCrores(val)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Banking Performance Indicators */}
      {ind && (
        <div className="corp-card p-6">
          <h3 className="type-card text-[#10122F] dark:text-white">
            Regulatory &amp; Banking Performance Indicators
          </h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {[
              ["Net Interest Income (NII)", formatCrores(ind.nii)],
              ["Net Interest Margin (NIM)", formatPct(ind.nimPct)],
              ["Gross NPA %", formatPct(ind.grossNpaPct)],
              ["Net NPA %", formatPct(ind.netNpaPct)],
              ["CASA Ratio %", isNbfc ? "N/A (NBFC)" : formatPct(ind.casaPct)],
              ["Capital Adequacy (CRAR)", formatPct(ind.carPct)],
              ["Return on Assets (ROA)", formatPct(ind.roaPct)],
              ["Return on Equity (ROE)", formatPct(ind.roePct)],
              ["Provision Coverage (PCR)", formatPct(ind.pcrPct)],
              ["Earnings Per Share (EPS)", ind.eps ? `₹${ind.eps}` : "Not available"]
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-3.5 dark:border-white/15 dark:bg-[#080B35]">
                <span className="text-[11px] text-[#626879] dark:text-[#D4D7E5]">{k}</span>
                <strong className="mt-0.5 block text-[14px] tabular-nums text-[#10122F] dark:text-white">{v}</strong>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
