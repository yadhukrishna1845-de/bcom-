import React, { useEffect, useState } from "react";
import { CheckCircle2, FileText, Send, Sparkles } from "lucide-react";
import Breadcrumbs from "../components/Breadcrumbs";
import AcademicProfileBar from "../components/academic/AcademicProfileBar";
import { useAcademic } from "../context/AcademicContext";
import { useApp } from "../context/AppContext";
import { assignmentsApi } from "../services/apiClient";

export default function AssignmentCentrePage() {
  const { auth } = useApp();
  const { profile, versionLabel } = useAcademic();
  const [assignments, setAssignments] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [contentText, setContentText] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [msg, setMsg] = useState("");

  const load = () => {
    assignmentsApi.list(profile.syllabusVersionCode).then((res) => {
      if (res.ok) setAssignments(res.data?.assignments || []);
    });
  };

  useEffect(() => {
    load();
  }, [profile.syllabusVersionCode, auth?.isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = async (e, id) => {
    e.preventDefault();
    if (!auth?.isAuthenticated) {
      setMsg("Please sign in at /login to submit assignments privately.");
      return;
    }
    const res = await assignmentsApi.submit(id, { contentText, attachmentName });
    if (res.ok) {
      setMsg("Assignment submitted! Review the AI study tip below (official marks are awarded by faculty).");
      setContentText("");
      setAttachmentName("");
      setActiveId(null);
      load();
    } else {
      setMsg(res.error?.message || "Could not submit assignment.");
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Assignment Centre" }]} />

      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#15D4D9]/15 px-3 py-1 text-xs font-bold text-[#0B8F93] dark:text-[#15D4D9]">
          <FileText className="h-3.5 w-3.5" />
          Course & Module Assignments ({versionLabel})
        </span>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-[#10122F] dark:text-white">
          Assignment & Activity Centre
        </h1>
        <p className="mt-1 text-sm text-[#555B70] dark:text-[#D4D7E5]">
          Submit written, numerical, case study, and practical lab reports. AI feedback assists learning only — final marks are assigned by faculty.
        </p>
      </div>

      <AcademicProfileBar />

      {msg && (
        <div className="rounded-xl border border-[#7957F5]/30 bg-[#7957F5]/10 px-4 py-2.5 text-xs font-bold text-[#4B2DB5] dark:text-[#DFD5FF]">
          {msg}
        </div>
      )}

      <div className="space-y-4">
        {assignments.map((a) => (
          <div key={a.id} className="rounded-3xl border border-[#E4E7F2] bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0E1348]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                  <span className="rounded-md bg-[#10122F] px-2 py-0.5 text-white dark:bg-[#15D4D9] dark:text-[#080B35]">
                    {a.courseCode}
                  </span>
                  <span className="text-[#7957F5]">Module {a.moduleNo}</span>
                  <span className="rounded-full bg-[#F1F3FA] px-2 py-0.5 uppercase text-[#555B70] dark:bg-white/10 dark:text-[#D4D7E5]">
                    {a.assignmentType.replace(/_/g, " ")}
                  </span>
                  <span className="text-[#626879]">Max Marks: {a.maxMarks}</span>
                </div>
                <h2 className="mt-2 text-lg font-black text-[#10122F] dark:text-white">{a.title}</h2>
                <p className="mt-1 text-xs text-[#4A5068] dark:text-[#D4D7E5]">{a.instructions}</p>
              </div>
              {a.mySubmission ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {a.mySubmission.status === "reviewed"
                    ? `Reviewed: ${a.mySubmission.marksAwarded}/${a.maxMarks}`
                    : "Submitted"}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveId(activeId === a.id ? null : a.id)}
                  className="rounded-xl bg-[#7957F5] px-4 py-2 text-xs font-bold text-white hover:bg-[#6442E2]"
                >
                  {activeId === a.id ? "Close" : "Submit Work"}
                </button>
              )}
            </div>

            {a.rubric?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {a.rubric.map((r, i) => (
                  <span key={i} className="rounded-full bg-[#F7F9FF] px-2.5 py-1 text-[11px] font-semibold text-[#555B70] dark:bg-white/5 dark:text-[#C4CBE8]">
                    {r}
                  </span>
                ))}
              </div>
            )}

            {a.mySubmission && (
              <div className="mt-4 space-y-2 rounded-2xl bg-[#F7F9FF] p-4 text-xs dark:bg-[#080B35]">
                <div className="flex items-center gap-1.5 font-bold text-[#5C3CD6] dark:text-[#CFC2FF]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {a.mySubmission.aiFeedbackText}
                </div>
                {a.mySubmission.instructorFeedback && (
                  <div className="rounded-lg bg-emerald-50 p-2.5 font-semibold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                    <strong>Faculty Feedback:</strong> {a.mySubmission.instructorFeedback}
                  </div>
                )}
              </div>
            )}

            {activeId === a.id && (
              <form onSubmit={(e) => handleSubmit(e, a.id)} className="mt-4 space-y-3 border-t border-[#ECEFF7] pt-4 dark:border-white/10">
                <textarea
                  rows={5}
                  required
                  value={contentText}
                  onChange={(e) => setContentText(e.target.value)}
                  placeholder="Write your assignment response, workings, or analysis here..."
                  className="w-full rounded-xl border border-[#D4D9EC] bg-[#FAFBFF] p-3 text-xs dark:border-white/15 dark:bg-[#080B35]"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    value={attachmentName}
                    onChange={(e) => setAttachmentName(e.target.value)}
                    placeholder="Optional file/report reference name (e.g., CostSheet_Mod2.pdf)"
                    className="flex-1 rounded-xl border border-[#D4D9EC] bg-[#FAFBFF] px-3 py-2 text-xs dark:border-white/15 dark:bg-[#080B35]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Submit Assignment
                  </button>
                </div>
              </form>
            )}
          </div>
        ))}
        {assignments.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[#CBD2E6] p-10 text-center text-sm text-[#555B70]">
            No assignments published yet for syllabus version {versionLabel}.
          </div>
        )}
      </div>
    </div>
  );
}
