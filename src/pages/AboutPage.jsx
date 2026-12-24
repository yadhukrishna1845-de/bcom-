import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, GraduationCap } from "lucide-react";
import departments from "../data/departments.json";
import roles from "../data/roles.json";
import labs from "../data/labs.json";
import companies from "../data/companies.json";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:space-y-12 sm:px-6 sm:py-10 lg:px-10">
      {/* Split Hero Story */}
      <section className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="min-w-0 lg:col-span-6">
          <span className="inline-block rounded-full bg-[#C9F77B] px-4 py-1 text-[12px] font-extrabold text-[#080B35]">
            About Our Learning Platform
          </span>
          <h1 className="type-page mt-4 text-[#080B35] dark:text-white">
            Building Confident, Career-Ready Commerce Graduates.
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-[#626879] dark:text-[#D4D7E5] sm:text-[16px]">
            COMMERCIA Academy bridges classroom B.Com theory with industry-grade interactive simulations, company financial analysis, and guided career discovery in an uplifting, colourful workspace designed for active students.
          </p>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:flex sm:flex-wrap">
            <Link
              to="/labs"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#1A7DF0] px-6 py-3 text-[13.5px] font-bold text-white transition hover:bg-[#15D4D9] hover:text-[#080B35] sm:w-auto"
            >
              Start Learning <GraduationCap className="h-4 w-4" />
            </Link>
            <Link
              to="/career-finder"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#10122F] bg-white px-6 py-3 text-[13.5px] font-bold text-[#10122F] transition hover:bg-[#E8E8ED] dark:border-white/25 dark:bg-[#111648] dark:text-white sm:w-auto"
            >
              Explore Career Paths <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Vibrant Diagonal Oval Visual Showcase */}
        <div className="relative min-w-0 rounded-[28px] bg-gradient-to-br from-[#C9F77B] via-[#7BF2C0] to-[#15D4D9] p-4 sm:rounded-[32px] sm:p-7 lg:col-span-6 lg:p-8">
          <div className="grid grid-cols-2 items-center gap-3 sm:gap-5">
            <div className="ed-arch-pill aspect-[5/8] bg-[#9B6CFF]">
              <img
                src="/images/students/about-oval-1.jpg"
                alt="Graduate drawing upward steps with pencil on purple backdrop"
                className="h-full w-full scale-[1.05] object-cover object-center"
              />
            </div>
            <div className="ed-arch-pill mt-4 aspect-[5/8] bg-[#FFC226] sm:mt-6">
              <img
                src="/images/students/about-oval-2.jpg"
                alt="Graduate climbing stairs to reach star on gold backdrop"
                className="h-full w-full scale-[1.05] object-cover object-center"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Vision Split Color Blocks */}
      <section className="grid gap-5 sm:gap-6 md:grid-cols-2">
        <div className="rounded-[26px] bg-[#080B35] p-6 text-white sm:rounded-[28px] sm:p-8">
          <span className="rounded-full bg-[#15D4D9] px-3 py-1 text-[11px] font-extrabold text-[#080B35]">
            Our Mission
          </span>
          <h2 className="mt-4 font-display text-[24px] font-extrabold">
            Learn By Doing, Not Just Memorising
          </h2>
          <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#D4D7E5]">
            Every simulation uses deterministic calculation engines—from balanced Trial Balances and Sec 115BAC tax comparisons to bank CAMEL scoring and 5-year three-statement modeling.
          </p>
        </div>

        <div className="rounded-[28px] bg-[#7957F5] p-8 text-white">
          <span className="rounded-full bg-[#F4EC00] px-3 py-1 text-[11px] font-extrabold text-[#080B35]">
            Our Vision
          </span>
          <h2 className="mt-4 font-display text-[24px] font-extrabold">
            Accessible Mastery &amp; Complete Transparency
          </h2>
          <p className="mt-2.5 text-[14.5px] leading-relaxed text-white/90">
            Student progress, saved roles, quiz matches, and 19 unlocked badges stay private in your browser with zero paywalls, alongside hint-first guidance from SANTA AI.
          </p>
        </div>
      </section>

      {/* Verified Platform Numbers */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[24px] bg-[#7BF2C0] p-6 text-[#080B35]">
          <p className="font-display text-4xl font-extrabold tabular-nums">{departments.length}</p>
          <p className="mt-1 text-[14px] font-bold">Commerce Departments</p>
        </div>
        <div className="rounded-[24px] bg-[#15D4D9] p-6 text-[#080B35]">
          <p className="font-display text-4xl font-extrabold tabular-nums">{roles.length}</p>
          <p className="mt-1 text-[14px] font-bold">Targeted Career Roles</p>
        </div>
        <div className="rounded-[24px] bg-[#C9F77B] p-6 text-[#080B35]">
          <p className="font-display text-4xl font-extrabold tabular-nums">{labs.length}</p>
          <p className="mt-1 text-[14px] font-bold">Practical Simulation Labs</p>
        </div>
        <div className="rounded-[24px] bg-[#F04450] p-6 text-white">
          <p className="font-display text-4xl font-extrabold tabular-nums">{companies.length}</p>
          <p className="mt-1 text-[14px] font-bold">Company Financial Decks</p>
        </div>
      </section>
    </div>
  );
}
