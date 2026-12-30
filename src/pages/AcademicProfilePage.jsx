import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, BookOpen, CheckCircle2, GraduationCap, Save, ShieldCheck } from "lucide-react";
import Breadcrumbs from "../components/Breadcrumbs";
import {
  ADMISSION_BATCH_OPTIONS,
  EXPLANATION_MODES,
  LANGUAGE_OPTIONS,
  useAcademic
} from "../context/AcademicContext";
import { useApp } from "../context/AppContext";
import { syllabusApi } from "../services/apiClient";

export default function AcademicProfilePage() {
  const { auth } = useApp();
  const { profile, mappings, versions, updateProfile } = useAcademic();
  const [form, setForm] = useState(profile);
  const [minorGroups, setMinorGroups] = useState([]);
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  useEffect(() => {
    const ver = form.syllabusVersionCode || "uoc-bcom-hons-2026-27";
    syllabusApi.getVersion(ver).then((res) => {
      if (res.ok && res.data?.syllabus?.structure?.minorGroups) {
        setMinorGroups(res.data.syllabus.structure.minorGroups);
      }
    });
  }, [form.syllabusVersionCode]);

  const activeMapping = mappings.find((m) => m.admissionYear === form.admissionYear);

  const handleSave = async (e) => {
    e.preventDefault();
    await updateProfile(form);
    setSavedMsg(
      auth?.isAuthenticated
        ? "Academic profile saved to your account and SQLite database."
        : "Academic profile saved locally (sign in at /login to sync across devices)."
    );
    setTimeout(() => setSavedMsg(""), 4000);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Academic Profile" }]} />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7957F5]/15 px-3 py-1 text-xs font-bold text-[#5C3CD6] dark:text-[#CFC2FF]">
            <GraduationCap className="h-3.5 w-3.5" />
            University of Calicut B.Com Honours
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-[#10122F] dark:text-white">
            Student Academic Profile
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#555B70] dark:text-[#D4D7E5]">
            Configure your admission batch, semester, pathway, minor group, and learning language. Every module, theory lesson, practical lab, assessment, and SANTA AI response will strictly load your applicable syllabus version.
          </p>
        </div>
        <Link
          to="/theory"
          className="inline-flex items-center gap-2 rounded-xl bg-[#10122F] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1E2258] dark:bg-[#15D4D9] dark:text-[#080B35]"
        >
          <BookOpen className="h-4 w-4" />
          Open Theory Learning
        </Link>
      </div>

      {activeMapping && !activeMapping.isVerified && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">Official Document Verification Flag ({form.admissionYear})</p>
            <p className="mt-1 text-xs leading-relaxed">{activeMapping.flaggedNote}</p>
            <p className="mt-1 text-xs font-semibold">
              Authorized administrators can review and confirm this mapping inside the Admin Governance Dashboard.
            </p>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-3xl border border-[#E4E7F2] bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0E1348]"
      >
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#555B70] dark:text-[#B8BFDF]">
              Admission Year / Batch
            </label>
            <select
              value={form.admissionYear}
              onChange={(e) => {
                const yr = e.target.value;
                const mapped = mappings.find((m) => m.admissionYear === yr);
                const opt = ADMISSION_BATCH_OPTIONS.find((b) => b.value === yr);
                setForm({
                  ...form,
                  admissionYear: yr,
                  syllabusVersionCode: mapped?.syllabusVersionCode || opt?.defaultVersion || form.syllabusVersionCode
                });
              }}
              className="w-full rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] px-3.5 py-2.5 text-sm font-semibold dark:border-white/15 dark:bg-[#080B35]"
            >
              {ADMISSION_BATCH_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#555B70] dark:text-[#B8BFDF]">
              Locked Syllabus Version (Auto-Mapped)
            </label>
            <select
              value={form.syllabusVersionCode}
              onChange={(e) => setForm({ ...form, syllabusVersionCode: e.target.value })}
              className="w-full rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] px-3.5 py-2.5 text-sm font-semibold dark:border-white/15 dark:bg-[#080B35]"
            >
              {versions.length > 0 ? (
                versions.map((v) => (
                  <option key={v.code} value={v.code}>
                    {v.versionLabel} — {v.orderNo} ({v.courseCount} courses)
                  </option>
                ))
              ) : (
                <>
                  <option value="uoc-bcom-hons-2024-25">2024-25 — U.O.No. 3843/2025/Admn</option>
                  <option value="uoc-bcom-hons-2026-27">2026-27 — U.O.No. 6775/2026/Admn</option>
                </>
              )}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#555B70] dark:text-[#B8BFDF]">
              Current Semester
            </label>
            <select
              value={form.semester}
              onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })}
              className="w-full rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] px-3.5 py-2.5 text-sm font-semibold dark:border-white/15 dark:bg-[#080B35]"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>
                  Semester {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#555B70] dark:text-[#B8BFDF]">
              Programme Pathway
            </label>
            <select
              value={form.pathwayId}
              onChange={(e) => setForm({ ...form, pathwayId: e.target.value })}
              className="w-full rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] px-3.5 py-2.5 text-sm font-semibold dark:border-white/15 dark:bg-[#080B35]"
            >
              <option value="degree-3yr">3-Year B.Com Degree (133 Credits, 6 Sem)</option>
              <option value="honours-4yr">4-Year B.Com Honours (177 Credits, 8 Sem)</option>
              <option value="honours-research-4yr">4-Year B.Com Honours with Research (177 Credits)</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#555B70] dark:text-[#B8BFDF]">
              Minor Group (Version-Specific)
            </label>
            <select
              value={form.minorGroup}
              onChange={(e) => setForm({ ...form, minorGroup: e.target.value, minorSubgroup: "" })}
              className="w-full rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] px-3.5 py-2.5 text-sm font-semibold dark:border-white/15 dark:bg-[#080B35]"
            >
              <option value="">All / Not Selected</option>
              {minorGroups.map((g) => (
                <option key={g.groupLetter} value={`Group ${g.groupLetter}`}>
                  Group {g.groupLetter}: {g.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#555B70] dark:text-[#B8BFDF]">
              Major Subject
            </label>
            <input
              type="text"
              value={form.majorSubject}
              onChange={(e) => setForm({ ...form, majorSubject: e.target.value })}
              className="w-full rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] px-3.5 py-2.5 text-sm font-semibold dark:border-white/15 dark:bg-[#080B35]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#555B70] dark:text-[#B8BFDF]">
              Preferred Learning Language
            </label>
            <select
              value={form.learningLanguage}
              onChange={(e) => setForm({ ...form, learningLanguage: e.target.value })}
              className="w-full rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] px-3.5 py-2.5 text-sm font-semibold dark:border-white/15 dark:bg-[#080B35]"
            >
              {LANGUAGE_OPTIONS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#555B70] dark:text-[#B8BFDF]">
              Default Theory Explanation Mode
            </label>
            <select
              value={form.explanationMode}
              onChange={(e) => setForm({ ...form, explanationMode: e.target.value })}
              className="w-full rounded-xl border border-[#D4D9EC] bg-[#F8F9FD] px-3.5 py-2.5 text-sm font-semibold dark:border-white/15 dark:bg-[#080B35]"
            >
              {EXPLANATION_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E4E7F2] pt-5 dark:border-white/10">
          <div className="flex items-center gap-2 text-xs text-[#555B70] dark:text-[#B8BFDF]">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            <span>
              {auth?.isAuthenticated
                ? `Signed in as ${auth.user?.displayName} (${auth.user?.role}) — private records isolated per account.`
                : "Guest Mode — sign in to persist your academic records privately on the server."}
            </span>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#7957F5] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#6442E2]"
          >
            <Save className="h-4 w-4" />
            Save Academic Profile
          </button>
        </div>

        {savedMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4" />
            {savedMsg}
          </div>
        )}
      </form>
    </div>
  );
}
