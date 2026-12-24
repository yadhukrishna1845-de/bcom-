import { getEnvConfig } from "../config/env.js";
import { createDatabase } from "../db/database.js";
import { ingestKnowledgeBase } from "./ingest.js";

const envConfig = getEnvConfig();
const db = createDatabase(envConfig.dbPath);
const result = ingestKnowledgeBase(db, { force: true });

console.log(
  `[SANTA RAG] Ingestion complete: ${result.indexedCount} chunks indexed into ${envConfig.dbPath}`
);
db.close();
