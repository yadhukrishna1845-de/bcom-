/**
 * Pure configurable Indian statutory & sample payroll engine.
 */

export function calculatePayroll({
  empId,
  name,
  basic,
  hra = 0,
  da = 0,
  conveyance = 0,
  specialAllowance = 0,
  otherAllowances = 0,
  tdsMonthly = 0,
  otherDeductions = 0,
  config,
  statePtSchedule,
  existingEmployeeIds = []
}) {
  if (!String(empId || "").trim() || !String(name || "").trim()) {
    return { valid: false, error: "Employee ID and Name are required." };
  }
  if (existingEmployeeIds.includes(String(empId).trim())) {
    return { valid: false, error: `Duplicate Employee ID: ${empId} already exists in this batch.` };
  }

  const earningsInputs = [basic, hra, da, conveyance, specialAllowance, otherAllowances];
  const dedInputs = [tdsMonthly, otherDeductions];
  if ([...earningsInputs, ...dedInputs].some((v) => !Number.isFinite(Number(v)) || Number(v) < 0)) {
    return { valid: false, error: "Salary components and deductions cannot be negative or invalid numbers." };
  }

  const b = Number(basic);
  if (b <= 0) {
    return { valid: false, error: "Basic Salary must be greater than zero." };
  }
  const h = Number(hra) || 0;
  const d = Number(da) || 0;
  const conv = Number(conveyance) || 0;
  const spec = Number(specialAllowance) || 0;
  const otherEarn = Number(otherAllowances) || 0;

  const grossSalary = Math.round(b + h + d + conv + spec + otherEarn);
  if (grossSalary <= 0) {
    return { valid: false, error: "Gross salary must exceed ₹0." };
  }

  const rule = config || {
    epfWageCeiling: 25000,
    epfEmployeePct: 12,
    epfEmployerEpsPct: 8.33,
    epfEmployerEpfPct: 3.67,
    esiGrossCeiling: 21000,
    esiEmployeePct: 0.75,
    esiEmployerPct: 3.25
  };

  // EPF calculated on (Basic + DA) capped at statutory ceiling unless voluntarily higher; here strictly ceiling-capped per statutory default
  const epfBase = Math.min(b + d, Number(rule.epfWageCeiling));
  const employeeEpf = Math.round((epfBase * Number(rule.epfEmployeePct)) / 100);
  const employerEps = Math.round((epfBase * Number(rule.epfEmployerEpsPct)) / 100);
  const employerEpf = Math.round((epfBase * Number(rule.epfEmployerEpfPct)) / 100);

  // ESI applies on gross wages only if Gross Salary <= esiGrossCeiling
  const esiEligible = grossSalary <= Number(rule.esiGrossCeiling);
  const employeeEsi = esiEligible ? Math.ceil((grossSalary * Number(rule.esiEmployeePct)) / 100) : 0;
  const employerEsi = esiEligible ? Math.ceil((grossSalary * Number(rule.esiEmployerPct)) / 100) : 0;

  // State Professional Tax
  let professionalTax = 0;
  if (statePtSchedule?.monthlySlabs) {
    const slab = statePtSchedule.monthlySlabs.find(
      (s) => grossSalary >= s.minGross && grossSalary <= s.maxGross
    );
    professionalTax = slab ? Number(slab.tax) : 0;
  }

  const tds = Math.round(Number(tdsMonthly) || 0);
  const optDed = Math.round(Number(otherDeductions) || 0);
  const statutoryDeductions = employeeEpf + employeeEsi + professionalTax + tds;
  const totalDeductions = statutoryDeductions + optDed;
  const netSalary = grossSalary - totalDeductions;

  if (netSalary < 0) {
    return { valid: false, error: "Total deductions exceed gross salary resulting in negative net pay." };
  }

  return {
    valid: true,
    error: null,
    earnings: {
      basic: b,
      hra: h,
      da: d,
      conveyance: conv,
      specialAllowance: spec,
      otherAllowances: otherEarn,
      grossSalary
    },
    deductions: {
      employeeEpf,
      employeeEsi,
      esiEligible,
      professionalTax,
      tds,
      statutoryDeductions,
      otherDeductions: optDed,
      totalDeductions
    },
    employerContributions: {
      employerEps,
      employerEpf,
      employerEsi,
      totalEmployerStatutory: employerEps + employerEpf + employerEsi
    },
    netSalary,
    ctcMonthly: grossSalary + employerEps + employerEpf + employerEsi
  };
}
