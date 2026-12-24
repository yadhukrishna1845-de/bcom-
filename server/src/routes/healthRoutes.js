import { Router } from "express";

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

    const geminiConfigured = envConfig
      ? Boolean(envConfig.geminiApiKey && envConfig.geminiApiKey !== "your_gemini_api_key")
      : false;

    res.status(200).json({
      success: true,
      status: "healthy",
      service: "SANTA AI",
      platform: "COMMERCIA Full-Stack API",
      geminiConfigured,
      geminiModel: envConfig?.geminiModel || "gemini-2.5-flash",
      database: db ? (dbHealthy ? "connected" : "error") : "none",
      catalog: counts
    });
  });
  return router;
}
