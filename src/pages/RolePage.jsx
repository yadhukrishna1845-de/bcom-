import React from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Download, ExternalLink } from "lucide-react";
import Breadcrumbs from "../components/Breadcrumbs";
import RoleCard from "../components/RoleCard";
import CertificationTable from "../components/CertificationTable";
import SalaryCard from "../components/SalaryCard";
import CareerRoadmap from "../components/CareerRoadmap";
import InterviewAccordion from "../components/InterviewAccordion";
import { useApp } from "../context/AppContext";
import {
  getCertsForRole,
  getDepartmentById,
  getRelatedRoles,
  getRoleById,
  getSourceMeta
} from "../utils/dataHelpers";
import { getDeptTheme } from "../utils/theme";
import { downloadTextPdf } from "../utils/pdfExport";

export default function RolePage() {
  const { id } = useParams();
  const role = getRoleById(id);
  const { state, toggleSaveRole } = useApp();

  if (!role) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="corp-card p-8">
          <span className="inline-block rounded-full bg-rose-100 px-3 py-1 text-[12px] font-bold text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
            404 — Role Not Found
          </span>
          <h1 className="type-page mt-3 text-[#10122F] dark:text-white">
            Role &ldquo;{id}&rdquo; was not found
          </h1>
          <p className="mt-2 text-[14px] text-[#626879] dark:text-[#D4D7E5]">
            Browse our departments or run the Career Finder to discover matching roles.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/departments"
              className="rounded-[10px] bg-[#1A7DF0] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#7957F5]"
            >
              Browse Departments
            </Link>
            <Link
              to="/career-finder"
              className="rounded-[10px] border border-[#080B35]/12 bg-white px-4 py-2.5 text-[13px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
            >
              Start Career Finder
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const dept = getDepartmentById(role.deptId);
  const theme = getDeptTheme(role.accent);
  const srcMeta = getSourceMeta(role.sourceLabel);
  const roleCerts = getCertsForRole(role);
  const relatedRoles = getRelatedRoles(role);
  const saved = state.savedRoleIds.includes(role.id);
  const firstLabPath = dept?.labIds?.[0] ? `/labs/${dept.labIds[0]}` : `/departments/${role.deptId}`;

  const handleDownloadRoleRoadmap = () => {
    downloadTextPdf(
      `role-${role.id}-roadmap.pdf`,
      `${role.title} — Career & Learning Roadmap`,
      [
        {
          heading: "Role Summary",
          lines: [
            `Department: ${role.departmentName} | Level: ${role.careerLevel} | Work Style: ${role.workStyle}`,
            role.detailedOverview,
            `Tools: ${role.tools.join(", ")}`
          ]
        },
        {
          heading: "Career Progression",
          lines: role.progression.map((p) => `- ${p.stage}: ${p.role} (${p.focus})`)
        },
        ...role.roadmap.map((st) => ({
          heading: `Stage ${st.stage}: ${st.title}`,
          lines: [st.summary, ...st.tasks.map((t) => `- ${t}`)]
        }))
      ]
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6">
      <Breadcrumbs
        items={[
          { label: "Home", to: "/" },
          { label: "Departments", to: "/departments" },
          { label: role.departmentName, to: `/departments/${role.deptId}` },
          { label: role.title }
        ]}
      />

      {/* SECTION 1: ROLE OVERVIEW */}
      <section className="corp-bento-ice p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Link to={`/departments/${role.deptId}`} className={`rounded-full px-2.5 py-0.5 text-[12px] font-bold ${theme.badge}`}>
                {role.departmentName}
              </Link>
              <span className="rounded-lg bg-[#F7F8FC] px-2.5 py-0.5 text-[12px] font-semibold text-[#10122F] dark:bg-[#171D58] dark:text-white">
                Level: {role.careerLevel}
              </span>
              <span className="rounded-lg bg-[#F7F8FC] px-2.5 py-0.5 text-[12px] font-semibold text-[#10122F] dark:bg-[#171D58] dark:text-white">
                {role.workStyle}
              </span>
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${srcMeta.badgeClass}`}>
                {srcMeta.text}
              </span>
            </div>
            <h1 className="type-page mt-3 text-[#10122F] dark:text-white">
              {role.title}
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => toggleSaveRole(role.id)}
              aria-pressed={saved}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-[12px] font-semibold transition ${
                saved
                  ? "border-[#080B35]/12 bg-[#F7F8FC] text-[#7957F5] dark:border-[#15D4D9]/35 dark:bg-[#171D58] dark:text-[#D4D7E5]"
                  : "border-[#080B35]/12 bg-white text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#111648] dark:text-white"
              }`}
            >
              {saved ? "Saved Role" : "Save Role"}
            </button>
            <Link
              to={firstLabPath}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1A7DF0] px-5 py-2 text-[12px] font-semibold text-white transition hover:bg-[#7957F5]"
            >
              Practise Lab
            </Link>
          </div>
        </div>

        <p className="mt-4 max-w-4xl text-[15px] leading-relaxed text-[#10122F] dark:text-white sm:text-[16px]">
          {role.detailedOverview}
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-4 dark:border-white/15 dark:bg-[#080B35]">
            <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#7957F5] dark:text-[#15D4D9]">
              Qualifications &amp; Eligibility
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-[14px] text-[#10122F] dark:text-white">
              {role.qualifications.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-4 dark:border-white/15 dark:bg-[#080B35]">
            <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#7957F5] dark:text-[#15D4D9]">
              Hiring Industry Sectors
            </h2>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {role.industrySectors.map((sec) => (
                <span
                  key={sec}
                  className="rounded-lg border border-[#080B35]/12 bg-white px-2.5 py-1 text-[12px] font-semibold text-[#10122F] dark:border-white/15 dark:bg-[#111648] dark:text-white"
                >
                  {sec}
                </span>
              ))}
            </div>
          </div>
        </div>

        {role.govExamMeta && (
          <div className="mt-5 rounded-xl border border-[#15D4D9]/35 bg-[#F7F8FC] p-5 dark:border-[#15D4D9]/35 dark:bg-[#171D58]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[15px] font-bold text-[#10122F] dark:text-white">
                Competitive Exam Route: {role.govExamMeta.examName}
              </h2>
              <a
                href={role.govExamMeta.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#7957F5] hover:underline dark:text-[#15D4D9]"
              >
                Official Website
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="mt-2.5 grid gap-2 text-[13px] text-[#10122F] dark:text-white sm:grid-cols-2">
              <p><strong>Exam Stages:</strong> {role.govExamMeta.stages}</p>
              <p><strong>Age Limit:</strong> {role.govExamMeta.ageLimit}</p>
              <p><strong>Eligibility:</strong> {role.govExamMeta.eligibility}</p>
              <p><strong>Attempts:</strong> {role.govExamMeta.attempts}</p>
              <p className="sm:col-span-2"><strong>Syllabus:</strong> {role.govExamMeta.syllabus}</p>
              <p className="sm:col-span-2 text-[11px] text-[#626879] dark:text-[#D4D7E5]">
                <strong>Date Checked:</strong> {role.govExamMeta.dateChecked}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* SECTION 2: A TYPICAL WORKING DAY */}
      <section>
        <h2 className="type-section text-[#10122F] dark:text-white">2. A Typical Working Day</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { slot: "Morning", text: role.dayInLife.morning },
            { slot: "Midday", text: role.dayInLife.midday },
            { slot: "Afternoon", text: role.dayInLife.afternoon },
            { slot: "End of Day", text: role.dayInLife.endOfDay }
          ].map((item, idx) => (
            <div key={item.slot} className="corp-card p-5">
              <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${theme.badge}`}>
                0{idx + 1} &bull; {item.slot}
              </span>
              <p className="mt-3 text-[14px] leading-relaxed text-[#10122F] dark:text-white">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 3: DUTIES & RESPONSIBILITIES */}
      <section>
        <h2 className="type-section text-[#10122F] dark:text-white">3. Duties &amp; Responsibilities</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {[
            { title: "Primary Responsibilities", items: role.responsibilities.primary },
            { title: "Daily Activities", items: role.responsibilities.daily },
            { title: "Reporting Responsibilities", items: role.responsibilities.reporting },
            { title: "Professional Expectations", items: role.responsibilities.expectations }
          ].map((blk) => (
            <div key={blk.title} className="corp-card p-6">
              <h3 className="type-card text-[#10122F] dark:text-white">{blk.title}</h3>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[14px] text-[#626879] dark:text-[#D4D7E5]">
                {blk.items.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 4: SKILLS & LEARNING PATH */}
      <section className="space-y-5">
        <h2 className="type-section text-[#10122F] dark:text-white">4. Skills, Tools &amp; Learning Path</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="corp-card p-6">
            <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]">
              Technical Skills
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {role.technicalSkills.map((sk) => (
                <span key={sk} className={`rounded-lg px-2.5 py-1 text-[12px] font-semibold ${theme.badge}`}>
                  {sk}
                </span>
              ))}
            </div>
          </div>
          <div className="corp-card p-6">
            <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]">
              Soft Skills
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {role.softSkills.map((sk) => (
                <span
                  key={sk}
                  className="rounded-lg bg-[#F7F8FC] px-2.5 py-1 text-[12px] font-semibold text-[#10122F] dark:bg-[#171D58] dark:text-white"
                >
                  {sk}
                </span>
              ))}
            </div>
          </div>
          <div className="corp-card p-6">
            <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]">
              Software &amp; Tools
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {role.tools.map((tl) => (
                <span
                  key={tl}
                  className="rounded-lg border border-[#080B35]/12 bg-[#F7F8FC] px-2.5 py-1 font-mono text-[12px] font-semibold text-[#10122F] dark:border-white/15 dark:bg-[#080B35] dark:text-[#15D4D9]"
                >
                  {tl}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {["beginner", "intermediate", "advanced"].map((lvl) => {
            const step = role.learningPath[lvl];
            return (
              <div key={lvl} className="corp-card p-6">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#7957F5] dark:text-[#15D4D9]">
                  {lvl} Learning Path
                </span>
                <h3 className="type-card mt-1.5 text-[#10122F] dark:text-white">{step.focus}</h3>
                <p className="mt-2.5 text-[13px] text-[#626879] dark:text-[#D4D7E5]">
                  <strong className="text-[#10122F] dark:text-white">Practice:</strong> {step.exercise}
                </p>
                <p className="mt-1.5 text-[13px] text-[#626879] dark:text-[#D4D7E5]">
                  <strong className="text-[#10122F] dark:text-white">Resource:</strong> {step.resource}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 5: CERTIFICATIONS */}
      <section>
        <h2 className="type-section mb-4 text-[#10122F] dark:text-white">5. Relevant Certifications</h2>
        <CertificationTable certifications={roleCerts} title={`Recommended Credentials for ${role.title}`} />
      </section>

      {/* SECTION 6: INDICATIVE SALARY BANDS */}
      <section>
        <h2 className="type-section mb-4 text-[#10122F] dark:text-white">6. Indicative Salary Bands</h2>
        <SalaryCard salaryBands={role.salaryBands} accentHex={theme.hex} />
      </section>

      {/* SECTION 7: FOUR-STAGE CAREER ROADMAP & PROGRESSION */}
      <section className="space-y-4">
        <h2 className="type-section text-[#10122F] dark:text-white">7. Career Progression &amp; Four-Stage Roadmap</h2>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {role.progression.map((p) => (
            <div key={p.stage} className="corp-card p-5">
              <span className={`text-[12px] font-bold ${theme.text}`}>{p.stage}</span>
              <h3 className="mt-1 text-[16px] font-bold text-[#10122F] dark:text-white">{p.role}</h3>
              <p className="mt-1 text-[13px] text-[#626879] dark:text-[#D4D7E5]">{p.focus}</p>
            </div>
          ))}
        </div>
        <CareerRoadmap roadmap={role.roadmap} />
      </section>

      {/* SECTION 8: 10 INTERVIEW QUESTIONS & ANSWERS */}
      <section>
        <h2 className="type-section mb-4 text-[#10122F] dark:text-white">
          8. 10 Role-Specific Interview Questions &amp; Answers
        </h2>
        <InterviewAccordion questions={role.interviewQuestions} />
      </section>

      {/* RELATED ROLES */}
      {relatedRoles.length > 0 && (
        <section id="related-roles">
          <h2 className="type-section mb-4 text-[#10122F] dark:text-white">Related Roles</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {relatedRoles.map((rr) => (
              <RoleCard key={rr.id} role={rr} />
            ))}
          </div>
        </section>
      )}

      {/* SECTION 9: CAREER ACTIONS */}
      <section className="corp-card p-6 sm:p-7">
        <h2 className="type-card text-[#10122F] dark:text-white">9. Career Actions</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            to={`/departments/${role.deptId}`}
            className={`inline-flex items-center gap-1.5 rounded-[10px] px-4 py-2.5 text-[12px] font-semibold transition ${theme.button}`}
          >
            Explore Department
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => document.getElementById("related-roles")?.scrollIntoView({ behavior: "smooth" })}
            className="rounded-[10px] border border-[#080B35]/12 bg-white px-4 py-2.5 text-[12px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#171D58] dark:text-white"
          >
            View Related Roles
          </button>
          <Link
            to={`/career-finder?dept=${role.deptId}`}
            className="rounded-[10px] border border-[#080B35]/12 bg-white px-4 py-2.5 text-[12px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#171D58] dark:text-white"
          >
            Find Similar Careers
          </Link>
          <button
            type="button"
            onClick={handleDownloadRoleRoadmap}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#080B35]/12 bg-white px-4 py-2.5 text-[12px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#171D58] dark:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            Download Role Roadmap
          </button>
          <Link
            to="/career-finder"
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#1A7DF0] px-4 py-2.5 text-[12px] font-semibold text-white hover:bg-[#7957F5]"
          >
            Start Career Finder
          </Link>
        </div>
      </section>
    </div>
  );
}
