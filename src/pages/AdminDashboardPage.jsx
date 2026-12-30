import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Database, GitCompare, ShieldAlert, ShieldCheck } from "lucide-react";
import Breadcrumbs from "../components/Breadcrumbs";
import { useApp } from "../context/AppContext";
import { useAcademic } from "../context/AcademicContext";
import { adminApi } from "../services/apiClient";

export default function AdminDashboardPage() {
  const { auth } = useApp();
  const { refreshMetadata } = useAcademic();
  const userRole = auth?.isAuthenticated ? String(auth?.user?.role || "student").toLowerCase() : null;
  const isAuthorized = userRole === "admin";
  const [overview, setOverview] = useState(null);
  const [supabaseStatus, setSupabaseStatus] = useState(null);
  const [syncingSupabase, setSyncingSupabase] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  const load = () => {
    adminApi.getOverview().then((res) => {
      if (res.ok) {
        setOverview(res.data?.overview || null);
        setError("");
      } else {
        setError(res.error?.message || "Authorized Administrator access required.");
      }
    });
    adminApi.getSupabaseStatus().then((res) => {
      if (res.ok) setSupabaseStatus(res.data?.supabase || null);
    });
  };

  const handleSyncSupabase = async () => {
    setSyncingSupabase(true);
    setMsg("");
    const res = await adminApi.syncSupabase();
    setSyncingSupabase(false);
    if (res.ok) {
      const c = res.data?.result?.counts || {};
      setMsg(
        `Synced to Supabase: ${c.syllabus_courses || 0} courses, ${c.syllabus_model_papers || 0} model papers, ${c.knowledge_chunks || 0} RAG chunks.`
      );
      load();
    } else {
      setMsg(res.error?.message || "Supabase sync failed.");
    }
  };

  useEffect(() => {
    if (isAuthorized) {
      load();
    } else {
      setOverview(null);
    }
  }, [isAuthorized]);

  if (auth?.loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm font-semibold text-[#555B70] dark:text-[#D4D7E5]">
        Checking account permissions...
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Admin Governance" }]} />
        <div className="flex flex-col items-start gap-4 rounded-3xl border border-amber-300 bg-amber-50 p-8 text-amber-950 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-100">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-7 w-7 shrink-0 text-amber-600 dark:text-amber-400" />
            <h1 className="text-2xl font-black">Access Restricted</h1>
          </div>
          <p className="text-sm leading-relaxed">
            The <strong>Admin Governance</strong> console is restricted strictly to authorized administrator accounts.
            {auth?.isAuthenticated
              ? " Your current account does not have permission to view this section."
              : " Please sign in with an authorized administrator account to continue."}
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            {!auth?.isAuthenticated && (
              <Link
                to="/login"
                className="rounded-xl bg-[#7957F5] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#6442E2]"
              >
                Sign In
              </Link>
            )}
            <Link
              to="/"
              className="rounded-xl border border-amber-400 px-5 py-2.5 text-xs font-bold text-amber-900 hover:bg-amber-100 dark:text-amber-100 dark:hover:bg-amber-900/40"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const verifyMapping = async (m, isVerified) => {
    const res = await adminApi.updateMapping({
      admissionYear: m.admissionYear,
      syllabusVersionCode: m.syllabusVersionCode,
      isVerified,
      flaggedNote: isVerified
        ? `Verified by admin on ${new Date().toISOString().slice(0, 10)}.`
        : m.flaggedNote
    });
    if (res.ok) {
      setMsg(`Updated verification status for batch ${m.admissionYear}.`);
      load();
      refreshMetadata();
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Admin Governance" }]} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-[#10122F] dark:text-white">
            Admin Syllabus Governance Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#555B70] dark:text-[#D4D7E5]">
            Verify official syllabus versions, manage admission-year mappings, inspect cross-version differences, and review extraction flags.
          </p>
        </div>
        <Link
          to="/faculty"
          className="rounded-xl bg-[#7957F5] px-4 py-2 text-xs font-bold text-white hover:bg-[#6442E2]"
        >
          Assess Students 1-by-1 &rarr;
        </Link>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-200">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">Unable to Load Admin Console</p>
            <p className="mt-1 text-xs">{error}</p>
          </div>
        </div>
      )}

      {msg && <div className="rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">{msg}</div>}

      {overview && (
        <div className="space-y-6">
          {/* Supabase Cloud Sync Card */}
          <div className="rounded-3xl border border-[#15D4D9]/35 bg-[#F2FEFE] p-6 dark:border-[#15D4D9]/30 dark:bg-[#0B1E3E]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#15D4D9]/20 px-3 py-1 text-[11px] font-bold text-[#0B6D70] dark:text-[#8DF3F5]">
                    <Database className="h-3.5 w-3.5" />
                    Supabase PostgreSQL Sync
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      supabaseStatus?.reachable
                        ? "bg-emerald-100 text-emerald-800"
                        : supabaseStatus?.configured
                        ? "bg-rose-100 text-rose-800"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {supabaseStatus?.reachable
                      ? "Connected"
                      : supabaseStatus?.configured
                      ? "Error / Check schema.sql"
                      : "SQLite-Only (Not Configured)"}
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#2B4E52] dark:text-[#D0EBF0]">
                  {supabaseStatus?.configured
                    ? `Host: ${supabaseStatus.host} — Click Sync to push both syllabus versions, 254 courses, model papers, catalog & RAG chunks.`
                    : "To enable cloud Postgres: run server/supabase/schema.sql in Supabase SQL Editor, then set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server/.env."}
                </p>
              </div>
              <button
                type="button"
                disabled={!supabaseStatus?.configured || syncingSupabase}
                onClick={handleSyncSupabase}
                className="rounded-xl bg-[#10122F] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#1F2560] disabled:opacity-50 dark:bg-[#15D4D9] dark:text-[#080B35]"
              >
                {syncingSupabase ? "Syncing..." : "Sync to Supabase"}
              </button>
            </div>
          </div>

          {/* Version Cards */}
          <div className="grid gap-4 md:grid-cols-2">
            {overview.versions.map((v) => (
              <div key={v.code} className="rounded-3xl border border-[#E4E7F2] bg-white p-6 dark:border-white/10 dark:bg-[#0E1348]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7957F5]/15 px-3 py-1 text-xs font-bold text-[#5C3CD6] dark:text-[#CFC2FF]">
                    <Database className="h-3.5 w-3.5" />
                    {v.code}
                  </span>
                  <span className="text-xs font-bold text-[#626879]">{v.totalPdfPages} PDF Pages</span>
                </div>
                <h2 className="mt-3 text-xl font-black text-[#10122F] dark:text-white">
                  Version {v.versionLabel} — {v.orderNo}
                </h2>
                <p className="mt-1 text-xs text-[#555B70] dark:text-[#D4D7E5]">
                  Courses: <strong>{v.courseCount}</strong> • Model Papers: <strong>{v.modelPaperCount}</strong> • Flagged PDF Notes: <strong>{v.flaggedIssuesCount}</strong>
                </p>
              </div>
            ))}
          </div>

          {/* Admission-Year Mapping Control */}
          <div className="rounded-3xl border border-[#E4E7F2] bg-white p-6 dark:border-white/10 dark:bg-[#0E1348]">
            <h2 className="flex items-center gap-2 text-base font-black text-[#10122F] dark:text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              Admission-Year → Syllabus Version Mapping
            </h2>
            <div className="mt-4 space-y-3">
              {overview.mappings.map((m) => (
                <div
                  key={m.admissionYear}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F7F9FF] p-4 text-xs dark:bg-[#080B35]"
                >
                  <div className="max-w-2xl">
                    <div className="flex items-center gap-2 font-black text-[#10122F] dark:text-white">
                      <span>Batch {m.admissionYear} → {m.syllabusVersionCode}</span>
                      {m.isVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-900">
                          <AlertTriangle className="h-3 w-3" /> Pending Verification
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[#555B70] dark:text-[#C4CBE8]">{m.flaggedNote}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => verifyMapping(m, !m.isVerified)}
                    className={`rounded-xl px-4 py-2 text-xs font-bold ${
                      m.isVerified
                        ? "border border-amber-400 text-amber-800"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    {m.isVerified ? "Mark Pending" : "Approve & Verify"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Version Diff Summary */}
          {overview.diffReport && (
            <div className="rounded-3xl border border-[#E4E7F2] bg-white p-6 dark:border-white/10 dark:bg-[#0E1348]">
              <h2 className="flex items-center gap-2 text-base font-black text-[#10122F] dark:text-white">
                <GitCompare className="h-4 w-4 text-[#7957F5]" />
                Cross-Version Diff Report (2024-25 vs 2026-27)
              </h2>
              <p className="mt-2 text-xs text-[#555B70] dark:text-[#D4D7E5]">
                Added in 2026-27: <strong>{overview.diffReport.addedIn2026.length}</strong> • Removed:{" "}
                <strong>{overview.diffReport.removedIn2026.length}</strong> • Modified:{" "}
                <strong>{overview.diffReport.modifiedBetweenVersionsCount}</strong>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {overview.diffReport.addedIn2026.map((c) => (
                  <span key={c.code} className="rounded-full bg-[#7957F5]/15 px-3 py-1 text-[11px] font-bold text-[#5C3CD6] dark:text-[#CFC2FF]">
                    + {c.code}: {c.title}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
