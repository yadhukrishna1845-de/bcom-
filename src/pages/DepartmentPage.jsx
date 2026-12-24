import React from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Download
} from "lucide-react";
import Breadcrumbs from "../components/Breadcrumbs";
import RoleCard from "../components/RoleCard";
import CertificationTable from "../components/CertificationTable";
import SalaryCard from "../components/SalaryCard";
import CareerRoadmap from "../components/CareerRoadmap";
import InterviewAccordion from "../components/InterviewAccordion";
import {
  getCertsForDepartment,
  getDepartmentById,
  getLabsForDepartment,
  getRolesForDepartment,
  getSourceMeta
} from "../utils/dataHelpers";
import { getDeptTheme } from "../utils/theme";
import { downloadTextPdf } from "../utils/pdfExport";

export default function DepartmentPage() {
  const { id } = useParams();
  const dept = getDepartmentById(id);

  if (!dept) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="corp-card p-8">
          <span className="inline-block rounded-full bg-rose-100 px-3 py-1 text-[12px] font-bold text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
            404 — Department Not Found
          </span>
          <h1 className="type-page mt-3 text-[#10122F] dark:text-white">
            Department &ldquo;{id}&rdquo; does not exist
          </h1>
          <p className="mt-2 text-[14px] text-[#626879] dark:text-[#D4D7E5]">
            Choose one of our commerce departments or take the Career Finder assessment.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/departments"
              className="rounded-[10px] bg-[#1A7DF0] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#7957F5]"
            >
              Back to Departments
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

  const theme = getDeptTheme(dept.accent);
  const srcMeta = getSourceMeta(dept.sourceLabel);
  const deptRoles = getRolesForDepartment(dept.id);
  const deptCerts = getCertsForDepartment(dept.id);
  const deptLabs = getLabsForDepartment(dept.id);

  const handleDownloadRoadmap = () => {
    downloadTextPdf(
      `bcom-${dept.id}-roadmap.pdf`,
      `${dept.name} — 4-Stage Career Roadmap`,
      [
        {
          heading: "Department Overview",
          lines: [dept.overview, `Technical Skills: ${dept.technicalSkills.join(", ")}`, `Soft Skills: ${dept.softSkills.join(", ")}`]
        },
        ...dept.roadmap.map((st) => ({
          heading: `Stage ${st.stage}: ${st.title}`,
          lines: [st.summary, ...st.tasks.map((t) => `- ${t}`), `Outcomes: ${st.outcomes.join(", ")}`]
        }))
      ]
    );
  };

  const scrollToSection = (elId) => {
    const node = document.getElementById(elId);
    if (node) node.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Departments", to: "/departments" }, { label: dept.name }]} />

      {/* SECTION 1: DEPARTMENT OVERVIEW */}
      <section className="corp-bento-ice p-6 sm:p-8">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-bold ${theme.badge}`}>
              {deptRoles.length} Roles &bull; {deptLabs.length} Labs
            </span>
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${srcMeta.badgeClass}`}>
              {srcMeta.text}
            </span>
            <span className="text-[12px] text-[#626879] dark:text-[#D4D7E5]">Updated {dept.lastUpdated}</span>
          </div>
          <h1 className="type-page mt-2 text-[#10122F] dark:text-white">
            {dept.name}
          </h1>
        </div>

        <p className="mt-4 max-w-4xl text-[15px] leading-relaxed text-[#10122F] dark:text-white sm:text-[16px]">
          {dept.overview}
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-4 dark:border-white/15 dark:bg-[#080B35]">
            <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#7957F5] dark:text-[#15D4D9]">
              Industry Importance
            </h2>
            <p className="mt-1.5 text-[14px] text-[#10122F] dark:text-white">{dept.importance}</p>
          </div>
          <div className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-4 dark:border-white/15 dark:bg-[#080B35]">
            <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#7957F5] dark:text-[#15D4D9]">
              Career Demand Overview
            </h2>
            <p className="mt-1.5 text-[14px] text-[#10122F] dark:text-white">{dept.demandOverview}</p>
          </div>
          <div className="rounded-xl border border-[#080B35]/12 bg-[#F7F8FC] p-4 dark:border-white/15 dark:bg-[#080B35]">
            <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#7957F5]">
              Key Highlights
            </h2>
            <ul className="mt-1.5 space-y-1 text-[14px] text-[#10122F] dark:text-white">
              {dept.highlights.map((h) => (
                <li key={h}>&bull; {h}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {dept.careerOpportunities.map((opp) => (
            <span
              key={opp}
              className="rounded-lg border border-[#080B35]/12 bg-white px-3 py-1 text-[12px] font-semibold text-[#10122F] dark:border-white/15 dark:bg-[#171D58] dark:text-white"
            >
              {opp}
            </span>
          ))}
        </div>
      </section>

      {/* SECTION 2: A DAY IN THE LIFE */}
      <section>
        <h2 className="type-section text-[#10122F] dark:text-white">2. A Day in the Life</h2>
        <p className="mt-1 text-[14px] text-[#626879] dark:text-[#D4D7E5]">
          Typical daily workflow of a professional working in {dept.name}.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { slot: "Morning", text: dept.dayInLife.morning },
            { slot: "Midday", text: dept.dayInLife.midday },
            { slot: "Afternoon", text: dept.dayInLife.afternoon },
            { slot: "End of Day", text: dept.dayInLife.endOfDay }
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
            { title: "Main Responsibilities", items: dept.responsibilities.main },
            { title: "Daily Tasks", items: dept.responsibilities.daily },
            { title: "Professional Expectations", items: dept.responsibilities.expectations },
            { title: "Industry-Specific Activities", items: dept.responsibilities.industrySpecific }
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

      {/* SECTION 4: SKILLS & LEARNING PATHS */}
      <section className="space-y-5">
        <h2 className="type-section text-[#10122F] dark:text-white">4. Skills &amp; Structured Learning Path</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="corp-card p-6">
            <h3 className="type-card text-[#10122F] dark:text-white">Technical Skills</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {dept.technicalSkills.map((sk) => (
                <span key={sk} className={`rounded-lg px-3 py-1 text-[12px] font-semibold ${theme.badge}`}>
                  {sk}
                </span>
              ))}
            </div>
          </div>
          <div className="corp-card p-6">
            <h3 className="type-card text-[#10122F] dark:text-white">Soft Skills</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {dept.softSkills.map((sk) => (
                <span
                  key={sk}
                  className="rounded-lg bg-[#F7F8FC] px-3 py-1 text-[12px] font-semibold text-[#10122F] dark:bg-[#171D58] dark:text-white"
                >
                  {sk}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {dept.learningPath.map((lp, idx) => (
            <div key={lp.stage} className="corp-card p-5">
              <span className="font-mono text-[12px] font-bold text-[#7957F5] dark:text-[#15D4D9]">STEP 0{idx + 1}</span>
              <h3 className="mt-1 text-[17px] font-bold text-[#10122F] dark:text-white">{lp.stage}</h3>
              <p className="mt-2 text-[13px] font-semibold text-[#10122F] dark:text-white">
                Skills: {lp.skills.join(", ")}
              </p>
              <p className="mt-1.5 text-[13px] text-[#626879] dark:text-[#D4D7E5]">{lp.exercises}</p>
              <p className="mt-2 text-[12px] font-medium text-[#626879] dark:text-[#D4D7E5]">
                Resources: {lp.resources.join(" • ")}
              </p>
              <p className={`mt-2.5 text-[12px] font-bold ${theme.text}`}>Outcome: {lp.outcome}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 5: CERTIFICATIONS TABLE */}
      <section id="dept-certs">
        <h2 className="type-section mb-4 text-[#10122F] dark:text-white">5. Certifications &amp; Credentials</h2>
        <CertificationTable certifications={deptCerts} title={`${dept.shortName} Certifications`} />
      </section>

      {/* SECTION 6: INDICATIVE SALARY BANDS */}
      <section>
        <h2 className="type-section mb-4 text-[#10122F] dark:text-white">6. Indicative Salary Bands</h2>
        <SalaryCard salaryBands={dept.salaryBands} accentHex={theme.hex} />
      </section>

      {/* SECTION 7: FOUR-STAGE CAREER ROADMAP */}
      <section>
        <h2 className="type-section mb-4 text-[#10122F] dark:text-white">7. Four-Stage Career Roadmap</h2>
        <CareerRoadmap roadmap={dept.roadmap} />
      </section>

      {/* SECTION 8: INTERVIEW PREPARATION */}
      <section>
        <h2 className="type-section mb-4 text-[#10122F] dark:text-white">
          8. Interview Preparation (10 Questions &amp; Answers)
        </h2>
        <InterviewAccordion questions={dept.interviewQuestions} />
      </section>

      {/* RELATED ROLES & PRACTICE LABS */}
      <section id="dept-roles" className="space-y-5">
        <h2 className="type-section text-[#10122F] dark:text-white">
          Job Roles in {dept.name} ({deptRoles.length})
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {deptRoles.map((r) => (
            <RoleCard key={r.id} role={r} />
          ))}
        </div>

        {deptLabs.length > 0 && (
          <div className="pt-4">
            <h3 className="type-card text-[#10122F] dark:text-white">
              Practice Labs ({deptLabs.length})
            </h3>
            <div className="mt-3 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {deptLabs.map((l) => (
                <Link
                  key={l.id}
                  to={`/labs/${l.id}`}
                  className="corp-card corp-card-hover flex items-start justify-between gap-3 p-5"
                >
                  <div>
                    <strong className="text-[14px] text-[#10122F] dark:text-white">{l.title}</strong>
                    <p className="mt-1.5 text-[13px] text-[#626879] dark:text-[#D4D7E5]">{l.summary}</p>
                  </div>
                  <ArrowRight className={`h-4 w-4 shrink-0 ${theme.text}`} />
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* SECTION 9: CAREER ACTIONS */}
      <section className="corp-card p-6 sm:p-7">
        <h2 className="type-card text-[#10122F] dark:text-white">9. Career Actions</h2>
        <p className="mt-1 text-[13px] text-[#626879] dark:text-[#D4D7E5]">
          Take your next step in {dept.name}.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => scrollToSection("dept-roles")}
            className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[12px] font-semibold transition ${theme.button}`}
          >
            Explore Related Roles
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => scrollToSection("dept-certs")}
            className="rounded-full border border-[#080B35]/12 bg-white px-4 py-2.5 text-[12px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#171D58] dark:text-white"
          >
            View Certifications
          </button>
          <Link
            to="/career-finder"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1A7DF0] px-5 py-2.5 text-[12px] font-semibold text-white hover:bg-[#7957F5]"
          >
            Start Career Finder
          </Link>
          <button
            type="button"
            onClick={handleDownloadRoadmap}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#080B35]/12 bg-white px-4 py-2.5 text-[12px] font-semibold text-[#10122F] hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#171D58] dark:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            Download Career Roadmap
          </button>
          <Link
            to="/departments"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#080B35]/12 bg-white px-4 py-2.5 text-[12px] font-semibold text-[#626879] hover:bg-[#F3F4F8] hover:text-[#10122F] dark:border-white/15 dark:bg-[#171D58] dark:text-[#D4D7E5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Departments
          </Link>
        </div>
      </section>
    </div>
  );
}
