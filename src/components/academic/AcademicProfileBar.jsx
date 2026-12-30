import React from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, BookMarked, GraduationCap, Languages, Settings2 } from "lucide-react";
import {
  ADMISSION_BATCH_OPTIONS,
  EXPLANATION_MODES,
  LANGUAGE_OPTIONS,
  useAcademic
} from "../../context/AcademicContext";

export default function AcademicProfileBar({ showModeAndLang = false }) {
  const { profile, activeMapping, versionLabel, updateProfile } = useAcademic();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4E7F2] bg-[#F7F9FF] px-4 py-3 text-xs dark:border-white/10 dark:bg-[#0E1348]">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 font-bold text-[#10122F] dark:text-white">
          <GraduationCap className="h-4 w-4 text-[#7957F5]" />
          <span>Academic Context:</span>
        </div>

        <label className="flex items-center gap-1.5 text-[#555B70] dark:text-[#D4D7E5]">
          <span className="font-semibold">Batch</span>
          <select
            value={profile.admissionYear}
            onChange={(e) => updateProfile({ admissionYear: e.target.value })}
            className="rounded-lg border border-[#D4D9EC] bg-white px-2 py-1 font-semibold text-[#10122F] dark:border-white/15 dark:bg-[#080B35] dark:text-white"
          >
            {ADMISSION_BATCH_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.value}
              </option>
            ))}
          </select>
        </label>

        <span className="inline-flex items-center gap-1 rounded-full bg-[#7957F5]/15 px-2.5 py-1 font-bold text-[#5C3CD6] dark:bg-[#7957F5]/25 dark:text-[#CFC2FF]">
          <BookMarked className="h-3.5 w-3.5" />
          Syllabus {versionLabel}
        </span>

        <label className="flex items-center gap-1.5 text-[#555B70] dark:text-[#D4D7E5]">
          <span className="font-semibold">Sem</span>
          <select
            value={profile.semester}
            onChange={(e) => updateProfile({ semester: Number(e.target.value) })}
            className="rounded-lg border border-[#D4D9EC] bg-white px-2 py-1 font-semibold text-[#10122F] dark:border-white/15 dark:bg-[#080B35] dark:text-white"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={s}>
                Sem {s}
              </option>
            ))}
          </select>
        </label>

        {showModeAndLang && (
          <>
            <label className="flex items-center gap-1.5 text-[#555B70] dark:text-[#D4D7E5]">
              <Languages className="h-3.5 w-3.5 text-[#15D4D9]" />
              <select
                value={profile.learningLanguage}
                onChange={(e) => updateProfile({ learningLanguage: e.target.value })}
                className="rounded-lg border border-[#D4D9EC] bg-white px-2 py-1 font-semibold text-[#10122F] dark:border-white/15 dark:bg-[#080B35] dark:text-white"
              >
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-1.5 text-[#555B70] dark:text-[#D4D7E5]">
              <select
                value={profile.explanationMode}
                onChange={(e) => updateProfile({ explanationMode: e.target.value })}
                className="rounded-lg border border-[#D4D9EC] bg-white px-2 py-1 font-semibold text-[#10122F] dark:border-white/15 dark:bg-[#080B35] dark:text-white"
              >
                {EXPLANATION_MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label} Mode
                  </option>
                ))}
              </select>
            </label>
          </>
        )}

        {activeMapping && !activeMapping.isVerified && (
          <span
            title={activeMapping.flaggedNote}
            className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-200"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Admin verification flagged
          </span>
        )}
      </div>

      <Link
        to="/profile"
        className="inline-flex items-center gap-1 font-bold text-[#0EA5A8] hover:underline dark:text-[#15D4D9]"
      >
        <Settings2 className="h-3.5 w-3.5" />
        Full Academic Profile
      </Link>
    </div>
  );
}
