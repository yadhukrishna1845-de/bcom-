import labsData from "../data/labs.json";
import departmentsData from "../data/departments.json";
import rolesData from "../data/roles.json";
import companiesData from "../data/companies.json";

let liveOverrides = null;

export function setSantaPageContext(partial = null) {
  liveOverrides = partial && typeof partial === "object" ? { ...partial } : null;
}

function detectDifficultyFromDom() {
  if (typeof document === "undefined") return "";
  const activeTier = [...document.querySelectorAll("button")].find(
    (b) =>
      b.className?.includes("bg-slate-900") &&
      ["Easy", "Medium", "Hard"].some((t) => b.textContent?.includes(t))
  );
  if (!activeTier) return "";
  if (activeTier.textContent.includes("Hard")) return "hard";
  if (activeTier.textContent.includes("Medium")) return "medium";
  return "easy";
}

function detectActiveExamMode() {
  try {
    const raw = localStorage.getItem("bcom_mock_exam_active_v1");
    if (!raw) return "none";
    const parsed = JSON.parse(raw);
    if (parsed && parsed.status === "in_progress" && parsed.mode === "timed") {
      return "timed";
    }
    if (parsed && parsed.status === "in_progress") return "practice";
    return "none";
  } catch {
    return "none";
  }
}

export function collectSantaContext({ pathname = "/", title = "", hintLevel = 1 } = {}) {
  const path = String(pathname || "/").slice(0, 180);
  const ctx = {
    page: path,
    route: path,
    pageType: "general",
    title: String(title || "COMMERCIA").slice(0, 180),
    hintLevel: Math.min(3, Math.max(1, Number(hintLevel) || 1)),
    examMode: "none"
  };

  if (path === "/") {
    ctx.pageType = "home";
  } else if (path.startsWith("/career-finder")) {
    ctx.pageType = "career-finder";
    ctx.task = "Interactive 15-question Commerce Career Assessment Quiz";
  } else if (path.startsWith("/dashboard")) {
    ctx.pageType = "dashboard";
  } else if (path.startsWith("/syllabus/labs")) {
    ctx.pageType = "practical-labs";
    ctx.task = "Working through 3-tier Key-Locked CUFYUGP 2024 B.Com Practical Labs (Beginner, Intermediate, Advanced)";
  } else if (path.startsWith("/syllabus")) {
    ctx.pageType = "syllabus";
    ctx.task = "Exploring University of Calicut B.Com Honours (CUFYUGP Regulations 2024) syllabus across Semesters I–VIII";
  } else if (path.startsWith("/departments/")) {
    const id = path.split("/departments/")[1]?.split("/")[0];
    const dept = departmentsData.find((d) => d.id === id);
    ctx.pageType = "department";
    if (dept) ctx.task = `Exploring ${dept.name}`;
  } else if (path.startsWith("/roles/")) {
    const id = path.split("/roles/")[1]?.split("/")[0];
    const role = rolesData.find((r) => r.id === id);
    ctx.pageType = "role";
    if (role) ctx.task = `Reviewing role: ${role.title}`;
  } else if (path.startsWith("/companies/compare")) {
    ctx.pageType = "compare";
    ctx.task = "Comparing company financial statements and ratios";
  } else if (path.startsWith("/companies/")) {
    const id = path.split("/companies/")[1]?.split("/")[0];
    const comp = companiesData.find((c) => c.id === id);
    ctx.pageType = "company";
    if (comp) {
      ctx.companyName = `${comp.name} (${comp.sector} — ${comp.statementFormat} format, ${comp.dataStatus})`;
    }
  } else if (path.startsWith("/companies")) {
    ctx.pageType = "company";
    ctx.task = "Browsing 26-Company Financial Library across 6 sectors";
  } else if (path.startsWith("/labs/mock-exam")) {
    ctx.pageType = "lab";
    ctx.labId = "government-mock-exam";
    ctx.labName = "Timed Government Mock Exam Room";
    ctx.examMode = detectActiveExamMode();
  } else if (path.startsWith("/labs/")) {
    const labId = path.split("/labs/")[1]?.split("/")[0];
    const lab = labsData.find((l) => l.id === labId);
    ctx.pageType = "lab";
    ctx.labId = labId || "";
    ctx.labName = lab ? lab.title : labId;
    if (labId === "government-mock-exam") {
      ctx.examMode = detectActiveExamMode();
    }
    const diff = detectDifficultyFromDom();
    if (diff) ctx.difficulty = diff;
    if (lab?.shortDescription) ctx.task = lab.shortDescription.slice(0, 300);
  } else if (path === "/labs") {
    ctx.pageType = "lab";
    ctx.task = "Selecting from 19 B.Com Practical Simulation Labs";
  }

  if (liveOverrides) {
    if (liveOverrides.difficulty) ctx.difficulty = String(liveOverrides.difficulty).slice(0, 30);
    if (liveOverrides.task) ctx.task = String(liveOverrides.task).slice(0, 450);
    if (liveOverrides.studentInputs) ctx.studentInputs = liveOverrides.studentInputs;
  }

  return ctx;
}
