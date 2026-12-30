/**
 * Standalone CLI to migrate COMMERCIA's SQLite database to Supabase PostgreSQL.
 * Prerequisites:
 *   1. Run server/supabase/schema.sql inside Supabase SQL Editor.
 *   2. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server/.env.
 * Run:
 *   npm --prefix server run migrate:supabase
 */

import { getEnvConfig } from "../src/config/env.js";
import { createDatabase } from "../src/db/database.js";
import { seedDatabase } from "../src/db/seed.js";
import { seedSyllabusDatabase } from "../src/db/syllabusSeeder.js";
import { hashPassword } from "../src/services/authService.js";
import { ingestKnowledgeBase } from "../src/rag/ingest.js";
import { createSupabaseClient } from "../src/config/supabase.js";
import { createSupabaseSyncService } from "../src/services/supabaseSyncService.js";

const cfg = getEnvConfig();
const supabase = createSupabaseClient({
  url: cfg.supabaseUrl,
  serviceRoleKey: cfg.supabaseServiceRoleKey
});

if (!supabase.configured) {
  console.error(
    "ERROR: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in server/.env before running migrate:supabase."
  );
  process.exit(1);
}

const db = createDatabase(cfg.dbPath);
seedDatabase(db, { hashPasswordFn: hashPassword });
seedSyllabusDatabase(db, { hashPasswordFn: hashPassword });
ingestKnowledgeBase(db);

const syncService = createSupabaseSyncService(db, supabase);
const result = await syncService.syncAllToSupabase();
console.log("Supabase migration complete:", JSON.stringify(result, null, 2));
