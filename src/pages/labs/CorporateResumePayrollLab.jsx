import React, { useMemo, useState } from "react";
import { Download, Printer, ShieldAlert, UserPlus } from "lucide-react";
import LabShell from "../../components/labs/LabShell";
import ValidationMessage from "../../components/labs/ValidationMessage";
import resumeData from "../../data/resumeSamples.json";
import payrollRules from "../../data/payrollRules.json";
import { scoreCandidateAgainstJob } from "../../utils/resumeScoring";
import { detectScreeningBias } from "../../utils/biasDetection";
import { calculatePayroll } from "../../utils/payrollFormulas";
import { computeLabScore } from "../../utils/labScoring";
import { formatINR } from "../../utils/salaryFormatter";
import { downloadTextPdf } from "../../utils/pdfExport";

export default function CorporateResumePayrollLab({ lab }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [activeTab, setActiveTab] = useState("screening");

  // Module A: Resume Screening & Bias State
  const [selectedJdId, setSelectedJdId] = useState(resumeData.jobDescriptions[0].id);
  const [jdDraftText, setJdDraftText] = useState(resumeData.jobDescriptions[0].descriptionText);
  const [pickedCandidateIds, setPickedCandidateIds] = useState([]);
  const [screenErr, setScreenErr] = useState("");
  const [screenDone, setScreenDone] = useState(false);

  // Module B: Payroll State
  const [configId, setConfigId] = useState(payrollRules.configurations[0].id);
  const [ptStateName, setPtStateName] = useState(payrollRules.stateProfessionalTax[0].state);
  const [payrollMonth, setPayrollMonth] = useState("December 2026");
  const [employees, setEmployees] = useState(payrollRules.sampleEmployees);
  const [selectedEmpId, setSelectedEmpId] = useState(payrollRules.sampleEmployees[0].empId);
  const [newEmp, setNewEmp] = useState({
    empId: "EMP-103",
    name: "",
    designation: "Junior Accountant",
    basic: 16000,
    hra: 5000,
    da: 0,
    conveyance: 1200,
    specialAllowance: 1800,
    otherAllowances: 0,
    tdsMonthly: 0,
    otherDeductions: 0
  });
  const [payErr, setPayErr] = useState("");
  const [studentNetPayInput, setStudentNetPayInput] = useState("");

  const activeJd = useMemo(
    () => resumeData.jobDescriptions.find((j) => j.id === selectedJdId) || resumeData.jobDescriptions[0],
    [selectedJdId]
  );

  const visibleCandidates = useMemo(() => {
    if (difficulty === "easy") return resumeData.resumes.slice(0, 5);
    if (difficulty === "medium") return resumeData.resumes.slice(0, 10);
    return resumeData.resumes;
  }, [difficulty]);

  const scoredCandidates = useMemo(() => {
    return visibleCandidates
      .map((cand) => ({
        candidate: cand,
        evalResult: scoreCandidateAgainstJob(cand, activeJd)
      }))
      .sort((a, b) => b.evalResult.overallScore - a.evalResult.overallScore);
  }, [visibleCandidates, activeJd]);

  const biasAudit = useMemo(
    () => detectScreeningBias(jdDraftText, resumeData.biasRules),
    [jdDraftText]
  );

  const activeConfig = useMemo(
    () => payrollRules.configurations.find((c) => c.id === configId) || payrollRules.configurations[0],
    [configId]
  );
  const activePtSchedule = useMemo(
    () => payrollRules.stateProfessionalTax.find((s) => s.state === ptStateName) || payrollRules.stateProfessionalTax[0],
    [ptStateName]
  );

  const currentEmp = useMemo(
    () => employees.find((e) => e.empId === selectedEmpId) || employees[0],
    [employees, selectedEmpId]
  );

  const payrollComputed = useMemo(() => {
    return calculatePayroll({
      ...currentEmp,
      config: activeConfig,
      statePtSchedule: activePtSchedule,
      existingEmployeeIds: []
    });
  }, [currentEmp, activeConfig, activePtSchedule]);

  const handleJdChange = (id) => {
    setSelectedJdId(id);
    const jd = resumeData.jobDescriptions.find((j) => j.id === id);
    if (jd) setJdDraftText(jd.descriptionText);
    setPickedCandidateIds([]);
    setScreenDone(false);
    setScreenErr("");
  };

  const handleToggleCandidate = (cid) => {
    setPickedCandidateIds((prev) =>
      prev.includes(cid) ? prev.filter((x) => x !== cid) : [...prev, cid]
    );
  };

  const handleAddEmployee = () => {
    setPayErr("");
    const check = calculatePayroll({
      ...newEmp,
      config: activeConfig,
      statePtSchedule: activePtSchedule,
      existingEmployeeIds: employees.map((e) => e.empId)
    });
    if (!check.valid) {
      setPayErr(check.error);
      return;
    }
    const created = {
      ...newEmp,
      basic: Number(newEmp.basic),
      hra: Number(newEmp.hra),
      da: Number(newEmp.da),
      conveyance: Number(newEmp.conveyance),
      specialAllowance: Number(newEmp.specialAllowance),
      otherAllowances: Number(newEmp.otherAllowances),
      tdsMonthly: Number(newEmp.tdsMonthly),
      otherDeductions: Number(newEmp.otherDeductions)
    };
    setEmployees((prev) => [...prev, created]);
    setSelectedEmpId(created.empId);
    setNewEmp((p) => ({ ...p, empId: `EMP-${104 + employees.length}`, name: "" }));
  };

  const handleDownloadPayslipPdf = () => {
    if (!payrollComputed.valid || !currentEmp) return;
    downloadTextPdf(`${currentEmp.empId}_Payslip.pdf`, `Monthly Payslip — ${payrollMonth}`, [
      {
        heading: "Employer & Employee Details (Educational Sample Data)",
        lines: [
          `Company: Malabar Commerce Training Pvt. Ltd. (Sample)`,
          `Employee ID: ${currentEmp.empId} | Name: ${currentEmp.name}`,
          `Designation: ${currentEmp.designation} | Config: ${activeConfig.label}`,
          `State PT Schedule: ${activePtSchedule.state}`
        ]
      },
      {
        heading: "Earnings Breakdown (INR)",
        lines: [
          `Basic Salary: INR ${payrollComputed.earnings.basic}`,
          `HRA: INR ${payrollComputed.earnings.hra} | DA: INR ${payrollComputed.earnings.da}`,
          `Conveyance: INR ${payrollComputed.earnings.conveyance} | Special Allowance: INR ${payrollComputed.earnings.specialAllowance}`,
          `GROSS SALARY: INR ${payrollComputed.earnings.grossSalary}`
        ]
      },
      {
        heading: "Statutory & Other Deductions (INR)",
        lines: [
          `Employee EPF (Statutory): INR ${payrollComputed.deductions.employeeEpf}`,
          `Employee ESI (${payrollComputed.deductions.esiEligible ? "Eligible" : "Exempt above threshold"}): INR ${payrollComputed.deductions.employeeEsi}`,
          `Professional Tax (State Schedule): INR ${payrollComputed.deductions.professionalTax}`,
          `TDS / Income Tax: INR ${payrollComputed.deductions.tds}`,
          `Other Authorized Deductions: INR ${payrollComputed.deductions.otherDeductions}`,
          `TOTAL DEDUCTIONS: INR ${payrollComputed.deductions.totalDeductions}`,
          `NET SALARY PAYABLE: INR ${payrollComputed.netSalary}`
        ]
      }
    ]);
  };

  const handleSubmitCombined = (hintsUsed, onSubmitAttempt) => {
    setScreenErr("");
    setPayErr("");
    if (activeTab === "screening") {
      if (pickedCandidateIds.length === 0) {
        setScreenErr("Shortlist at least 1 candidate before submitting your screening evaluation.");
        return;
      }
      const topIds = scoredCandidates.slice(0, 2).map((x) => x.candidate.id);
      const hitTop = pickedCandidateIds.some((id) => topIds.includes(id));
      const biasCleaned = biasAudit.flaggedCount === 0;
      const earned = (hitTop ? 0.6 : 0.25) + (biasCleaned ? 0.4 : 0.15);
      setScreenDone(true);
      const scored = computeLabScore({ earnedPoints: earned, maxPoints: 1, hintsUsed });
      onSubmitAttempt(
        scored,
        biasCleaned
          ? "Fair JD audit completed (0 bias warnings) and top competency candidate shortlisted."
          : `Shortlist saved, though ${biasAudit.flaggedCount} biased criterion warning(s) remain in the Job Description.`
      );
      return;
    }

    if (!payrollComputed.valid) {
      setPayErr(payrollComputed.error);
      return;
    }
    const enteredNet = Number(studentNetPayInput);
    if (!studentNetPayInput || !Number.isFinite(enteredNet)) {
      setPayErr("Enter your verified Net Salary figure to check payroll calculation accuracy.");
      return;
    }
    const diff = Math.abs(enteredNet - payrollComputed.netSalary);
    const accurate = diff <= 10;
    const scored = computeLabScore({
      earnedPoints: accurate ? 1 : 0.4,
      maxPoints: 1,
      hintsUsed
    });
    onSubmitAttempt(
      scored,
      accurate
        ? `Exact payroll verified! Gross ${formatINR(payrollComputed.earnings.grossSalary)} - Deductions ${formatINR(payrollComputed.deductions.totalDeductions)} = Net ${formatINR(payrollComputed.netSalary)}.`
        : `Submitted Net Pay ${formatINR(enteredNet)} vs computed Net Pay ${formatINR(payrollComputed.netSalary)}. Review EPF ceiling & ESI eligibility.`
    );
  };

  const handleReset = () => {
    setPickedCandidateIds([]);
    setScreenDone(false);
    setScreenErr("");
    setPayErr("");
    setStudentNetPayInput("");
    setEmployees(payrollRules.sampleEmployees);
    setSelectedEmpId(payrollRules.sampleEmployees[0].empId);
    setJdDraftText(activeJd.descriptionText);
  };

  return (
    <LabShell
      lab={lab}
      difficulty={difficulty}
      onDifficultyChange={(d) => {
        setDifficulty(d);
        setPickedCandidateIds([]);
      }}
      onResetWorkspace={handleReset}
      disclaimer={`Educational Fairness & Payroll Training: Resumes are synthetic. ${payrollRules.metadata.notes}`}
      instructions={[
        "Module A: Review the Job Description, remove any biased age/gender/marital phrasing flagged by the Bias Detector, and shortlist top skill matches.",
        "Module B: Pick an EPFO statutory config & State PT schedule, review or add a synthetic employee, verify Net Salary, and export a PDF payslip."
      ]}
    >
      {({ hintsUsed, onSubmitAttempt }) => (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("screening")}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                activeTab === "screening"
                  ? "bg-[#1A7DF0] text-white"
                  : "border border-[#080B35]/12 bg-white text-[#10122F] dark:border-white/15 dark:bg-[#111648] dark:text-white"
              }`}
            >
              Module A: Bias-Flagging Resume Screening ({visibleCandidates.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("payroll")}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                activeTab === "payroll"
                  ? "bg-[#1A7DF0] text-white"
                  : "border border-[#080B35]/12 bg-white text-[#10122F] dark:border-white/15 dark:bg-[#111648] dark:text-white"
              }`}
            >
              Module B: Statutory Payroll &amp; Payslip Engine
            </button>
          </div>

          {activeTab === "screening" && (
            <div className="space-y-4">
              <div className="corp-card p-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="hr-jd-select" className="mb-1 block text-xs font-bold">Target Job Opening</label>
                    <select
                      id="hr-jd-select"
                      value={selectedJdId}
                      onChange={(e) => handleJdChange(e.target.value)}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm dark:border-white/15 dark:bg-[#080B35]"
                    >
                      {resumeData.jobDescriptions.map((j) => (
                        <option key={j.id} value={j.id}>{j.title} ({j.department})</option>
                      ))}
                    </select>
                  </div>
                  <div className="rounded-xl bg-[#F7F8FC] p-3 text-xs dark:bg-[#080B35]">
                    <p><strong>Required Qual:</strong> {activeJd.requiredQualification} | <strong>Min Exp:</strong> {activeJd.minExperienceYears} yr(s)</p>
                    <p className="mt-1"><strong>Skills:</strong> {[...activeJd.requiredTechnicalSkills, ...activeJd.requiredSoftSkills].join(", ")}</p>
                  </div>
                </div>

                <div className="mt-4">
                  <label htmlFor="hr-jd-text" className="mb-1 block text-xs font-bold">
                    Job Description / Screening Criteria Text (Audit &amp; Edit to Remove Bias)
                  </label>
                  <textarea
                    id="hr-jd-text"
                    rows={2}
                    value={jdDraftText}
                    onChange={(e) => setJdDraftText(e.target.value)}
                    className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-xs dark:border-white/15 dark:bg-[#080B35]"
                  />
                </div>

                {biasAudit.flaggedCount > 0 ? (
                  <div className="mt-3 rounded-xl border border-amber-300 bg-[#F7F8FC] p-3 text-xs dark:border-amber-800 dark:bg-amber-950/30">
                    <div className="flex items-center gap-1.5 font-bold text-[#7957F5] dark:text-amber-300">
                      <ShieldAlert className="h-4 w-4" />
                      {biasAudit.flaggedCount} Fairness / Bias Warning(s) Detected
                    </div>
                    <ul className="mt-2 space-y-1.5">
                      {biasAudit.findings.map((f) => (
                        <li key={f.ruleId} className="text-[#7957F5] dark:text-amber-200">
                          <strong>{f.category}</strong> (&ldquo;{f.matchedTerms.join(", ")}&rdquo;): {f.fairnessIssue}{" "}
                          <span className="font-semibold">Neutral fix:</span> {f.neutralAlternative}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="mt-3 rounded-xl bg-[#F7F8FC] p-2.5 text-xs font-semibold text-[#7957F5] dark:bg-emerald-950/30 dark:text-emerald-300">
                    No prohibited bias phrases detected in the Job Description.
                  </p>
                )}
              </div>

              <ValidationMessage type="error" message={screenErr} />

              <div className="corp-card p-5">
                <h3 className="text-sm font-bold text-[#10122F] dark:text-white">
                  Synthetic Candidate Rankings ({visibleCandidates.length} Applicants)
                </h3>
                <div className="table-scroll mt-3">
                  <table className="min-w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#080B35]/12 text-[11px] uppercase text-[#626879] dark:border-white/15">
                        <th className="py-2 pr-2">Pick</th>
                        <th className="py-2 px-2">Candidate</th>
                        <th className="py-2 px-2">Qual Match</th>
                        <th className="py-2 px-2">Skill Match</th>
                        <th className="py-2 px-2">Exp Match</th>
                        <th className="py-2 px-2">Overall</th>
                        <th className="py-2 pl-2">System Rec</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8E8ED] dark:divide-[#080B35]">
                      {scoredCandidates.map(({ candidate, evalResult }) => {
                        const checked = pickedCandidateIds.includes(candidate.id);
                        return (
                          <tr key={candidate.id} className={checked ? "bg-[#F7F8FC]/50 dark:bg-[#171D58]/20" : ""}>
                            <td className="py-2 pr-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleToggleCandidate(candidate.id)}
                                aria-label={`Shortlist ${candidate.id}`}
                              />
                            </td>
                            <td className="py-2 px-2">
                              <span className="font-bold text-[#10122F] dark:text-white">{candidate.id}: {candidate.name}</span>
                              <span className="block text-[11px] text-[#626879]">{candidate.qualification} • {candidate.experienceYears}y</span>
                            </td>
                            <td className="py-2 px-2 tabular-nums">{evalResult.qualificationMatchPct}%</td>
                            <td className="py-2 px-2 tabular-nums">{evalResult.skillMatchPct}%</td>
                            <td className="py-2 px-2 tabular-nums">{evalResult.experienceMatchPct}%</td>
                            <td className="py-2 px-2 font-bold tabular-nums text-[#7957F5] dark:text-[#15D4D9]">{evalResult.overallScore}%</td>
                            <td className="py-2 pl-2">{evalResult.recommendedStatus}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[#626879]">
                    Selected: {pickedCandidateIds.length} candidate(s)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSubmitCombined(hintsUsed, onSubmitAttempt)}
                    className="rounded-xl bg-[#1A7DF0] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#7957F5]"
                  >
                    Submit Fair Screening Decision
                  </button>
                </div>
                {screenDone && (
                  <p className="mt-2 text-xs text-[#626879]">
                    Educational audit note: Protected attributes are excluded from algorithmic scoring.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === "payroll" && (
            <div className="space-y-4">
              <div className="corp-card p-5">
                <div className="grid gap-3 sm:grid-cols-3 text-xs">
                  <div>
                    <label htmlFor="pay-cfg" className="mb-1 block font-bold">Statutory Rule Version</label>
                    <select
                      id="pay-cfg"
                      value={configId}
                      onChange={(e) => setConfigId(e.target.value)}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-2.5 py-2 dark:border-white/15 dark:bg-[#080B35]"
                    >
                      {payrollRules.configurations.map((c) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="pay-pt" className="mb-1 block font-bold">State PT Schedule</label>
                    <select
                      id="pay-pt"
                      value={ptStateName}
                      onChange={(e) => setPtStateName(e.target.value)}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-2.5 py-2 dark:border-white/15 dark:bg-[#080B35]"
                    >
                      {payrollRules.stateProfessionalTax.map((s) => (
                        <option key={s.state} value={s.state}>{s.state}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="pay-emp" className="mb-1 block font-bold">Select Employee Record</label>
                    <select
                      id="pay-emp"
                      value={selectedEmpId}
                      onChange={(e) => setSelectedEmpId(e.target.value)}
                      className="w-full rounded-full border border-[#080B35]/12 bg-white px-2.5 py-2 dark:border-white/15 dark:bg-[#080B35]"
                    >
                      {employees.map((e) => (
                        <option key={e.empId} value={e.empId}>{e.empId} — {e.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Add custom employee */}
                <details className="mt-4 rounded-full border border-[#080B35]/12 p-3 text-xs dark:border-white/15">
                  <summary className="cursor-pointer font-bold inline-flex items-center gap-1.5">
                    <UserPlus className="h-3.5 w-3.5 text-[#7957F5]" /> Add Custom Synthetic Employee
                  </summary>
                  <div className="mt-3 grid gap-2 sm:grid-cols-4">
                    <input type="text" placeholder="Emp ID" value={newEmp.empId} onChange={(e) => setNewEmp((p) => ({ ...p, empId: e.target.value }))} className="rounded-lg border px-2.5 py-1.5 dark:border-white/15 dark:bg-[#080B35]" />
                    <input type="text" placeholder="Full Name" value={newEmp.name} onChange={(e) => setNewEmp((p) => ({ ...p, name: e.target.value }))} className="rounded-lg border px-2.5 py-1.5 dark:border-white/15 dark:bg-[#080B35]" />
                    <input type="number" placeholder="Basic ₹" value={newEmp.basic} onChange={(e) => setNewEmp((p) => ({ ...p, basic: e.target.value }))} className="rounded-lg border px-2.5 py-1.5 dark:border-white/15 dark:bg-[#080B35]" />
                    <input type="number" placeholder="HRA ₹" value={newEmp.hra} onChange={(e) => setNewEmp((p) => ({ ...p, hra: e.target.value }))} className="rounded-lg border px-2.5 py-1.5 dark:border-white/15 dark:bg-[#080B35]" />
                    <input type="number" placeholder="Special Allow ₹" value={newEmp.specialAllowance} onChange={(e) => setNewEmp((p) => ({ ...p, specialAllowance: e.target.value }))} className="rounded-lg border px-2.5 py-1.5 dark:border-white/15 dark:bg-[#080B35]" />
                    <input type="number" placeholder="TDS Monthly ₹" value={newEmp.tdsMonthly} onChange={(e) => setNewEmp((p) => ({ ...p, tdsMonthly: e.target.value }))} className="rounded-lg border px-2.5 py-1.5 dark:border-white/15 dark:bg-[#080B35]" />
                    <input type="text" placeholder="Month" value={payrollMonth} onChange={(e) => setPayrollMonth(e.target.value)} className="rounded-lg border px-2.5 py-1.5 dark:border-white/15 dark:bg-[#080B35]" />
                    <button type="button" onClick={handleAddEmployee} className="rounded-lg bg-[#1A7DF0] px-3 py-1.5 font-bold text-white dark:bg-[#1A7DF0]">
                      Save Employee
                    </button>
                  </div>
                </details>
              </div>

              <ValidationMessage type="error" message={payErr || (!payrollComputed.valid ? payrollComputed.error : "")} />

              {payrollComputed.valid && currentEmp && (
                <div className="corp-card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#080B35]/12 pb-3 dark:border-white/15">
                    <div>
                      <span className="text-[11px] font-bold uppercase text-[#7957F5]">Payslip Preview ({payrollMonth})</span>
                      <h3 className="text-base font-bold text-[#10122F] dark:text-white">
                        {currentEmp.name} ({currentEmp.empId}) — {currentEmp.designation}
                      </h3>
                    </div>
                    <div className="flex gap-2 no-print">
                      <button type="button" onClick={handleDownloadPayslipPdf} className="inline-flex items-center gap-1 rounded-full bg-[#1A7DF0] px-3 py-1.5 text-xs font-semibold text-white dark:bg-slate-700">
                        <Download className="h-3.5 w-3.5" /> PDF Payslip
                      </button>
                      <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1 rounded-full border border-[#080B35]/12 px-3 py-1.5 text-xs font-semibold dark:border-white/15">
                        <Printer className="h-3.5 w-3.5" /> Print
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2 text-xs">
                    <div className="rounded-xl bg-[#F7F8FC] p-4 dark:bg-[#080B35] space-y-1.5">
                      <p className="font-bold uppercase text-[#626879]">Earnings</p>
                      <div className="flex justify-between"><span>Basic Salary</span><strong className="tabular-nums">{formatINR(payrollComputed.earnings.basic)}</strong></div>
                      <div className="flex justify-between"><span>HRA + DA</span><strong className="tabular-nums">{formatINR(payrollComputed.earnings.hra + payrollComputed.earnings.da)}</strong></div>
                      <div className="flex justify-between"><span>Conveyance + Special</span><strong className="tabular-nums">{formatINR(payrollComputed.earnings.conveyance + payrollComputed.earnings.specialAllowance)}</strong></div>
                      <div className="flex justify-between border-t border-[#080B35]/12 pt-1.5 font-bold dark:border-white/15">
                        <span>Gross Salary</span><span className="tabular-nums">{formatINR(payrollComputed.earnings.grossSalary)}</span>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#F7F8FC] p-4 dark:bg-[#080B35] space-y-1.5">
                      <p className="font-bold uppercase text-[#626879]">Statutory &amp; Other Deductions</p>
                      <div className="flex justify-between"><span>Employee EPF (Statutory)</span><strong className="tabular-nums">{formatINR(payrollComputed.deductions.employeeEpf)}</strong></div>
                      <div className="flex justify-between"><span>Employee ESI ({payrollComputed.deductions.esiEligible ? "0.75%" : "Exempt"})</span><strong className="tabular-nums">{formatINR(payrollComputed.deductions.employeeEsi)}</strong></div>
                      <div className="flex justify-between"><span>Professional Tax</span><strong className="tabular-nums">{formatINR(payrollComputed.deductions.professionalTax)}</strong></div>
                      <div className="flex justify-between"><span>Income Tax (TDS) + Other</span><strong className="tabular-nums">{formatINR(payrollComputed.deductions.tds + payrollComputed.deductions.otherDeductions)}</strong></div>
                      <div className="flex justify-between border-t border-[#080B35]/12 pt-1.5 font-bold text-emerald-700 dark:border-white/15 dark:text-emerald-400">
                        <span>Net Salary Payable</span><span className="tabular-nums">{formatINR(payrollComputed.netSalary)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-[#080B35]/12 pt-4 dark:border-white/15">
                    <div className="flex-1 min-w-[200px]">
                      <label htmlFor="pay-verify-net" className="mb-1 block text-xs font-bold">
                        Confirm Net Salary Payable (₹) to Record Lab Attempt
                      </label>
                      <input
                        id="pay-verify-net"
                        type="number"
                        value={studentNetPayInput}
                        onChange={(e) => setStudentNetPayInput(e.target.value)}
                        placeholder={`Hint: Gross - Deductions`}
                        className="w-full rounded-full border border-[#080B35]/12 bg-white px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSubmitCombined(hintsUsed, onSubmitAttempt)}
                      className="rounded-xl bg-[#1A7DF0] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#7957F5]"
                    >
                      Verify Payroll &amp; Submit
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </LabShell>
  );
}
