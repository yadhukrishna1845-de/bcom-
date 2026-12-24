import fs from "node:fs";
import path from "node:path";

/**
 * Tiny helper to read a page slice from server/data/syllabus/_raw/<version>/pages.jsonl
 * Usage: node server/scripts/readRawPages.mjs 2024-25 6 15
 */
const [, , version, startArg, endArg, mode] = process.argv;
if (!version || !startArg) {
  console.error("Usage: node server/scripts/readRawPages.mjs <version> <start> [end] [summary]");
  process.exit(1);
}
const start = Number(startArg);
const end = Number(endArg || startArg);
const file = path.resolve("server/data/syllabus/_raw", version, "pages.jsonl");
const lines = fs.readFileSync(file, "utf8").split("\n").filter(Boolean);

for (const line of lines) {
  const row = JSON.parse(line);
  if (row.page < start || row.page > end) continue;
  if (mode === "summary") {
    const first = row.text.split("\n").slice(0, 3).join(" | ").slice(0, 160);
    console.log(`p.${row.page} (${row.charCount}c): ${first}`);
  } else {
    console.log(`\n=== [${version}] PDF PAGE ${row.page} (${row.charCount} chars) ===`);
    console.log(row.text);
  }
}
