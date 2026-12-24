import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-[#080B35]/10 bg-[#080B35] text-[#D4D7E5]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-10 lg:py-14">
        <div className="grid gap-8 sm:grid-cols-2 sm:gap-10 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#7957F5] font-display text-sm font-extrabold text-white">
                CM
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-display text-[15px] font-extrabold tracking-wide text-white">COMMERCIA Academy</p>
                  <span className="rounded-full bg-[#C9F77B] px-2.5 py-0.5 text-[10px] font-extrabold text-[#080B35]">
                    4.0
                  </span>
                </div>
                <p className="text-[12px] text-[#B6BBD0]">Modern Commerce &amp; Interactive Learning Ecosystem</p>
              </div>
            </div>
            <p className="mt-4 max-w-md text-[13px] leading-relaxed text-[#B6BBD0]">
              We unite foundational B.Com learning with 19 interactive practical simulations, 26-company financial research, weighted career matching, and SANTA AI guidance.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-[#7BF2C0]/20 px-3 py-1 text-[11px] font-bold text-[#7BF2C0]">
                19 Practice Labs
              </span>
              <span className="rounded-full bg-[#15D4D9]/20 px-3 py-1 text-[11px] font-bold text-[#15D4D9]">
                26 Company Statements
              </span>
              <span className="rounded-full bg-[#F4EC00]/20 px-3 py-1 text-[11px] font-bold text-[#F4EC00]">
                Local Privacy
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#7BF2C0]">Learning Paths</h3>
            <ul className="mt-3.5 space-y-1.5 text-[13px]">
              <li><Link to="/syllabus" className="inline-flex min-h-[36px] items-center transition hover:text-[#15D4D9]">B.Com Honours Syllabus</Link></li>
              <li><Link to="/syllabus/labs" className="inline-flex min-h-[36px] items-center transition hover:text-[#15D4D9]">3-Tier Practical Labs</Link></li>
              <li><Link to="/departments" className="inline-flex min-h-[36px] items-center transition hover:text-[#15D4D9]">10 Commerce Departments</Link></li>
              <li><Link to="/career-finder" className="inline-flex min-h-[36px] items-center transition hover:text-[#15D4D9]">15-Q Career Finder</Link></li>
              <li><Link to="/roles/financial-analyst" className="inline-flex min-h-[36px] items-center transition hover:text-[#15D4D9]">Financial Analyst Track</Link></li>
              <li><Link to="/dashboard" className="inline-flex min-h-[36px] items-center transition hover:text-[#15D4D9]">Student Dashboard</Link></li>
              <li><Link to="/about" className="inline-flex min-h-[36px] items-center transition hover:text-[#15D4D9]">About Academy</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#15D4D9]">Practice Labs</h3>
            <ul className="mt-3.5 space-y-1.5 text-[13px]">
              <li><Link to="/labs" className="inline-flex min-h-[36px] items-center transition hover:text-[#C9F77B]">All 19 Interactive Labs</Link></li>
              <li><Link to="/labs/accounting-journal-ledger" className="inline-flex min-h-[36px] items-center transition hover:text-[#C9F77B]">Accounting &amp; Tax Labs</Link></li>
              <li><Link to="/labs/banking-loan-credit-risk" className="inline-flex min-h-[36px] items-center transition hover:text-[#C9F77B]">Banking &amp; Credit Labs</Link></li>
              <li><Link to="/labs/mock-exam" className="inline-flex min-h-[36px] items-center transition hover:text-[#C9F77B]">Government Mock Exam</Link></li>
              <li><Link to="/labs/tech-three-statement-model" className="inline-flex min-h-[36px] items-center transition hover:text-[#C9F77B]">3-Statement DCF Model</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#F4EC00]">Company Library</h3>
            <ul className="mt-3.5 space-y-1.5 text-[13px]">
              <li><Link to="/companies" className="inline-flex min-h-[36px] items-center transition hover:text-[#7BF2C0]">26-Company Directory</Link></li>
              <li><Link to="/companies/compare" className="inline-flex min-h-[36px] items-center transition hover:text-[#7BF2C0]">Peer Comparison Desk</Link></li>
              <li>
                <Link to="/companies/sbi" className="inline-flex min-h-[36px] items-center gap-1 transition hover:text-[#7BF2C0]">
                  SBI (Banking Layout) <ArrowUpRight className="h-3 w-3" />
                </Link>
              </li>
              <li>
                <Link to="/companies/tcs" className="inline-flex min-h-[36px] items-center gap-1 transition hover:text-[#7BF2C0]">
                  TCS (Corporate Layout) <ArrowUpRight className="h-3 w-3" />
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col justify-between gap-3 border-t border-white/10 pt-6 text-[12px] text-[#B6BBD0] sm:flex-row sm:items-center">
          <p>
            Educational simulations use illustrative datasets alongside statutory frameworks. Always verify official tax, banking, and exam rules.
          </p>
          <p className="shrink-0 font-bold text-white">
            &copy; {new Date().getFullYear()} COMMERCIA Academy &bull; Explore. Learn. Achieve.
          </p>
        </div>
      </div>
    </footer>
  );
}
