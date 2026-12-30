import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";
import { createSupabaseClient, isSupabaseConfigured } from "../src/config/supabase.js";

test("Supabase helper detects placeholder vs real config and batches merge-duplicate upserts safely", async () => {
  assert.equal(isSupabaseConfigured({}), false);
  assert.equal(
    isSupabaseConfigured({
      supabaseUrl: "https://your-project-ref.supabase.co",
      supabaseServiceRoleKey: "your_supabase_service_role_key"
    }),
    false
  );
  assert.equal(
    isSupabaseConfigured({
      supabaseUrl: "https://demo123.supabase.co",
      supabaseServiceRoleKey: "eyJtest-service-key"
    }),
    true
  );

  const calls = [];
  const fakeFetch = async (url, opts) => {
    calls.push({ url, opts });
    return new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } });
  };

  const client = createSupabaseClient({
    url: "https://demo123.supabase.co/",
    serviceRoleKey: "eyJtest-service-key",
    fetchImpl: fakeFetch
  });
  const ping = await client.ping();
  assert.equal(ping.reachable, true);
  assert.equal(calls[0].url, "https://demo123.supabase.co/rest/v1/syllabus_versions?select=code&limit=1");
  assert.equal(calls[0].opts.headers.apikey, "eyJtest-service-key");

  const up = await client.upsertRows("syllabus_courses", [{ id: "1" }, { id: "2" }, { id: "3" }], {
    onConflict: "id",
    batchSize: 2
  });
  assert.equal(up.upserted, 3);
  assert.equal(calls.length, 3); // 1 ping + 2 batches
  assert.match(calls[1].opts.headers.Prefer, /resolution=merge-duplicates/);
});

test("Health and Admin Supabase endpoints report status cleanly and enforce admin-only RBAC", async () => {
  const app = createApp({ envOverrides: { nodeEnv: "test", dbPath: ":memory:" } });
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    const health = await (await fetch(`${baseUrl}/api/health`)).json();
    assert.equal(health.supabaseConfigured, false);
    assert.equal(health.databaseMode, "sqlite");

    // Login as student, faculty, admin
    const login = async (email, password) =>
      (
        await fetch(`${baseUrl}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password })
        })
      ).json();

    const stu = await login("student@commercia.edu", "Commercia@123");
    const fac = await login("faculty", "fac123");
    const adm = await login("admin", "admin123");

    const stuStatus = await fetch(`${baseUrl}/api/admin/supabase/status`, {
      headers: { Authorization: `Bearer ${stu.token}` }
    });
    assert.equal(stuStatus.status, 403);

    const facStatus = await fetch(`${baseUrl}/api/admin/supabase/status`, {
      headers: { Authorization: `Bearer ${fac.token}` }
    });
    assert.equal(facStatus.status, 403);

    const admStatusRes = await fetch(`${baseUrl}/api/admin/supabase/status`, {
      headers: { Authorization: `Bearer ${adm.token}` }
    });
    assert.equal(admStatusRes.status, 200);
    const admStatus = await admStatusRes.json();
    assert.equal(admStatus.supabase.configured, false);

    const syncRes = await fetch(`${baseUrl}/api/admin/supabase/sync`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adm.token}` }
    });
    assert.equal(syncRes.status, 503);
  } finally {
    server.close();
  }
});
