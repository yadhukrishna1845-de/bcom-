import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";
import { createRagRetriever } from "../src/rag/retriever.js";

function startTestServer() {
  const app = createApp({ envOverrides: { nodeEnv: "test", dbPath: ":memory:" } });
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, app, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function reqJson(baseUrl, path, { method = "GET", body = null, token = "" } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json();
  return { status: res.status, data };
}

test("Syllabus Ecosystem: dual versions, strict isolation, academic profile, labs, assessments, assignments, RBAC, and RAG isolation", async () => {
  const { server, app, baseUrl } = await startTestServer();
  try {
    // 1. Both versions seeded separately
    const vRes = await reqJson(baseUrl, "/api/syllabus/versions");
    assert.equal(vRes.status, 200);
    assert.equal(vRes.data.versions.length, 2);
    const v24 = vRes.data.versions.find((v) => v.versionLabel === "2024-25");
    const v26 = vRes.data.versions.find((v) => v.versionLabel === "2026-27");
    assert.equal(v24.courseCount, 123);
    assert.equal(v26.courseCount, 131);
    assert.equal(v24.modelPaperCount, 31);
    assert.equal(v26.modelPaperCount, 30);

    // 2. Strict course isolation (Minor Group F ONLY in 2026-27)
    const f24 = await reqJson(baseUrl, "/api/syllabus/2024-25/courses/COM1MN111");
    assert.equal(f24.status, 404);
    const f26 = await reqJson(baseUrl, "/api/syllabus/2026-27/courses/COM1MN111");
    assert.equal(f26.status, 200);
    assert.match(f26.data.course.officialCourseTitle, /Foundations of Business/i);

    // 3. Admission mapping flags 2026-27 for admin verification
    const mapRes = await reqJson(baseUrl, "/api/syllabus/admission-mappings");
    assert.equal(mapRes.status, 200);
    const m26 = mapRes.data.mappings.find((m) => m.admissionYear === "2026-27");
    assert.equal(m26.isVerified, false);

    // 4. Login as student, faculty, admin
    const sLogin = await reqJson(baseUrl, "/api/auth/login", {
      method: "POST",
      body: { email: "student@commercia.edu", password: "Commercia@123" }
    });
    assert.equal(sLogin.status, 200);
    const sToken = sLogin.data.token;

    const fLogin = await reqJson(baseUrl, "/api/auth/login", {
      method: "POST",
      body: { email: "faculty@commercia.edu", password: "Faculty@123" }
    });
    assert.equal(fLogin.status, 200);
    const fToken = fLogin.data.token;

    const aLogin = await reqJson(baseUrl, "/api/auth/login", {
      method: "POST",
      body: { email: "admin@commercia.edu", password: "Admin@123" }
    });
    assert.equal(aLogin.status, 200);
    const aToken = aLogin.data.token;

    // 5. Academic profile auto-resolves admission batch -> syllabus version
    const pUpd = await reqJson(baseUrl, "/api/academic/profile", {
      method: "PATCH",
      token: sToken,
      body: { admissionYear: "2024-25", semester: 2, learningLanguage: "en_ml", explanationMode: "exam_prep" }
    });
    assert.equal(pUpd.status, 200);
    assert.equal(pUpd.data.profile.syllabusVersionCode, "uoc-bcom-hons-2024-25");

    // 6. Save lesson progress, lab attempt, assessment & verify summary
    const les = await reqJson(baseUrl, "/api/academic/lessons/progress", {
      method: "POST",
      token: sToken,
      body: { versionCode: "2024-25", courseCode: "COM2CJ101", moduleNo: "I", topicKey: "u1_t1", status: "completed" }
    });
    assert.equal(les.status, 200);

    const lab = await reqJson(baseUrl, "/api/academic/labs/attempts", {
      method: "POST",
      token: sToken,
      body: {
        versionCode: "2024-25",
        labId: "lab-financial-accounting",
        courseCode: "COM2CJ101",
        difficulty: "easy",
        score: 100,
        passed: true
      }
    });
    assert.equal(lab.status, 201);

    const assess = await reqJson(baseUrl, "/api/academic/assessments", {
      method: "POST",
      token: sToken,
      body: {
        versionCode: "2024-25",
        assessmentType: "topic_test",
        courseCode: "COM2CJ101",
        title: "COM2CJ101 Quick Test",
        totalMarks: 5,
        marksObtained: 4,
        correctCount: 4,
        incorrectCount: 1
      }
    });
    assert.equal(assess.status, 201);

    const sum = await reqJson(baseUrl, "/api/academic/summary", { token: sToken });
    assert.equal(sum.status, 200);
    assert.equal(sum.data.summary.theoryStats.completed, 1);
    assert.equal(sum.data.summary.practicalStats.completed, 1);
    assert.equal(sum.data.summary.assessmentStats.averagePercentage, 80);

    // 7. RBAC enforcement
    const stuFac = await reqJson(baseUrl, "/api/faculty/overview", { token: sToken });
    assert.equal(stuFac.status, 403);
    const stuAdm = await reqJson(baseUrl, "/api/admin/overview", { token: sToken });
    assert.equal(stuAdm.status, 403);
    const facFac = await reqJson(baseUrl, "/api/faculty/overview", { token: fToken });
    assert.equal(facFac.status, 200);
    const facAdm = await reqJson(baseUrl, "/api/admin/overview", { token: fToken });
    assert.equal(facAdm.status, 403);
    const admAdm = await reqJson(baseUrl, "/api/admin/overview", { token: aToken });
    assert.equal(admAdm.status, 200);

    // 7b. Individual student progress drill-down strictly restricted to faculty & admin
    const studentId = sLogin.data.user.id;
    const guestStu = await reqJson(baseUrl, `/api/faculty/students/${studentId}`);
    assert.equal(guestStu.status, 401);
    const stuStu = await reqJson(baseUrl, `/api/faculty/students/${studentId}`, { token: sToken });
    assert.equal(stuStu.status, 403);
    const facStu = await reqJson(baseUrl, `/api/faculty/students/${studentId}`, { token: fToken });
    assert.equal(facStu.status, 200);
    assert.equal(facStu.data.report.student.email, "student@commercia.edu");
    assert.equal("password_hash" in facStu.data.report.student, false);
    assert.equal(facStu.data.report.stats.theoryStats.completed, 1);
    assert.equal(facStu.data.report.stats.practicalStats.completed, 1);
    assert.equal(facStu.data.report.stats.assessmentStats.averagePercentage, 80);
    const admStu = await reqJson(baseUrl, `/api/faculty/students/${studentId}`, { token: aToken });
    assert.equal(admStu.status, 200);
    assert.equal(admStu.data.report.lessons.length, 1);

    // 8. Admin verifies 2026-27 mapping
    const verUpd = await reqJson(baseUrl, "/api/admin/admission-mappings", {
      method: "PUT",
      token: aToken,
      body: {
        admissionYear: "2026-27",
        syllabusVersionCode: "uoc-bcom-hons-2026-27",
        isVerified: true,
        flaggedNote: "Confirmed by academic admin."
      }
    });
    assert.equal(verUpd.status, 200);
    assert.equal(verUpd.data.mappings.find((m) => m.admissionYear === "2026-27").isVerified, true);

    // 9. RAG version isolation test
    const retriever = createRagRetriever(app.locals.db);
    const r24 = retriever.retrieve("COM1MN111 Foundations of Business and Management", {
      context: { syllabusVersion: "2024-25" },
      topK: 5
    });
    assert.equal(r24.chunks.some((c) => c.module === "syllabus-2026-27"), false);
    const r26 = retriever.retrieve("COM1MN111 Foundations of Business and Management", {
      context: { syllabusVersion: "2026-27" },
      topK: 5
    });
    assert.equal(r26.chunks.some((c) => c.sourceId.includes("SYL-2026-27-COM1MN111")), true);
  } finally {
    server.close();
  }
});
