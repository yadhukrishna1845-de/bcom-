import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

export default function FinancialTrendCharts({ company, financials, basis = "consolidated" }) {
  const [chartMode, setChartMode] = useState("line");
  const years = company.availableYears || ["FY 2022-23", "FY 2023-24", "FY 2024-25"];
  const basisData = financials?.[basis] || financials?.consolidated || {};

  const chartSeries = useMemo(() => {
    return years.map((yr) => {
      const y = basisData[yr];
      if (!y) return { year: yr };
      if (company.statementFormat === "bank") {
        const rev = y.incomeStatement.totalIncome;
        const prof = y.incomeStatement.netProfit;
        const nii = y.bankingIndicators?.nii ?? 0;
        const liab = y.balanceSheet.deposits + y.balanceSheet.borrowings + y.balanceSheet.otherLiabilities;
        return {
          year: yr,
          revenueOrIncome: rev,
          netProfit: prof,
          operatingOrNii: nii,
          totalAssets: y.balanceSheet.totalAssets,
          totalLiabilities: liab,
          marginPct: rev > 0 ? Math.round((prof / rev) * 1000) / 10 : 0,
          nimOrDe: y.bankingIndicators?.nimPct ?? 0
        };
      }
      const rev = y.incomeStatement.revenueFromOperations;
      const prof = y.incomeStatement.netProfit;
      const opProf = y.incomeStatement.operatingProfit;
      const liab =
        y.balanceSheet.longTermBorrowings +
        y.balanceSheet.shortTermBorrowings +
        y.balanceSheet.tradePayables +
        y.balanceSheet.otherLiabilities;
      const debt = y.balanceSheet.longTermBorrowings + y.balanceSheet.shortTermBorrowings;
      const de = y.balanceSheet.totalEquity > 0 ? Math.round((debt / y.balanceSheet.totalEquity) * 100) / 100 : 0;
      return {
        year: yr,
        revenueOrIncome: rev,
        netProfit: prof,
        operatingOrNii: opProf,
        totalAssets: y.balanceSheet.totalAssets,
        totalLiabilities: liab,
        ocf: y.cashFlowStatement?.operatingCashFlow ?? null,
        marginPct: rev > 0 ? Math.round((prof / rev) * 1000) / 10 : 0,
        nimOrDe: de
      };
    });
  }, [years, basisData, company.statementFormat]);

  const renderChart = (series, title, keys) => (
    <div className="corp-card p-6">
      <h3 className="type-card text-[#10122F] dark:text-white">{title}</h3>
      <div className="mt-4 h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chartMode === "bar" ? (
            <BarChart data={series}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="year" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              {keys.map((k) => <Bar key={k.key} dataKey={k.key} name={k.label} fill={k.color} radius={[6, 6, 0, 0]} />)}
            </BarChart>
          ) : chartMode === "area" ? (
            <AreaChart data={series}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="year" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              {keys.map((k) => <Area key={k.key} type="monotone" dataKey={k.key} name={k.label} stroke={k.color} fill={k.color} fillOpacity={0.18} />)}
            </AreaChart>
          ) : (
            <LineChart data={series}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="year" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              {keys.map((k) => <Line key={k.key} type="monotone" dataKey={k.key} name={k.label} stroke={k.color} strokeWidth={2.5} />)}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );

  const isBank = company.statementFormat === "bank";

  return (
    <div className="space-y-4">
      <div className="corp-card flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-[12px]">
        <span className="font-bold text-[#10122F] dark:text-white">
          3-Year Financial Trends ({basis}, INR Crore / %)
        </span>
        <div className="flex gap-1.5">
          {[
            { id: "line", label: "Line Chart" },
            { id: "bar", label: "Bar Chart" },
            { id: "area", label: "Area Chart" }
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setChartMode(m.id)}
              className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                chartMode === m.id
                  ? "bg-[#1A7DF0] text-white"
                  : "border border-[#080B35]/12 text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:text-white"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {renderChart(
          chartSeries,
          isBank ? "Total Income & NII Trend (₹ Cr)" : "Revenue & Operating Profit Trend (₹ Cr)",
          [
            { key: "revenueOrIncome", label: isBank ? "Total Income" : "Revenue", color: "#7957F5" },
            { key: "operatingOrNii", label: isBank ? "Net Interest Income (NII)" : "Operating Profit", color: "#15D4D9" }
          ]
        )}
        {renderChart(
          chartSeries,
          isBank ? "Net Profit & Margin % Trend" : "Net Profit & Operating Cash Flow Trend (₹ Cr)",
          isBank
            ? [{ key: "netProfit", label: "Net Profit (₹ Cr)", color: "#D92BEA" }]
            : [
                { key: "netProfit", label: "Net Profit (₹ Cr)", color: "#D92BEA" },
                { key: "ocf", label: "Operating Cash Flow (₹ Cr)", color: "#7BF2C0" }
              ]
        )}
        {renderChart(
          chartSeries,
          "Balance Sheet: Total Assets vs Total Liabilities (₹ Cr)",
          [
            { key: "totalAssets", label: "Total Assets", color: "#15D4D9" },
            { key: "totalLiabilities", label: isBank ? "Deposits + Borrowings + Liab" : "Total Liabilities", color: "#080B35" }
          ]
        )}
        {renderChart(
          chartSeries,
          isBank ? "Net Margin % & NIM % Trend" : "Net Profit Margin (%) & Debt-to-Equity (x)",
          [
            { key: "marginPct", label: "Net Profit Margin %", color: "#7957F5" },
            { key: "nimOrDe", label: isBank ? "NIM %" : "Debt-to-Equity (x)", color: "#F04450" }
          ]
        )}
      </div>
    </div>
  );
}
