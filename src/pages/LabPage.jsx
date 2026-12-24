import React from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import labsData from "../data/labs.json";
import { getDepartmentById } from "../utils/dataHelpers";
import JournalLedgerLab from "./labs/JournalLedgerLab";
import TaxWorkbenchLab from "./labs/TaxWorkbenchLab";
import RatioAnalyzerLab from "./labs/RatioAnalyzerLab";
import AuditChallengeLab from "./labs/AuditChallengeLab";
import LoanCreditRiskLab from "./labs/LoanCreditRiskLab";
import CamelAnalyzerLab from "./labs/CamelAnalyzerLab";
import BranchOperationsLab from "./labs/BranchOperationsLab";
import UnderwritingLab from "./labs/UnderwritingLab";
import WealthPortfolioLab from "./labs/WealthPortfolioLab";
import CorporateResumePayrollLab from "./labs/CorporateResumePayrollLab";
import SalesCRMLab from "./labs/SalesCRMLab";
import InventoryCashCycleLab from "./labs/InventoryCashCycleLab";
import MockExamRoom from "./labs/MockExamRoom";
import GovernmentFinanceLab from "./labs/GovernmentFinanceLab";
import KPIDashboardLab from "./labs/KPIDashboardLab";
import SAPP2PLab from "./labs/SAPP2PLab";
import CampaignROILab from "./labs/CampaignROILab";
import EcommerceOperationsLab from "./labs/EcommerceOperationsLab";
import ThreeStatementModelLab from "./labs/ThreeStatementModelLab";

const LEGACY_ALIASES = {
  "journal-ledger": "accounting-journal-ledger",
  "gst-income-tax": "accounting-tax-workbench",
  "ratio-analyzer": "accounting-ratio-analyzer",
  "audit-challenge": "accounting-audit-challenge",
  "loan-credit-risk": "banking-loan-credit-risk",
  "camel-analyzer": "banking-camel-analyzer",
  "banking-advisory": "banking-branch-operations",
  "underwriting-calc": "banking-underwriting-calculator",
  "wealth-portfolio": "banking-wealth-portfolio-builder",
  "resume-payroll": "corporate-resume-payroll",
  "sales-crm": "corporate-sales-crm",
  "supply-chain-wc": "corporate-inventory-cash-cycle",
  "govt-cases": "government-finance-audit",
  "kpi-dashboard": "tech-kpi-dashboard",
  "sap-fico": "tech-sap-fico-p2p",
  "campaign-roi": "tech-campaign-roi",
  "ecommerce-desk": "tech-ecommerce-operations",
  "three-statement-model": "tech-three-statement-model"
};

const LAB_COMPONENTS = {
  "accounting-journal-ledger": JournalLedgerLab,
  "accounting-tax-workbench": TaxWorkbenchLab,
  "accounting-ratio-analyzer": RatioAnalyzerLab,
  "accounting-audit-challenge": AuditChallengeLab,
  "banking-loan-credit-risk": LoanCreditRiskLab,
  "banking-camel-analyzer": CamelAnalyzerLab,
  "banking-branch-operations": BranchOperationsLab,
  "banking-underwriting-calculator": UnderwritingLab,
  "banking-wealth-portfolio-builder": WealthPortfolioLab,
  "corporate-resume-payroll": CorporateResumePayrollLab,
  "corporate-sales-crm": SalesCRMLab,
  "corporate-inventory-cash-cycle": InventoryCashCycleLab,
  "government-mock-exam": MockExamRoom,
  "government-finance-audit": GovernmentFinanceLab,
  "tech-kpi-dashboard": KPIDashboardLab,
  "tech-sap-fico-p2p": SAPP2PLab,
  "tech-campaign-roi": CampaignROILab,
  "tech-ecommerce-operations": EcommerceOperationsLab,
  "tech-three-statement-model": ThreeStatementModelLab
};

export default function LabPage({ forcedLabId }) {
  const params = useParams();
  const labId = forcedLabId || params.labId;

  if (!forcedLabId && labId && LEGACY_ALIASES[labId]) {
    return <Navigate to={`/labs/${LEGACY_ALIASES[labId]}`} replace />;
  }

  const lab = labsData.find((item) => item.id === labId);

  if (!lab) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="corp-card p-8">
          <AlertTriangle className="mx-auto h-10 w-10 text-[#7957F5]" />
          <h1 className="type-page mt-4 text-[#10122F] dark:text-white">
            Lab Not Found (404)
          </h1>
          <p className="mt-2 text-[14px] text-[#626879] dark:text-[#D4D7E5]">
            No interactive lab matched identifier <code className="rounded bg-[#F7F8FC] px-1.5 py-0.5 font-mono text-xs dark:bg-[#171D58]">{labId}</code>.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/labs"
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#1A7DF0] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#7957F5]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Labs
            </Link>
            <Link
              to="/departments"
              className="rounded-[10px] border border-[#080B35]/12 bg-white px-4 py-2 text-[13px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
            >
              Browse Departments
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const LabComponent = LAB_COMPONENTS[lab.id];

  if (!LabComponent) {
    const dept = getDepartmentById(lab.deptId);
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="corp-card p-8">
          <span className="inline-flex items-center rounded-full bg-[#F7F8FC] px-3 py-1 text-[12px] font-bold text-[#7957F5] dark:bg-[#171D58] dark:text-[#D4D7E5]">
            Lab Preview
          </span>
          <h1 className="type-page mt-3 text-[#10122F] dark:text-white">{lab.title}</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
            {lab.shortDescription}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/labs"
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#1A7DF0] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#7957F5]"
            >
              <ArrowLeft className="h-4 w-4" />
              Open Active Practice Labs
            </Link>
            {dept && (
              <Link
                to={`/departments/${dept.id}`}
                className="rounded-[10px] border border-[#080B35]/12 bg-white px-4 py-2 text-[13px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
              >
                Explore {dept.shortName}
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return <LabComponent lab={lab} examIdParam={params.examId} />;
}
