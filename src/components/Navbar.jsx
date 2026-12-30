import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ArrowUpRight, ChevronDown, Menu, Moon, Search, Sun, User, X } from "lucide-react";
import { useApp } from "../context/AppContext";
import roles from "../data/roles.json";
import labs from "../data/labs.json";
import companies from "../data/companies.json";
import departments from "../data/departments.json";
import syllabusData from "../data/syllabus.json";
import { matchesSyllabusQuery } from "../utils/syllabusHelpers";

const LEARNING_PATHS_GROUPS = [
  {
    title: "Academic & Syllabus",
    items: [
      { label: "B.Com Honours Syllabus", sub: "Calicut CUFYUGP 2024-25 & 2026-27", to: "/syllabus", pill: "bg-[#D92BEA]" },
      { label: "Subjects Catalogue", sub: "254 verified version-isolated courses", to: "/subjects", pill: "bg-[#7957F5]" },
      { label: "Theory Learning", sub: "5 explanation modes + Malayalam", to: "/theory", pill: "bg-[#15D4D9]" },
      { label: "Academic Profile", sub: "Admission batch, semester & language", to: "/profile", pill: "bg-[#15D4D9]" },
      { label: "My Academic Progress", sub: "Real-time theory, lab & test analytics", to: "/progress", pill: "bg-[#7957F5]" },
      { label: "Assignment Centre", sub: "Submissions, rubrics & feedback", to: "/assignments", pill: "bg-[#F4EC00]" }
    ]
  },
  {
    title: "Labs & Exams",
    items: [
      { label: "Subject Practical Labs", sub: "8 interactive B.Com calculation labs", to: "/practical-labs", pill: "bg-[#F4EC00]" },
      { label: "3-Tier Practical Labs", sub: "Key-locked Beginner → Advanced", to: "/syllabus/labs", pill: "bg-[#F4EC00]" },
      { label: "19 Career Practice Labs", sub: "Ledgers, GST, credit & 3-statement", to: "/labs", pill: "bg-[#15D4D9]" },
      { label: "Assessment Centre", sub: "Topic tests, module quizzes & mocks", to: "/assessments", pill: "bg-[#7BF2C0]" },
      { label: "Exam Prep & Model Papers", sub: "61 official PDF model question papers", to: "/exam-prep", pill: "bg-[#C9F77B]" }
    ]
  },
  {
    title: "Careers & Portals",
    items: [
      { label: "All 10 Departments", sub: "Accounting, Banking, Corp, Govt & Tech", to: "/departments", pill: "bg-[#7BF2C0]" },
      { label: "26-Company Library", sub: "Banking vs Corporate Ind AS analysis", to: "/companies", pill: "bg-[#C9F77B]" },
      { label: "15-Q Career Finder", sub: "Weighted commerce career matcher", to: "/career-finder", pill: "bg-[#F4EC00]" },
      { label: "Career Dashboard", sub: "Progress, streaks, scores & badges", to: "/dashboard", pill: "bg-[#7957F5]" },
      { label: "Faculty Dashboard", sub: "Assignments, grading & student cohort", to: "/faculty", pill: "bg-[#D92BEA]", roles: ["faculty", "admin"] },
      { label: "Admin Governance", sub: "Version mapping & extraction audit", to: "/admin", pill: "bg-[#10122F]", roles: ["admin"] }
    ]
  }
];

function isItemVisibleForRole(item, isLoggedIn, userRole) {
  if (!item.roles || item.roles.length === 0) return true;
  if (!isLoggedIn || !userRole) return false;
  return item.roles.includes(String(userRole).toLowerCase());
}

const LEARNING_PATHS_QUICK = LEARNING_PATHS_GROUPS.flatMap((g) => g.items);

export default function Navbar() {
  const { state, auth, syncStatus, toggleTheme } = useApp();
  const isLoggedIn = Boolean(auth?.isAuthenticated);
  const userRole = isLoggedIn ? String(auth?.user?.role || "student").toLowerCase() : null;
  const visiblePathGroups = useMemo(
    () =>
      LEARNING_PATHS_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => isItemVisibleForRole(item, isLoggedIn, userRole))
      })).filter((group) => group.items.length > 0),
    [isLoggedIn, userRole]
  );
  const shortUserName = auth?.user?.displayName?.split(" ")[0] || "Account";
  const { pathname } = useLocation();
  const isHome = pathname === "/";
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [pathsHoverOpen, setPathsHoverOpen] = useState(false);
  const [pathsPinnedOpen, setPathsPinnedOpen] = useState(false);
  const pathsOpen = pathsHoverOpen || pathsPinnedOpen;
  const setPathsOpen = (val) => {
    setPathsHoverOpen(val);
    setPathsPinnedOpen(val);
  };
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobilePathsOpen, setMobilePathsOpen] = useState(false);
  const searchInputRef = useRef(null);
  const pathsWrapperRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    setMobileOpen(false);
    setPathsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (searchOpen) setTimeout(() => searchInputRef.current?.focus(), 40);
  }, [searchOpen]);

  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    if (mobileOpen || searchOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
    return undefined;
  }, [mobileOpen, searchOpen]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === "Escape") {
        if (searchOpen) setSearchOpen(false);
        if (mobileOpen) setMobileOpen(false);
        if (pathsOpen) setPathsOpen(false);
      }
    };
    const onClickOutside = (e) => {
      if (pathsWrapperRef.current && !pathsWrapperRef.current.contains(e.target)) {
        setPathsOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [searchOpen, mobileOpen, pathsOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const deptHits = departments
      .filter((d) => d.name.toLowerCase().includes(q))
      .slice(0, 3)
      .map((d) => ({ id: d.id, label: d.name, type: "Department", path: `/departments/${d.id}` }));
    const roleHits = roles
      .filter((r) => r.title.toLowerCase().includes(q))
      .slice(0, 4)
      .map((r) => ({ id: r.id, label: r.title, type: "Role", path: `/roles/${r.id}` }));
    const labHits = labs
      .filter((l) => l.title.toLowerCase().includes(q))
      .slice(0, 4)
      .map((l) => ({ id: l.id, label: l.title, type: "Lab", path: `/labs/${l.id}` }));
    const companyHits = companies
      .filter((c) => c.name.toLowerCase().includes(q) || c.sector.toLowerCase().includes(q))
      .slice(0, 4)
      .map((c) => ({ id: c.id, label: c.name, type: "Company", path: `/companies/${c.id}` }));
    const syllabusHits = (syllabusData.courses || [])
      .filter((s) => matchesSyllabusQuery(s, q))
      .slice(0, 4)
      .map((s) => ({
        id: s.id,
        label: `${s.code}${s.altCode ? ` / ${s.altCode}` : ""} — ${s.title}`,
        type: "Syllabus",
        path: `/syllabus?q=${encodeURIComponent(s.code)}`
      }));
    return [...syllabusHits, ...deptHits, ...roleHits, ...labHits, ...companyHits].slice(0, 8);
  }, [query]);

  const handleSelect = (path) => {
    setSearchOpen(false);
    setPathsOpen(false);
    setMobileOpen(false);
    setQuery("");
    navigate(path);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && results.length > 0) {
      e.preventDefault();
      handleSelect(results[0].path);
    }
  };

  const linkClass = ({ isActive }) =>
    `inline-flex min-h-[38px] items-center whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition-all duration-150 ${
      isActive
        ? "bg-[#080B35]/10 text-[#080B35] dark:bg-white/15 dark:text-white"
        : "text-[#10122F] hover:text-[#7957F5] dark:text-white/90 dark:hover:text-[#15D4D9]"
    }`;

  const mobileLinkClass = ({ isActive }) =>
    `flex min-h-[46px] items-center justify-between rounded-2xl px-4 py-2.5 text-[15px] font-bold transition ${
      isActive
        ? "bg-[#1A7DF0]/12 text-[#1A7DF0] dark:bg-[#15D4D9]/15 dark:text-[#15D4D9]"
        : "text-[#10122F] hover:bg-[#F3F4F8] active:bg-[#E8E8ED] dark:text-white dark:hover:bg-[#171D58]"
    }`;

  return (
    <>
      <header
        className={`relative z-40 transition-colors ${
          isHome
            ? "bg-transparent"
            : "border-b border-[#080B35]/10 bg-white/95 backdrop-blur-md dark:border-white/10 dark:bg-[#080B35]/95"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5 lg:px-10">
          {/* Open Book & Sunrays Emblem + Brand Wordmark */}
          <Link
            to="/"
            className="group flex shrink-0 items-center gap-2 whitespace-nowrap sm:gap-2.5"
            onClick={() => {
              setMobileOpen(false);
              setPathsOpen(false);
            }}
          >
            <svg
              width="34"
              height="32"
              viewBox="0 0 40 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0 transition-transform duration-200 group-hover:scale-105 sm:h-[36px] sm:w-[38px]"
            >
              <path d="M20 4V8M12 7L14.5 10M28 7L25.5 10M8 13H12M28 13H32" stroke="#F4EC00" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="20" cy="14" r="4.5" fill="#F4EC00" />
              <path d="M5 17C5 15.8 6 15 7.2 15.3L19 18.5V31L6.5 27.6C5.6 27.3 5 26.5 5 25.6V17Z" fill="#080B35" className="dark:fill-white" />
              <path d="M35 17C35 15.8 34 15 32.8 15.3L21 18.5V31L33.5 27.6C34.4 27.3 35 26.5 35 25.6V17Z" fill="#080B35" className="dark:fill-[#15D4D9]" />
              <path d="M9 19L16 21M9 23L16 25" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" className="dark:stroke-[#080B35]" />
              <path d="M31 19L24 21M31 23L24 25" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" className="dark:stroke-[#080B35]" />
            </svg>
            <span className="leading-[1.06]">
              <span className="block font-display text-[14px] font-extrabold tracking-tight text-[#080B35] sm:text-[15px] dark:text-white">
                COMMERCIA
              </span>
              <span className="block font-display text-[12.5px] font-bold tracking-tight text-[#10122F] sm:text-[13.5px] dark:text-[#7BF2C0]">
                Academy
              </span>
            </span>
          </Link>

          {/* Desktop Navigation & Actions */}
          <div className="flex items-center gap-1.5 sm:gap-3 lg:gap-4">
            <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary Navigation">
              <NavLink to="/" end className={linkClass}>
                Home
              </NavLink>
              <NavLink to="/about" className={linkClass}>
                About us
              </NavLink>

              <div
                ref={pathsWrapperRef}
                className="relative flex items-center"
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") setPathsHoverOpen(true);
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === "mouse") setPathsHoverOpen(false);
                }}
              >
                <NavLink to="/departments" className={linkClass}>
                  Learning Paths
                </NavLink>
                <button
                  type="button"
                  onClick={() => setPathsPinnedOpen((v) => {
                    const next = !v;
                    if (!next) setPathsHoverOpen(false);
                    return next;
                  })}
                  aria-label="Toggle Learning Paths menu"
                  aria-expanded={pathsOpen}
                  className="-ml-1.5 inline-flex h-8 w-7 items-center justify-center rounded-full text-[#10122F] transition hover:text-[#7957F5] dark:text-white/90 dark:hover:text-[#15D4D9]"
                >
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${pathsOpen ? "rotate-180" : ""}`} />
                </button>

                {pathsOpen && (
                  <div className="absolute left-1/2 top-full z-50 w-[820px] max-w-[calc(100vw-2rem)] -translate-x-1/2 pt-2">
                    <div className="grid grid-cols-3 gap-3 rounded-3xl border border-[#080B35]/10 bg-white p-4 shadow-[0_24px_60px_rgba(8,11,53,0.16)] dark:border-white/15 dark:bg-[#111648]">
                      {visiblePathGroups.map((group) => (
                        <div key={group.title} className="min-w-0">
                          <div className="mb-2 px-2.5 text-[10px] font-black uppercase tracking-wider text-[#7957F5] dark:text-[#15D4D9]">
                            {group.title}
                          </div>
                          <div className="space-y-0.5">
                            {group.items.map((item) => (
                              <Link
                                key={item.to}
                                to={item.to}
                                onClick={() => setPathsOpen(false)}
                                className="group/item flex items-start gap-2.5 rounded-xl px-2.5 py-2 transition hover:bg-[#F3F4F8] dark:hover:bg-[#171D58]"
                              >
                                <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${item.pill}`} />
                                <span className="min-w-0">
                                  <span className="block truncate text-[12.5px] font-bold leading-tight text-[#10122F] group-hover/item:text-[#7957F5] dark:text-white dark:group-hover/item:text-[#15D4D9]">
                                    {item.label}
                                  </span>
                                  <span className="mt-0.5 block truncate text-[10.5px] leading-tight text-[#626879] dark:text-[#D4D7E5]">
                                    {item.sub}
                                  </span>
                                </span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <NavLink to="/labs" className={linkClass}>
                Practice Labs
              </NavLink>
              <NavLink to="/syllabus" className={linkClass}>
                Syllabus
              </NavLink>
              <NavLink to="/companies" className={linkClass}>
                Companies
              </NavLink>
            </nav>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search roles, labs, or companies"
              title="Search (Ctrl+K)"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/90 text-[#10122F] shadow-sm ring-1 ring-[#080B35]/10 transition hover:ring-[#15D4D9] active:scale-95 dark:bg-[#111648] dark:text-white dark:ring-white/15"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={state.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/90 text-[#10122F] shadow-sm ring-1 ring-[#080B35]/10 transition hover:ring-[#7957F5] active:scale-95 dark:bg-[#111648] dark:text-[#F4EC00] dark:ring-white/15"
            >
              {state.theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              to="/login"
              className="hidden min-h-[40px] items-center gap-2 whitespace-nowrap rounded-full bg-white px-4 py-2 text-[13px] font-bold text-[#10122F] shadow-[0_6px_18px_rgba(8,11,53,0.08)] ring-1 ring-[#080B35]/10 transition hover:-translate-y-0.5 hover:ring-[#15D4D9] sm:inline-flex sm:px-5 dark:bg-[#111648] dark:text-white dark:ring-white/20"
            >
              {isLoggedIn && (
                <span
                  title={syncStatus === "synced" ? "Synced with SQLite" : syncStatus}
                  className={`h-2 w-2 rounded-full ${
                    syncStatus === "synced" ? "bg-[#10B981]" : "bg-[#15D4D9]"
                  }`}
                />
              )}
              <span>{isLoggedIn ? shortUserName : "Log in"}</span>
              <User className="h-3.5 w-3.5 text-[#080B35] dark:text-[#15D4D9]" />
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#080B35] shadow-sm ring-1 ring-[#080B35]/12 transition active:scale-95 dark:bg-[#111648] dark:text-white dark:ring-white/15 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Slide-In Mobile & Tablet Navigation Drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${
          mobileOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden={!mobileOpen}
      >
        {/* Scrim */}
        <div
          onClick={() => setMobileOpen(false)}
          className={`fixed inset-0 bg-[#080B35]/50 backdrop-blur-sm transition-opacity duration-300 ${
            mobileOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Slide-in Panel */}
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation Drawer"
          className={`fixed inset-y-0 right-0 flex w-full max-w-[340px] flex-col bg-white shadow-2xl transition-transform duration-300 ease-out dark:bg-[#080B35] ${
            mobileOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#080B35]/10 px-5 py-4 dark:border-white/10">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5"
            >
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#080B35] font-display text-xs font-extrabold text-[#F4EC00] dark:bg-[#15D4D9] dark:text-[#080B35]">
                CM
              </span>
              <span className="font-display text-[15px] font-extrabold text-[#080B35] dark:text-white">
                COMMERCIA <span className="font-bold text-[#7957F5] dark:text-[#7BF2C0]">4.0</span>
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#080B35]/10 bg-[#F7F8FC] text-[#080B35] transition active:scale-95 dark:border-white/15 dark:bg-[#111648] dark:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4">
            <nav className="space-y-1" aria-label="Mobile Navigation">
              <NavLink to="/" end onClick={() => setMobileOpen(false)} className={mobileLinkClass}>
                <span>Home</span>
                <ArrowUpRight className="h-4 w-4 opacity-40" />
              </NavLink>
              <NavLink to="/about" onClick={() => setMobileOpen(false)} className={mobileLinkClass}>
                <span>About us</span>
                <ArrowUpRight className="h-4 w-4 opacity-40" />
              </NavLink>

              {/* Touch-Friendly Expandable Learning Paths Section */}
              <div className="rounded-2xl bg-[#F7F8FC]/70 dark:bg-[#111648]/70">
                <div className="flex items-center justify-between pr-2">
                  <NavLink
                    to="/departments"
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex min-h-[46px] flex-1 items-center rounded-2xl px-4 py-2.5 text-[15px] font-bold transition ${
                        isActive ? "text-[#1A7DF0] dark:text-[#15D4D9]" : "text-[#10122F] dark:text-white"
                      }`
                    }
                  >
                    Learning Paths
                  </NavLink>
                  <button
                    type="button"
                    onClick={() => setMobilePathsOpen((v) => !v)}
                    aria-label="Expand Learning Paths submenu"
                    aria-expanded={mobilePathsOpen}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#080B35] transition hover:bg-white dark:text-white dark:hover:bg-[#171D58]"
                  >
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-200 ${mobilePathsOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                </div>

                {mobilePathsOpen && (
                  <div className="space-y-3 px-2 pb-3">
                    {visiblePathGroups.map((group) => (
                      <div key={`drawer-grp-${group.title}`}>
                        <div className="mb-1 px-3 text-[10px] font-black uppercase tracking-wider text-[#7957F5] dark:text-[#15D4D9]">
                          {group.title}
                        </div>
                        <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                          {group.items.map((item) => (
                            <Link
                              key={`drawer-${item.to}`}
                              to={item.to}
                              onClick={() => setMobileOpen(false)}
                              className="flex min-h-[42px] items-center gap-2.5 rounded-xl px-3 py-1.5 text-left transition hover:bg-white dark:hover:bg-[#171D58]"
                            >
                              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.pill}`} />
                              <span className="min-w-0">
                                <span className="block truncate text-[12.5px] font-bold text-[#10122F] dark:text-white">
                                  {item.label}
                                </span>
                                <span className="block truncate text-[10.5px] text-[#626879] dark:text-[#D4D7E5]">
                                  {item.sub}
                                </span>
                              </span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <NavLink to="/labs" onClick={() => setMobileOpen(false)} className={mobileLinkClass}>
                <span>Practice Labs</span>
                <ArrowUpRight className="h-4 w-4 opacity-40" />
              </NavLink>
              <NavLink to="/syllabus" onClick={() => setMobileOpen(false)} className={mobileLinkClass}>
                <span>B.Com Syllabus</span>
                <ArrowUpRight className="h-4 w-4 opacity-40" />
              </NavLink>
              <NavLink to="/companies" onClick={() => setMobileOpen(false)} className={mobileLinkClass}>
                <span>Companies</span>
                <ArrowUpRight className="h-4 w-4 opacity-40" />
              </NavLink>
              <NavLink to="/career-finder" onClick={() => setMobileOpen(false)} className={mobileLinkClass}>
                <span>Career Finder</span>
                <ArrowUpRight className="h-4 w-4 opacity-40" />
              </NavLink>
              <NavLink to="/dashboard" onClick={() => setMobileOpen(false)} className={mobileLinkClass}>
                <span>Student Dashboard</span>
                <ArrowUpRight className="h-4 w-4 opacity-40" />
              </NavLink>
            </nav>
          </div>

          <div className="border-t border-[#080B35]/10 p-4 dark:border-white/10">
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#1A7DF0] px-5 py-3 text-[14px] font-bold text-white shadow-[0_10px_24px_rgba(26,125,240,0.28)] transition hover:bg-[#7957F5]"
            >
              <User className="h-4 w-4" />
              <span>{isLoggedIn ? `${shortUserName} (SQLite Synced)` : "Log in / Student Account"}</span>
            </Link>
          </div>
        </aside>
      </div>

      {/* Clean Search Overlay Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#080B35]/45 px-3 pt-4 backdrop-blur-sm sm:px-4 sm:pt-20"
          role="dialog"
          aria-modal="true"
          aria-label="Global Search"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-3xl border border-[#080B35]/10 bg-white shadow-2xl dark:border-white/15 dark:bg-[#111648]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[#080B35]/10 px-4 py-3.5 sm:px-5 sm:py-4 dark:border-white/10">
              <Search className="h-4 w-4 shrink-0 text-[#1A7DF0] dark:text-[#15D4D9]" />
              <input
                ref={searchInputRef}
                type="text"
                role="searchbox"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search departments, roles, labs, or companies..."
                className="w-full bg-transparent text-[15px] text-[#10122F] placeholder:text-[#626879] focus:outline-none sm:text-[14px] dark:text-white"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#626879] hover:bg-[#E8E8ED] dark:hover:bg-[#171D58]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[65vh] overflow-y-auto p-2.5 sm:max-h-80">
              {query.trim() ? (
                results.length > 0 ? (
                  results.map((hit) => (
                    <button
                      key={`modal-${hit.type}-${hit.id}`}
                      type="button"
                      onClick={() => handleSelect(hit.path)}
                      className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-left text-[13px] transition hover:bg-[#F3F4F8] dark:hover:bg-[#171D58]"
                    >
                      <span className="min-w-0 truncate font-bold text-[#10122F] dark:text-white">{hit.label}</span>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#15D4D9]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#080B35] dark:bg-[#15D4D9]/25 dark:text-[#15D4D9]">
                        {hit.type}
                        <ArrowUpRight className="h-3 w-3" />
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="px-4 py-6 text-center text-[13px] text-[#626879] dark:text-[#D4D7E5]">
                    No matching roles, labs, or companies found.
                  </p>
                )
              ) : (
                <p className="px-4 py-5 text-center text-[12px] text-[#626879] dark:text-[#D4D7E5]">
                  Type to jump across CUFYUGP 2024 syllabus courses, 10 departments, 51 roles, 19 practical labs, or 26 Indian companies.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
