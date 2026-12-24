import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";

function startEphemeral(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test("Full-Stack Catalog API & DB seeding serve departments, roles, labs, companies, and search", async () => {
  const app = createApp({ envOverrides: { dbPath: ":memory:" } });
  const { server, baseUrl } = await startEphemeral(app);
  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    const health = await healthRes.json();
    assert.equal(healthRes.status, 200);
    assert.equal(health.database, "connected");
    assert.equal(health.catalog.labs, 19);
    assert.equal(health.catalog.companies, 26);

    const searchRes = await fetch(`${baseUrl}/api/catalog/search?q=Financial`);
    const searchBody = await searchRes.json();
    assert.equal(searchRes.status, 200);
    assert.ok(searchBody.count > 0);

    const sbiRes = await fetch(`${baseUrl}/api/catalog/companies/sbi`);
    const sbiBody = await sbiRes.json();
    assert.equal(sbiRes.status, 200);
    assert.equal(sbiBody.company.id, "sbi");
    assert.ok(sbiBody.financials.consolidated);
  } finally {
    server.close();
  }
});

test("Auth API registers, logs in, protects private routes, and persists student progress in SQLite", async () => {
  const app = createApp({ envOverrides: { dbPath: ":memory:" } });
  const { server, baseUrl } = await startEphemeral(app);
  try {
    // Reject unauthenticated student access
    const unauth = await fetch(`${baseUrl}/api/student/state`);
    assert.equal(unauth.status, 401);

    // Demo account works immediately
    const demoLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "student@commercia.edu", password: "Commercia@123" })
    });
    const demoBody = await demoLogin.json();
    assert.equal(demoLogin.status, 200);
    assert.equal(demoBody.user.email, "student@commercia.edu");
    assert.ok(demoBody.token);

    // Register a new user
    const reg = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName: "Aarav Sharma",
        email: "aarav@college.edu",
        password: "Password@2026",
        primaryTrack: "Banking & Insurance"
      })
    });
    const regBody = await reg.json();
    assert.equal(reg.status, 201);
    const token = regBody.token;
    assert.equal(regBody.user.displayName, "Aarav Sharma");

    // Duplicate registration returns 409
    const dup = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName: "Aarav Duplicate",
        email: "aarav@college.edu",
        password: "Password@2026"
      })
    });
    assert.equal(dup.status, 409);

    const authHeaders = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    };

    // Toggle saved role
    const saveRoleRes = await fetch(`${baseUrl}/api/student/saved-roles/financial-analyst/toggle`, {
      method: "POST",
      headers: authHeaders
    });
    const saveRoleBody = await saveRoleRes.json();
    assert.equal(saveRoleRes.status, 200);
    assert.deepEqual(saveRoleBody.savedRoleIds, ["financial-analyst"]);

    // Submit lab attempt
    const labRes = await fetch(`${baseUrl}/api/student/labs/accounting-journal-ledger/attempts`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({
        labName: "Journal & T-Ledger Simulator",
        difficulty: "easy",
        score: 92,
        accuracy: 92,
        hintsUsed: 0,
        timeTakenSec: 84,
        deptId: "accounting"
      })
    });
    const labBody = await labRes.json();
    assert.equal(labRes.status, 201);
    assert.equal(labBody.labScores["accounting-journal-ledger"].best, 92);

    // Hydrate full state cleanly from SQLite
    const stateRes = await fetch(`${baseUrl}/api/student/state`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const stateBody = await stateRes.json();
    assert.equal(stateRes.status, 200);
    assert.deepEqual(stateBody.state.savedRoleIds, ["financial-analyst"]);
    assert.equal(stateBody.state.labScores["accounting-journal-ledger"].best, 92);
    assert.ok(stateBody.state.dashboardData.activities.length >= 2);

    // Reset all wipes user data cleanly
    const resetRes = await fetch(`${baseUrl}/api/student/reset`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ mode: "all" })
    });
    const resetBody = await resetRes.json();
    assert.equal(resetRes.status, 200);
    assert.deepEqual(resetBody.state.savedRoleIds, []);
    assert.deepEqual(resetBody.state.labScores, {});
  } finally {
    server.close();
  }
});
