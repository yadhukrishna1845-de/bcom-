import { Router } from "express";
import { getActiveAiProvider, isGeminiConfigured, isOpenAiConfigured } from "../config/env.js";

import { isSupabaseConfigured } from "../config/supabase.js";

export function createHealthRouter({ db, envConfig = null } = {}) {
  const router = Router();
  router.get("/health", (_req, res) => {
    let dbHealthy = false;
    let counts = null;
    if (db) {
      try {
        counts = {
          departments: db.prepare("SELECT COUNT(*) AS cnt FROM departments").get().cnt,
          roles: db.prepare("SELECT COUNT(*) AS cnt FROM roles").get().cnt,
          labs: db.prepare("SELECT COUNT(*) AS cnt FROM labs").get().cnt,
          companies: db.prepare("SELECT COUNT(*) AS cnt FROM companies").get().cnt
        };
        dbHealthy = true;
      } catch {
        dbHealthy = false;
      }
    }

    const activeAi = envConfig
      ? getActiveAiProvider(envConfig)
      : { provider: "none", model: "gemini-3.5-flash-lite", configured: false };
    const geminiConfigured = envConfig ? isGeminiConfigured(envConfig) : false;
    const openaiConfigured = envConfig ? isOpenAiConfigured(envConfig) : false;

    res.status(200).json({
      success: true,
      status: "healthy",
      service: "SANTA AI",
      platform: "COMMERCIA Full-Stack API",
      aiConfigured: activeAi.configured,
      aiProvider: activeAi.provider,
      aiModel: activeAi.model,
      openaiConfigured,
      geminiConfigured,
      geminiModel: envConfig?.geminiModel || "gemini-3.5-flash-lite",
      database: db ? (dbHealthy ? "connected" : "error") : "none",
      supabaseConfigured: envConfig ? isSupabaseConfigured(envConfig) : false,
      databaseMode: envConfig && isSupabaseConfigured(envConfig) ? "sqlite+supabase" : "sqlite",
      catalog: counts
    });
  });
  return router;
}
