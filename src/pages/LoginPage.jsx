import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, Database, LogOut, ShieldCheck, Sparkles, User } from "lucide-react";
import { useApp } from "../context/AppContext";
import { getDashboardData } from "../services/dashboardStorage";

const TRACK_OPTIONS = [
  "Chartered Accounting & Audit",
  "Investment Banking & Corporate Finance",
  "Taxation, GST & Regulatory Compliance",
  "Banking, Treasury & Credit Analysis",
  "FinTech, ERP & Business Analytics",
  "Management Consulting & Strategy"
];

export default function LoginPage() {
  const navigate = useNavigate();
  const { auth, syncStatus, login, register, logout } = useApp();
  const existing = getDashboardData();

  const [mode, setMode] = useState("login");
  const [displayName, setDisplayName] = useState(existing?.profile?.displayName || "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [primaryTrack, setPrimaryTrack] = useState(
    existing?.profile?.primaryTrack || TRACK_OPTIONS[0]
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleUseDemo = () => {
    setMode("login");
    setEmail("student@commercia.edu");
    setPassword("Commercia@123");
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setSubmitting(true);

    const res =
      mode === "login"
        ? await login({ email: email.trim(), password })
        : await register({
            displayName: displayName.trim(),
            email: email.trim(),
            password,
            primaryTrack
          });

    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || "Authentication failed. Please check your details.");
      return;
    }

    setSuccessMsg(
      mode === "login"
        ? "Signed in and synced with SQLite database."
        : "Account created and synced with SQLite database."
    );
    navigate("/dashboard");
  };

  const handleLogout = () => {
    logout();
    setSuccessMsg("You have signed out. Local session cleared.");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
      <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left Auth Form Column */}
        <div className="min-w-0 rounded-[24px] border border-[#080B35]/10 bg-white p-5 shadow-[0_18px_50px_rgba(8,11,53,0.08)] sm:rounded-[28px] sm:p-8 lg:col-span-6 lg:p-10 dark:border-white/10 dark:bg-[#111648]">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#F3F4F8] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7957F5] dark:bg-[#171D58] dark:text-[#15D4D9]">
            <ShieldCheck className="h-3.5 w-3.5" /> Full-Stack Student Authentication
          </div>

          {auth.isAuthenticated ? (
            <div className="mt-6 space-y-6">
              <div>
                <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#080B35] sm:text-4xl dark:text-white">
                  Signed in as {auth.user?.displayName || "Commerce Scholar"}
                </h1>
                <p className="mt-2 text-sm text-[#626879] dark:text-[#D4D7E5]">
                  Your saved roles, practice lab attempts, mock exam scores, and company case study analytics are persisted to the backend SQLite database.
                </p>
              </div>

              <div className="rounded-2xl border border-[#7BF2C0]/60 bg-[#7BF2C0]/15 p-4 text-sm text-[#080B35] dark:border-[#15D4D9]/30 dark:bg-[#171D58] dark:text-white">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-bold">
                    <Database className="h-4 w-4 text-[#0F9D8A] dark:text-[#15D4D9]" />
                    Sync Status: {syncStatus === "synced" ? "SQLite Database Synced" : syncStatus}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#080B35]">
                    {auth.user?.email}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#626879] dark:text-[#D4D7E5]">
                  <span>Primary Track: <strong className="text-[#080B35] dark:text-white">{auth.user?.primaryTrack}</strong></span>
                  <span className="rounded-full bg-[#7957F5]/15 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#5C3CD6] dark:text-[#CFC2FF]">
                    Role: {auth.user?.role || "student"}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-full bg-[#1A7DF0] px-6 py-3 text-sm font-bold text-white shadow-[0_12px_26px_rgba(26,125,240,0.28)] transition hover:bg-[#7957F5]"
                >
                  Open Student Dashboard <ArrowRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-2 rounded-full border border-[#080B35]/15 bg-white px-5 py-3 text-sm font-bold text-[#10122F] transition hover:bg-[#F3F4F8] dark:border-white/15 dark:bg-[#080B35] dark:text-white"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </button>
              </div>
            </div>
          ) : (
            <>
              <h1 className="font-display mt-5 text-3xl font-extrabold tracking-tight text-[#080B35] sm:text-4xl dark:text-white">
                {mode === "login" ? "Log in to " : "Create your "}
                <span className="text-[#1A7DF0]">COMMERCIA</span> account
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#626879] dark:text-[#D4D7E5]">
                Sync your lab scores, saved career roles, mock exam history, and company case studies directly to your persistent SQLite profile.
              </p>

              {/* Mode Switcher */}
              <div className="mt-6 grid grid-cols-2 rounded-full border border-[#080B35]/10 bg-[#F3F4F8] p-1 dark:border-white/10 dark:bg-[#080B35]">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                  className={`rounded-full py-2 text-xs font-bold transition ${
                    mode === "login"
                      ? "bg-white text-[#080B35] shadow-sm dark:bg-[#171D58] dark:text-white"
                      : "text-[#626879] hover:text-[#080B35] dark:text-[#D4D7E5]"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setError("");
                  }}
                  className={`rounded-full py-2 text-xs font-bold transition ${
                    mode === "register"
                      ? "bg-white text-[#080B35] shadow-sm dark:bg-[#171D58] dark:text-white"
                      : "text-[#626879] hover:text-[#080B35] dark:text-[#D4D7E5]"
                  }`}
                >
                  Create Account
                </button>
              </div>

              {error && (
                <div className="mt-4 rounded-xl border border-[#F04450]/30 bg-[#F04450]/10 px-4 py-3 text-xs font-semibold text-[#B42318] dark:text-[#FCA5A5]">
                  {error}
                </div>
              )}

              {successMsg && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#0F9D8A]/30 bg-[#7BF2C0]/20 px-4 py-3 text-xs font-semibold text-[#080B35] dark:text-white">
                  <CheckCircle2 className="h-4 w-4 text-[#0F9D8A]" /> {successMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {mode === "register" && (
                  <div>
                    <label
                      htmlFor="login-display-name"
                      className="block text-xs font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]"
                    >
                      Student Full Name
                    </label>
                    <div className="relative mt-1.5">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#626879]" />
                      <input
                        id="login-display-name"
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="e.g. Aarav Nair"
                        className="w-full rounded-xl border border-[#080B35]/15 bg-[#F8FAFC] py-2.5 pl-10 pr-4 text-sm text-[#10122F] outline-none transition focus:border-[#1A7DF0] focus:bg-white dark:border-white/15 dark:bg-[#080B35] dark:text-white"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]"
                  >
                    {mode === "login" ? "Email or Username" : "Email Address"}
                  </label>
                  <input
                    id="login-email"
                    type={mode === "login" ? "text" : "email"}
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={mode === "login" ? "student@commercia.edu, faculty, or admin" : "student@commercia.edu"}
                    className="mt-1.5 w-full rounded-xl border border-[#080B35]/15 bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#10122F] outline-none transition focus:border-[#1A7DF0] focus:bg-white dark:border-white/15 dark:bg-[#080B35] dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]"
                  >
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === "register" ? "Minimum 6 characters" : "Enter password"}
                    className="mt-1.5 w-full rounded-xl border border-[#080B35]/15 bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#10122F] outline-none transition focus:border-[#1A7DF0] focus:bg-white dark:border-white/15 dark:bg-[#080B35] dark:text-white"
                  />
                </div>

                {mode === "register" && (
                  <div>
                    <label
                      htmlFor="login-track"
                      className="block text-xs font-bold uppercase tracking-wider text-[#626879] dark:text-[#D4D7E5]"
                    >
                      Target Commerce Track
                    </label>
                    <select
                      id="login-track"
                      value={primaryTrack}
                      onChange={(e) => setPrimaryTrack(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#080B35]/15 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#10122F] outline-none transition focus:border-[#1A7DF0] focus:bg-white dark:border-white/15 dark:bg-[#080B35] dark:text-white"
                    >
                      {TRACK_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1A7DF0] px-7 py-3 text-sm font-bold text-white shadow-[0_12px_26px_rgba(26,125,240,0.28)] transition hover:bg-[#7957F5] disabled:opacity-60"
                  >
                    <span>
                      {submitting
                        ? "Authenticating..."
                        : mode === "login"
                        ? "Sign In & Sync"
                        : "Create Account & Sync"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={handleUseDemo}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#7957F5]/30 bg-[#7957F5]/10 px-3.5 py-2 text-xs font-bold text-[#7957F5] transition hover:bg-[#7957F5]/20 dark:text-[#D4D7E5]"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Student
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setEmail("faculty");
                      setPassword("fac123");
                      setError("");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#15D4D9]/40 bg-[#15D4D9]/10 px-3.5 py-2 text-xs font-bold text-[#0B7C80] transition hover:bg-[#15D4D9]/20 dark:text-[#15D4D9]"
                  >
                    Faculty
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setEmail("admin");
                      setPassword("admin123");
                      setError("");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#080B35]/20 bg-[#080B35]/5 px-3.5 py-2 text-xs font-bold text-[#10122F] transition hover:bg-[#080B35]/15 dark:border-white/20 dark:bg-white/10 dark:text-white"
                  >
                    Admin
                  </button>
                </div>
              </form>

              <div className="mt-5 space-y-1 rounded-xl border border-[#080B35]/8 bg-[#F8FAFC] px-4 py-3 text-xs text-[#626879] dark:border-white/10 dark:bg-[#080B35] dark:text-[#D4D7E5]">
                <div>
                  Demo Student: <strong className="text-[#080B35] dark:text-white">student@commercia.edu</strong> /{" "}
                  <strong className="text-[#080B35] dark:text-white">Commercia@123</strong> &bull;{" "}
                  <Link to="/dashboard" className="font-bold text-[#1A7DF0] underline">
                    Guest Mode
                  </Link>
                </div>
                <div>
                  Demo Faculty: <strong className="text-[#080B35] dark:text-white">faculty</strong> /{" "}
                  <strong className="text-[#080B35] dark:text-white">fac123</strong> &bull; Demo Admin:{" "}
                  <strong className="text-[#080B35] dark:text-white">admin</strong> /{" "}
                  <strong className="text-[#080B35] dark:text-white">admin123</strong>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Right EdTech Geometric & Portrait Visual */}
        <div className="relative min-w-0 overflow-hidden rounded-[24px] bg-gradient-to-br from-[#C9F77B] via-[#7BF2C0] to-[#15D4D9] p-5 shadow-[0_18px_50px_rgba(21,212,217,0.2)] sm:rounded-[28px] sm:p-8 lg:col-span-6">
          <div className="grid grid-cols-2 items-center gap-3.5 sm:gap-6">
            <div className="mx-auto aspect-[3/4.2] w-full max-w-[180px] overflow-hidden rounded-full border-[4px] border-white bg-[#7957F5] shadow-xl sm:border-[5px]">
              <img
                src="/images/students/user-student-2.jpg"
                alt="Commerce scholar"
                className="h-full w-full object-cover object-top"
              />
            </div>
            <div className="mx-auto mt-10 aspect-[3/4.2] w-full max-w-[180px] overflow-hidden rounded-full border-[5px] border-white bg-[#F4EC00] shadow-xl">
              <img
                src="/images/students/user-student-3.jpg"
                alt="Commerce scholar practicing analytics"
                className="h-full w-full object-cover object-top"
              />
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-white/95 p-5 shadow-md backdrop-blur">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#7957F5]">
              Full-Stack Persistence Included
            </p>
            <p className="mt-1 text-sm font-semibold text-[#080B35]">
              SQLite relational storage for 19 Interactive Labs, Mock Exams, 26 Ind AS Corporate Case Rooms, and Career Matcher snapshots.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
