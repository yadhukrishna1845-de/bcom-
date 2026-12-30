import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookMarked, CheckCircle2, FileText, Search, Sparkles } from "lucide-react";
import Breadcrumbs from "../components/Breadcrumbs";
import AcademicProfileBar from "../components/academic/AcademicProfileBar";
import { useAcademic } from "../context/AcademicContext";
import { syllabusApi } from "../services/apiClient";

export default function ExamPrepPage() {
  const { profile, versionLabel } = useAcademic();
  const [papers, setPapers] = useState([]);
  const [evalScheme, setEvalScheme] = useState(null);
  const [query, setQuery] = useState("");
  const [activePaper, setActivePaper] = useState(null);

  useEffect(() => {
    syllabusApi.getModelPapers(profile.syllabusVersionCode, {}).then((res) => {
      if (res.ok) {
        setPapers(res.data?.papers || []);
        setActivePaper(res.data?.papers?.[0] || null);
      }
    });
    syllabusApi.getVersion(profile.syllabusVersionCode).then((res) => {
      if (res.ok) setEvalScheme(res.data?.syllabus?.evaluationScheme || null);
    });
  }, [profile.syllabusVersionCode]);

  const filtered = papers.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      String(p.courseCode || "").toLowerCase().includes(q) ||
      String(p.title || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Exam Preparation" }]} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7957F5]/15 px-3 py-1 text-xs font-bold text-[#5C3CD6] dark:text-[#CFC2FF]">
            <BookMarked className="h-3.5 w-3.5" />
            Official University Model Question Papers ({versionLabel})
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-[#10122F] dark:text-white">
            Exam Preparation & Revision Centre
          </h1>
          <p className="mt-1 text-sm text-[#555B70] dark:text-[#D4D7E5]">
            Review verified University model question papers extracted directly from the PDF alongside official evaluation rules and answer-writing frameworks.
          </p>
        </div>
        <Link
          to="/assessments"
          className="rounded-xl bg-[#7957F5] px-4 py-2 text-xs font-bold text-white hover:bg-[#6442E2]"
        >
          Take Timed Practice Test →
        </Link>
      </div>

      <AcademicProfileBar />

      {/* Answer-Writing Blueprint + Official Eval Reference */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#E4E7F2] bg-white p-5 dark:border-white/10 dark:bg-[#0E1348]">
          <h2 className="text-sm font-black text-[#10122F] dark:text-white">
            University Essay & Paragraph Answer Blueprint
          </h2>
          <ol className="mt-3 space-y-2 text-xs text-[#4A5068] dark:text-[#D4D7E5]">
            {[
              "Introduction — Clear definition & scope using exact syllabus terms (2–3 lines).",
              "Main Headings — Structured numbered points or neat comparison table.",
              "Explanation — Concise logic, legal section, Ind AS/AS reference, or formula.",
              "Practical Example — Real Indian business illustration or worked numerical step.",
              "Conclusion — Brief 2-line synthesis tying back to the question."
            ].map((step, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-2xl border border-[#15D4D9]/35 bg-[#F2FEFE] p-5 dark:border-[#15D4D9]/30 dark:bg-[#0B1E3E]">
          <h2 className="text-sm font-black text-[#0B5D60] dark:text-[#8DF3F5]">
            Official University Evaluation Reference ({versionLabel})
          </h2>
          <p className="mt-1 text-[11px] font-semibold text-[#2B4E52] dark:text-[#B4F6F8]">
            Separate from COMMERCIA practice test scores. Never confuses practice scores with University marks.
          </p>
          <div className="mt-3 space-y-2">
            {(evalScheme?.courseEvaluationMatrix || []).slice(0, 3).map((row, i) => (
              <div key={i} className="rounded-xl bg-white/85 px-3 py-2 text-xs dark:bg-white/10">
                <div className="font-bold text-[#10122F] dark:text-white">{row.courseType || row.category}</div>
                <div className="text-[#555B70] dark:text-[#D0EBF0]">
                  Internal: <strong>{row.internalTotal}</strong> • External: <strong>{row.externalTotal}</strong> • Total: <strong>{row.totalMarks}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Model Question Papers Explorer */}
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7E859C]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${papers.length} model papers...`}
              className="w-full rounded-xl border border-[#D4D9EC] bg-white py-2 pl-9 pr-3 text-xs font-medium dark:border-white/15 dark:bg-[#0E1348]"
            />
          </div>
          <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
            {filtered.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActivePaper(p)}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  activePaper?.id === p.id
                    ? "border-[#7957F5] bg-[#7957F5]/10"
                    : "border-[#E4E7F2] bg-white hover:border-[#7957F5]/40 dark:border-white/10 dark:bg-[#0E1348]"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold text-[#7957F5]">
                  <span>{p.courseCode || "MODEL PAPER"}</span>
                  <span>PDF p.{p.pdfPageStart}</span>
                </div>
                <div className="mt-1 line-clamp-2 text-xs font-extrabold text-[#10122F] dark:text-white">
                  {p.title}
                </div>
              </button>
            ))}
          </div>
        </aside>

        <section className="rounded-3xl border border-[#E4E7F2] bg-white p-6 dark:border-white/10 dark:bg-[#0E1348]">
          {activePaper ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#ECEFF7] pb-4 dark:border-white/10">
                <div>
                  <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                    Official Model Question Paper — Source PDF pp. {activePaper.pdfPageStart}–{activePaper.pdfPageEnd}
                  </span>
                  <h2 className="mt-2 text-xl font-black text-[#10122F] dark:text-white">
                    {activePaper.courseCode ? `${activePaper.courseCode}: ` : ""}
                    {activePaper.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent("commercia:open-santa", {
                        detail: {
                          prompt: `Provide exam answer-writing tips and key concepts for ${activePaper.courseCode || ""} ${activePaper.title} (Model Question Paper PDF p.${activePaper.pdfPageStart}).`
                        }
                      })
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#7957F5] px-3.5 py-2 text-xs font-bold text-white"
                >
                  <Sparkles className="h-4 w-4" />
                  Ask Exam Mentor
                </button>
              </div>

              {(activePaper.sections || []).length > 0 ? (
                <div className="space-y-4">
                  {activePaper.sections.map((sec, sIdx) => (
                    <div key={sIdx} className="space-y-2 rounded-2xl bg-[#F7F9FF] p-4 dark:bg-[#080B35]">
                      <div className="text-xs font-black uppercase text-[#5C3CD6] dark:text-[#CFC2FF]">
                        {sec.heading} <span className="font-normal text-[#626879]">{sec.instruction}</span>
                      </div>
                      <ol className="space-y-2 text-xs leading-relaxed text-[#1F243B] dark:text-[#E2E6F7]">
                        {sec.questions.map((q) => (
                          <li key={q.no}>
                            <strong>{q.no}.</strong> {q.text}
                          </li>
                        ))}
                      </ol>
                    </div>
                  ))}
                </div>
              ) : (
                <pre className="max-h-[480px] overflow-auto whitespace-pre-wrap rounded-2xl bg-[#F7F9FF] p-4 font-sans text-xs leading-relaxed text-[#1F243B] dark:bg-[#080B35] dark:text-[#E2E6F7]">
                  {activePaper.rawText}
                </pre>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-16 text-center text-sm text-[#7E859C]">
              <FileText className="h-8 w-8" />
              Select a model question paper from the list to inspect its official structure.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
