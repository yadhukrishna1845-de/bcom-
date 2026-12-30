import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import { getEnvConfig } from "./config/env.js";
import { createSupabaseClient } from "./config/supabase.js";
import { createDatabase } from "./db/database.js";
import { seedDatabase } from "./db/seed.js";
import { seedSyllabusDatabase } from "./db/syllabusSeeder.js";
import { ingestKnowledgeBase } from "./rag/ingest.js";
import { createAuthService, hashPassword } from "./services/authService.js";
import { createCatalogService } from "./services/catalogService.js";
import { createStudentService } from "./services/studentService.js";
import { createSyllabusService } from "./services/syllabusService.js";
import { createAcademicService } from "./services/academicService.js";
import { createSupabaseSyncService } from "./services/supabaseSyncService.js";
import { createAuthMiddleware } from "./middleware/authMiddleware.js";
import { createChatRateLimiter } from "./middleware/rateLimiter.js";
import { createChatRequestValidator } from "./middleware/requestValidation.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { createHealthRouter } from "./routes/healthRoutes.js";
import { createChatRouter } from "./routes/chatRoutes.js";
import { createAuthRouter } from "./routes/authRoutes.js";
import { createCatalogRouter } from "./routes/catalogRoutes.js";
import { createStudentRouter } from "./routes/studentRoutes.js";
import { createSyllabusRouter } from "./routes/syllabusRoutes.js";
import { createAcademicRouter } from "./routes/academicRoutes.js";
import { createSantaService } from "./services/santaService.js";
import { formatError } from "./utils/responseFormatter.js";

export function createApp({ envOverrides = {}, geminiClientOverride = null, openAiClientOverride = null, dbOverride = null } = {}) {
  const envConfig = getEnvConfig(envOverrides);
  const app = express();

  const effectiveDbPath =
    dbOverride ? null : envOverrides.dbPath ?? (process.env.NODE_ENV === "test" ? ":memory:" : envConfig.dbPath);
  const db = dbOverride || createDatabase(effectiveDbPath);
  seedDatabase(db, { hashPasswordFn: hashPassword });
  seedSyllabusDatabase(db, { hashPasswordFn: hashPassword });
  ingestKnowledgeBase(db);

  const authService = createAuthService({
    db,
    jwtSecret: envConfig.jwtSecret,
    jwtExpiresInSec: envConfig.jwtExpiresInSec
  });
  const catalogService = createCatalogService(db);
  const studentService = createStudentService(db, authService);
  const syllabusService = createSyllabusService(db);
  const academicService = createAcademicService(db, syllabusService);
  const supabaseClient = createSupabaseClient({
    url: envConfig.supabaseUrl,
    serviceRoleKey: envConfig.supabaseServiceRoleKey
  });
  const supabaseSyncService = createSupabaseSyncService(db, supabaseClient);
  const authMiddleware = createAuthMiddleware(authService);

  if (envConfig.nodeEnv === "production") {
    app.set("trust proxy", 1);
  }

  app.use(helmet());
  app.use(compression());

  const allowedOrigins = envConfig.clientOrigin
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  if (process.env.VERCEL_URL) {
    allowedOrigins.push(`https://${process.env.VERCEL_URL}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    allowedOrigins.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        if (
          envConfig.nodeEnv !== "production" &&
          /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
        ) {
          return callback(null, true);
        }
        return callback(new Error("CORS origin disallowed"));
      },
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"]
    })
  );

  app.use(express.json({ limit: "256kb" }));

  const rateLimiter = createChatRateLimiter(envConfig);
  const validator = createChatRequestValidator(envConfig);
  const santaService = createSantaService({ envConfig, geminiClientOverride, openAiClientOverride, db });

  app.use("/api", createHealthRouter({ db, envConfig }));
  app.use("/api", createAuthRouter({ authService, authMiddleware }));
  app.use("/api", createCatalogRouter({ catalogService }));
  app.use("/api", createSyllabusRouter({ syllabusService }));
  app.use("/api", createAcademicRouter({ academicService, syllabusService, authMiddleware, supabaseSyncService }));
  app.use("/api", createStudentRouter({ studentService, authMiddleware }));
  app.use("/api", authMiddleware.optionalAuth, createChatRouter({ rateLimiter, validator, santaService, studentService }));

  app.use("/api/*", (_req, res) => {
    res.status(404).json(formatError("NOT_FOUND", "Endpoint not found."));
  });

  // Optional single-service production static hosting (skipped on Vercel where Edge CDN serves dist/)
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const distDir = path.resolve(__dirname, "../../dist");
  if (!envConfig.isVercel && envConfig.nodeEnv === "production" && fs.existsSync(path.join(distDir, "index.html"))) {
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    app.use((_req, res) => {
      res.status(404).json(formatError("NOT_FOUND", "Endpoint not found."));
    });
  }

  app.use(errorHandler);
  app.locals.db = db;
  return app;
}
