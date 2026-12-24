import React from "react";
import { ExternalLink } from "lucide-react";

export default function DataInformationPanel({ company, financials, selectedYear, basis }) {
  return (
    <div className="corp-card space-y-4 p-6 text-[13px]">
      <h3 className="type-card text-[#10122F] dark:text-white">
        Data Transparency &amp; Statement Metadata
      </h3>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-3.5 dark:border-white/15 dark:bg-[#080B35]">
          <span className="text-[11px] text-[#626879] dark:text-[#D4D7E5]">Data Classification</span>
          <strong className="mt-0.5 block text-[#7957F5] dark:text-[#D4D7E5]">{company.dataStatus}</strong>
        </div>
        <div className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-3.5 dark:border-white/15 dark:bg-[#080B35]">
          <span className="text-[11px] text-[#626879] dark:text-[#D4D7E5]">Reporting Period &amp; Basis</span>
          <strong className="mt-0.5 block text-[#10122F] dark:text-white">{selectedYear} &bull; {basis}</strong>
        </div>
        <div className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-3.5 dark:border-white/15 dark:bg-[#080B35]">
          <span className="text-[11px] text-[#626879] dark:text-[#D4D7E5]">Currency &amp; Unit</span>
          <strong className="mt-0.5 block text-[#10122F] dark:text-white">{financials?.currency || "INR"} ({financials?.unit || "₹ Crore"})</strong>
        </div>
        <div className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-3.5 dark:border-white/15 dark:bg-[#080B35]">
          <span className="text-[11px] text-[#626879] dark:text-[#D4D7E5]">Last Updated Date</span>
          <strong className="mt-0.5 block text-[#10122F] dark:text-white">{company.lastUpdated}</strong>
        </div>
      </div>
      <p className="text-[#626879] dark:text-[#D4D7E5]">
        <strong className="text-[#10122F] dark:text-white">Source Note:</strong> {company.sourceInfo}. Figures provided here are educational sample statements formatted after published investor disclosure layouts—verify official NSE/BSE filings before real-world investing.
      </p>
      <a
        href={company.website}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 font-semibold text-[#7957F5] hover:underline dark:text-[#15D4D9]"
      >
        Official Corporate Website ({company.website}) <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}
