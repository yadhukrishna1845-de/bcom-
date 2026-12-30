/**
 * Zero-dependency server-side Supabase PostgREST client for COMMERCIA 4.0.
 * Uses SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY strictly on the backend.
 * Never logs or exposes API keys.
 */

export function isSupabaseConfigured(envConfig = {}) {
  const url = String(envConfig.supabaseUrl || "").trim();
  const key = String(envConfig.supabaseServiceRoleKey || "").trim();
  if (!url || !key) return false;
  if (url.includes("your-project-ref") || key.includes("your_supabase_")) return false;
  return /^https?:\/\/.+/.test(url);
}

export function createSupabaseClient({ url, serviceRoleKey, fetchImpl = globalThis.fetch } = {}) {
  const cleanUrl = String(url || "").trim().replace(/\/+$/, "");
  const cleanKey = String(serviceRoleKey || "").trim();
  const configured = isSupabaseConfigured({ supabaseUrl: cleanUrl, supabaseServiceRoleKey: cleanKey });

  function buildHeaders(extra = {}) {
    return {
      apikey: cleanKey,
      Authorization: `Bearer ${cleanKey}`,
      "Content-Type": "application/json",
      ...extra
    };
  }

  async function request(path, { method = "GET", body = undefined, headers = {}, timeoutMs = 15000 } = {}) {
    if (!configured) {
      throw new Error("Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server/.env.");
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchImpl(`${cleanUrl}/rest/v1/${path}`, {
        method,
        headers: buildHeaders(headers),
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal
      });
      const text = await res.text();
      let data = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = text;
      }
      if (!res.ok) {
        const msg =
          typeof data === "object" && data?.message
            ? data.message
            : `Supabase REST request failed (${res.status})`;
        const err = new Error(msg);
        err.status = res.status;
        err.code = "SUPABASE_ERROR";
        throw err;
      }
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    configured,
    urlHost: configured ? cleanUrl.replace(/^https?:\/\//, "").split("/")[0] : null,

    async ping() {
      if (!configured) {
        return { configured: false, reachable: false, status: "not_configured" };
      }
      try {
        await request("syllabus_versions?select=code&limit=1", { timeoutMs: 8000 });
        return { configured: true, reachable: true, status: "connected" };
      } catch (err) {
        return {
          configured: true,
          reachable: false,
          status: "error",
          error: err.message || "Unable to reach Supabase table syllabus_versions."
        };
      }
    },

    async selectRows(table, query = "select=*") {
      return request(`${table}?${query}`, { method: "GET" });
    },

    async upsertRows(table, rows, { onConflict = "", batchSize = 50 } = {}) {
      if (!Array.isArray(rows) || rows.length === 0) return { upserted: 0 };
      const qs = onConflict ? `?on_conflict=${encodeURIComponent(onConflict)}` : "";
      let upserted = 0;
      for (let i = 0; i < rows.length; i += batchSize) {
        const chunk = rows.slice(i, i + batchSize);
        await request(`${table}${qs}`, {
          method: "POST",
          body: chunk,
          headers: { Prefer: "resolution=merge-duplicates,return=minimal" }
        });
        upserted += chunk.length;
      }
      return { upserted };
    }
  };
}
