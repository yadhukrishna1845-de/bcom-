import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, GraduationCap } from "lucide-react";
import departments from "../data/departments.json";
import rolesData from "../data/roles.json";
import labsData from "../data/labs.json";
import companiesData from "../data/companies.json";
import quizData from "../data/quiz.json";
import { getDeptTheme } from "../utils/theme";

const FEATURED_ROLE_IDS = [
  "accountant",
  "financial-analyst",
  "banking-executive",
  "tax-consultant",
  "internal-auditor",
  "business-analyst"
];

export default function Home() {
  const coreDepartments = departments.filter((d) => d.coreTrack);
  const featuredRoles = FEATURED_ROLE_IDS.map((id) => rolesData.find((r) => r.id === id)).filter(Boolean);
  const previewCompanies = companiesData.slice(0, 3);

  return (
    <div>
      {/* HERO SECTION — EXACT BRIGHTMINDS ACADEMY DIAGONAL GEOMETRIC + 4 STUDENT ARCHES COMPOSITION */}
      <section className="relative -mt-[84px] overflow-hidden pt-[84px]">
        {/* Diagonal Mint / Lime / Cyan Sweeping Background on Right Half */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[64%] lg:block"
          style={{
            clipPath: "polygon(36% 0, 100% 0, 100% 100%, 0% 100%)",
            background: "linear-gradient(155deg, #C9F77B 0%, #7BF2C0 45%, #15D4D9 100%)"
          }}
        />
        {/* Crisp White Slanted Gap + Cyan Bottom-Right Diagonal Accent Triangle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 hidden h-[52%] w-[16%] lg:block"
          style={{
            clipPath: "polygon(100% 0, 100% 100%, 14% 100%)",
            backgroundColor: "#FFFFFF"
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 hidden h-[44%] w-[13.5%] lg:block"
          style={{
            clipPath: "polygon(100% 0, 100% 100%, 12% 100%)",
            backgroundColor: "#15D4D9"
          }}
        />

        {/* Mobile/Tablet Geometric Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] sm:h-[48%] lg:hidden"
          style={{
            clipPath: "polygon(0 16%, 100% 0%, 100% 100%, 0% 100%)",
            background: "linear-gradient(155deg, #C9F77B 0%, #7BF2C0 50%, #15D4D9 100%)"
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 sm:pb-16 sm:pt-10 lg:px-10 lg:pb-24 lg:pt-14">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* LEFT COLUMN: Giant Dark Navy Headline, Marker Scribble, Description, Two Pill CTAs */}
            <div className="min-w-0 lg:col-span-5">
              <h1 className="type-hero text-[#080B35] dark:text-white">
                Explore.
                <br />
                Learn.
                <br />
                Achieve.
              </h1>

              {/* Handwritten-style black marker scribble underline matching reference */}
              <svg
                viewBox="0 0 320 26"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="mt-2.5 h-5 w-48 text-[#10122F] dark:text-[#F4EC00] sm:mt-3 sm:h-6 sm:w-64 md:w-72"
              >
                <path
                  d="M4 18C28 12 46 21 68 15C90 9 74 22 108 16C146 10 218 11 312 10"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <p className="mt-4 max-w-[390px] text-[15px] leading-[1.65] text-[#626879] dark:text-[#D4D7E5] sm:mt-6 sm:text-[15.5px]">
                We combine state-of-the-art resources with a vibrant learning environment that encourages curiosity, creativity, and critical thinking.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:mt-8 sm:flex sm:flex-wrap sm:items-center sm:gap-3.5">
                <Link
                  to="/labs"
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#1A7DF0] px-6 py-3 text-[13.5px] font-bold text-white shadow-[0_10px_24px_rgba(26,125,240,0.3)] transition hover:-translate-y-0.5 hover:bg-[#15D4D9] hover:text-[#080B35] sm:w-auto"
                >
                  <span>Start Learning</span>
                  <GraduationCap className="h-4 w-4" />
                </Link>
                <Link
                  to="/departments"
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#10122F] bg-white px-6 py-3 text-[13.5px] font-bold text-[#10122F] transition hover:-translate-y-0.5 hover:bg-[#E8E8ED] dark:border-white/30 dark:bg-[#111648] dark:text-white sm:w-auto"
                >
                  <span>Find out more</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* RIGHT COLUMN: Three Staggered Oval-Arch Visuals from User Images */}
            <div className="min-w-0 lg:col-span-7">
              <div className="relative mx-auto flex max-w-[600px] items-center justify-center py-2 sm:py-4">
                <div className="grid w-full grid-cols-3 items-center gap-2.5 sm:gap-4 lg:gap-5">
                  {/* Left Staggered Oval: Career Growth Steps on Purple Backdrop */}
                  <div className="ed-float-delayed mt-8 sm:mt-14 lg:mt-20">
                    <div className="ed-arch-pill aspect-[3/5] bg-[#9288F8]">
                      <img
                        src="/images/students/hero-oval-1.jpg"
                        alt="Figures climbing wooden career progression steps on purple backdrop"
                        className="h-full w-full scale-[1.06] object-cover object-center"
                      />
                    </div>
                  </div>

                  {/* Center Elevated Oval: Business Analyst with Magnifier & Chart on Gold Backdrop */}
                  <div className="ed-float-slow -mt-3 sm:-mt-6 lg:-mt-10">
                    <div className="ed-arch-pill aspect-[3/5] bg-[#FCCE36]">
                      <img
                        src="/images/students/hero-oval-2.jpg"
                        alt="Commerce analyst holding magnifying glass and laptop beneath upward growth chart"
                        className="h-full w-full scale-[1.06] object-cover object-center"
                      />
                    </div>
                  </div>

                  {/* Right Staggered Oval: Collaborative Strategy Puzzle Team on Lime Backdrop */}
                  <div className="ed-float-delayed mt-8 sm:mt-14 lg:mt-20">
                    <div className="ed-arch-pill aspect-[3/5] bg-[#A1DC63]">
                      <img
                        src="/images/students/hero-oval-3.jpg"
                        alt="Business professionals collaborating on puzzle pieces on lime-green backdrop"
                        className="h-full w-full scale-[1.06] object-cover object-center"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* COLOURFUL PLATFORM IMPACT STRIP — ASYMMETRIC COLOUR BLOCKS */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-10">
        <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          <Link
            to="/labs"
            className="group rounded-[26px] bg-[#7957F5] p-6 text-white shadow-[0_14px_34px_rgba(121,87,245,0.25)] transition hover:-translate-y-1"
          >
            <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
              Interactive Simulations
            </span>
            <p className="mt-4 font-display text-4xl font-extrabold tabular-nums">{labsData.length}</p>
            <p className="mt-1 text-[14px] font-bold">Practical Commerce Labs</p>
            <p className="mt-1 text-[12px] text-white/80">Ledgers, GST, Credit &amp; DCF Sandbox</p>
          </Link>

          <Link
            to="/companies"
            className="group rounded-[26px] bg-[#15D4D9] p-6 text-[#080B35] shadow-[0_14px_34px_rgba(21,212,217,0.24)] transition hover:-translate-y-1"
          >
            <span className="inline-block rounded-full bg-[#080B35]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
              Financial Intelligence
            </span>
            <p className="mt-4 font-display text-4xl font-extrabold tabular-nums">{companiesData.length}</p>
            <p className="mt-1 text-[14px] font-bold">Indian Sample Companies</p>
            <p className="mt-1 text-[12px] text-[#080B35]/80">Banking &amp; Ind AS 3-Year Datasets</p>
          </Link>

          <Link
            to="/departments"
            className="group rounded-[26px] bg-[#C9F77B] p-6 text-[#080B35] shadow-[0_14px_34px_rgba(201,247,123,0.3)] transition hover:-translate-y-1"
          >
            <span className="inline-block rounded-full bg-[#080B35]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
              Career Tracks
            </span>
            <p className="mt-4 font-display text-4xl font-extrabold tabular-nums">{rolesData.length}</p>
            <p className="mt-1 text-[14px] font-bold">Structured Career Roles</p>
            <p className="mt-1 text-[12px] text-[#080B35]/80">Roadmaps, Salaries &amp; Interview Q&amp;As</p>
          </Link>

          <Link
            to="/career-finder"
            className="group rounded-[26px] bg-[#F4EC00] p-6 text-[#080B35] shadow-[0_14px_34px_rgba(244,236,0,0.25)] transition hover:-translate-y-1"
          >
            <span className="inline-block rounded-full bg-[#080B35]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
              Weighted Matcher
            </span>
            <p className="mt-4 font-display text-4xl font-extrabold tabular-nums">{quizData.length}</p>
            <p className="mt-1 text-[14px] font-bold">Assessment Questions</p>
            <p className="mt-1 text-[12px] text-[#080B35]/80">Personalised Track Discovery Engine</p>
          </Link>
        </div>
      </section>

      {/* ASYMMETRIC COLOUR-BLOCK LEARNING ECOSYSTEM */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <span className="inline-block rounded-full bg-[#7BF2C0] px-4 py-1 text-[12px] font-extrabold text-[#080B35]">
              Interactive Modules
            </span>
            <h2 className="type-section mt-3 text-[#080B35] dark:text-white">
              Vibrant Pathways from Campus to Career
            </h2>
          </div>
          <Link
            to="/about"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#10122F] bg-white px-5 py-2.5 text-[13px] font-bold text-[#10122F] transition hover:bg-[#080B35] hover:text-white dark:border-white/25 dark:bg-[#111648] dark:text-white"
          >
            How BrightMinds + COMMERCIA Works <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-7 grid gap-5 sm:mt-8 lg:grid-cols-12">
          {/* Split Asymmetric Feature 1 — Labs */}
          <div className="corp-bento-ice flex min-w-0 flex-col justify-between p-5 sm:p-7 lg:col-span-7 lg:p-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-[#1A7DF0] px-3.5 py-1 text-[11px] font-bold uppercase text-white">
                  Hands-On Practice Arena
                </span>
                <span className="text-[12px] font-bold text-[#080B35] dark:text-[#15D4D9]">
                  Easy &bull; Medium &bull; Hard
                </span>
              </div>
              <h3 className="mt-4 font-display text-[26px] font-extrabold leading-tight text-[#080B35] dark:text-white">
                Master Real Tools with Deterministic Simulations
              </h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
                Every lab runs pure verified financial &amp; statutory formulas—balanced double-entry ledgers, GST ITC offset rules, EMI amortization schedules, and 5-year 3-statement financial models.
              </p>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                { title: "GST & Old-vs-New Tax Workbench", tag: "Taxation", color: "bg-[#7BF2C0] text-[#080B35]", to: "/labs/accounting-tax-workbench" },
                { title: "Loan EMI & Credit Risk Simulator", tag: "Banking", color: "bg-[#15D4D9] text-[#080B35]", to: "/labs/banking-loan-credit-risk" },
                { title: "Timed Govt Mock Exam Room", tag: "SSC / RRB", color: "bg-[#7957F5] text-white", to: "/labs/mock-exam" },
                { title: "Three-Statement 5-Year Model", tag: "Modeling", color: "bg-[#F04450] text-white", to: "/labs/tech-three-statement-model" }
              ].map((lab) => (
                <Link
                  key={lab.to}
                  to={lab.to}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#080B35]/10 transition hover:-translate-y-0.5 hover:ring-[#15D4D9] dark:bg-[#111648] dark:ring-white/15"
                >
                  <div className="min-w-0">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${lab.color}`}>
                      {lab.tag}
                    </span>
                    <p className="mt-1.5 truncate text-[13px] font-bold text-[#10122F] dark:text-white">
                      {lab.title}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#080B35] dark:text-[#15D4D9]" />
                </Link>
              ))}
            </div>
          </div>

          {/* Right Split Feature — Bright Indigo/Purple Progress & Discovery */}
          <div className="flex min-w-0 flex-col justify-between rounded-[28px] bg-[#080B35] p-5 text-white shadow-[0_22px_50px_rgba(8,11,53,0.18)] sm:p-7 lg:col-span-5 lg:p-8">
            <div>
              <span className="inline-block rounded-full bg-[#F4EC00] px-3.5 py-1 text-[11px] font-extrabold uppercase text-[#080B35]">
                Career Discovery + AI Tutor
              </span>
              <h3 className="mt-4 font-display text-[26px] font-extrabold leading-tight text-white">
                Find Your Best-Fit Role &amp; Track Mastery
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-[#D4D7E5]">
                Complete our 15-question assessment, analyse {companiesData.length} Indian companies, and unlock 19 badges inside your personal Student Dashboard.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#7957F5] p-4">
                  <span className="text-[11px] font-bold text-white/80">SANTA AI Tutor</span>
                  <p className="mt-1 text-[13.5px] font-extrabold">Hint-First Guidance</p>
                </div>
                <div className="rounded-2xl bg-[#D92BEA] p-4">
                  <span className="text-[11px] font-bold text-white/85">Achievements</span>
                  <p className="mt-1 text-[13.5px] font-extrabold">19 Milestone Badges</p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/career-finder"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#15D4D9] px-5 py-3 text-[13px] font-extrabold text-[#080B35] transition hover:bg-[#7BF2C0]"
              >
                Start Career Quiz <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/dashboard"
                className="inline-flex items-center justify-center rounded-full border border-white/30 px-5 py-3 text-[13px] font-bold text-white transition hover:bg-white/10"
              >
                Dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* LEARNING PATHS DIRECTORY PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-block rounded-full bg-[#C9F77B] px-4 py-1 text-[12px] font-extrabold text-[#080B35]">
              Learning Paths
            </span>
            <h2 className="type-section mt-3 text-[#080B35] dark:text-white">
              Choose a Commerce Specialisation
            </h2>
          </div>
          <Link
            to="/departments"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#080B35] px-5 py-2.5 text-[13px] font-bold text-white transition hover:bg-[#7957F5]"
          >
            All {departments.length} Departments <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {coreDepartments.map((dept, i) => {
            const theme = getDeptTheme(dept.accent);
            const blockTint =
              i === 0
                ? "corp-bento-teal"
                : i === 1
                ? "corp-bento-ice"
                : "ed-block-lime";
            return (
              <Link
                key={dept.id}
                to={`/departments/${dept.id}`}
                className={`${blockTint} corp-card-hover group flex flex-col justify-between p-6 sm:p-7`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold ${theme.badge}`}>
                      <span className={`h-2 w-2 rounded-full ${theme.dot}`} />
                      {dept.shortName}
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[#626879] shadow-sm dark:bg-[#111648] dark:text-[#D4D7E5]">
                      {dept.roleCount} Roles &bull; {dept.labCount} Labs
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-[21px] font-extrabold text-[#080B35] transition group-hover:text-[#7957F5] dark:text-white dark:group-hover:text-[#15D4D9]">
                    {dept.name}
                  </h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
                    {dept.shortDescription}
                  </p>
                </div>
                <div className="mt-6">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#080B35] px-4 py-2 text-[12px] font-bold text-white transition group-hover:bg-[#1A7DF0]">
                    Open Path <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}

          <Link
            to="/departments"
            className="corp-bento-sapphire corp-card-hover group flex flex-col justify-between p-6 sm:p-7"
          >
            <div>
              <span className="inline-flex rounded-full bg-[#F4EC00] px-3 py-1 text-[11px] font-extrabold text-[#080B35]">
                Full Directory
              </span>
              <h3 className="mt-4 font-display text-[22px] font-extrabold text-white">
                Explore All {departments.length} Tracks
              </h3>
              <p className="mt-2 text-[14px] leading-relaxed text-white/85">
                Taxation, Audit, Insurance, HR, Digital Marketing, FinTech, and Supply Chain tracks with complete skill roadmaps.
              </p>
            </div>
            <div className="mt-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2 text-[12px] font-extrabold text-[#080B35] transition group-hover:bg-[#C9F77B]">
                Browse Directory <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* COMPANIES & TARGET ROLES DISCOVERY */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="ed-block-yellow min-w-0 p-5 sm:p-7 lg:col-span-4">
            <span className="rounded-full bg-[#080B35] px-3 py-1 text-[11px] font-extrabold text-white">
              Company Statements
            </span>
            <h3 className="mt-3 font-display text-[22px] font-extrabold text-[#080B35] dark:text-white">
              {companiesData.length} Indian Companies
            </h3>
            <p className="mt-1.5 text-[13.5px] text-[#626879] dark:text-[#D4D7E5]">
              Inspect Banking &amp; Corporate Ind AS disclosures, ratios, and 3-year trends.
            </p>
            <div className="mt-4 space-y-2">
              {previewCompanies.map((c) => (
                <Link
                  key={c.id}
                  to={`/companies/${c.id}`}
                  className="flex items-center justify-between rounded-2xl bg-white px-3.5 py-2.5 text-[13px] shadow-sm transition hover:ring-2 hover:ring-[#7957F5] dark:bg-[#111648]"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#080B35] text-[10px] font-extrabold text-white">
                      {c.logoInitials}
                    </span>
                    <span className="font-bold text-[#10122F] dark:text-white">{c.shortName}</span>
                  </div>
                  <span className="font-bold text-[#7957F5] dark:text-[#15D4D9]">View &rarr;</span>
                </Link>
              ))}
            </div>
            <Link
              to="/companies"
              className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-[#080B35] px-5 py-2.5 text-[12.5px] font-bold text-white transition hover:bg-[#7957F5]"
            >
              Browse All {companiesData.length} Companies
            </Link>
          </div>

          <div className="corp-card min-w-0 p-5 sm:p-7 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="rounded-full bg-[#D92BEA]/15 px-3 py-1 text-[11px] font-extrabold text-[#A115B0] dark:text-[#D92BEA]">
                  Featured Career Targets
                </span>
                <h3 className="mt-2 font-display text-[22px] font-extrabold text-[#080B35] dark:text-white">
                  Explore High-Demand B.Com Roles
                </h3>
              </div>
              <Link
                to="/career-finder"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1A7DF0] px-5 py-2 text-[12px] font-bold text-white transition hover:bg-[#15D4D9] hover:text-[#080B35]"
              >
                Take Career Quiz <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {featuredRoles.map((role) => (
                <Link
                  key={role.id}
                  to={`/roles/${role.id}`}
                  className="group rounded-2xl border border-[#080B35]/10 bg-[#F7F8FC] p-4 transition hover:-translate-y-0.5 hover:border-[#15D4D9] hover:bg-white hover:shadow-md dark:border-white/10 dark:bg-[#171D58]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-[15px] font-extrabold text-[#080B35] group-hover:text-[#1A7DF0] dark:text-white">
                      {role.title}
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#626879] dark:bg-[#080B35] dark:text-[#D4D7E5]">
                      {role.careerLevel}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[12.5px] text-[#626879] dark:text-[#D4D7E5]">
                    {role.shortDescription}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
