# Syllabus Data Structure — University of Calicut B.Com Honours

All syllabus data is version-isolated and stored separately from application code.

## Source Documents & Admission Batch Mapping
| Syllabus Version Code | Source PDF | University Order | Applicable Admission Batches | Primary |
|---|---|---|---|---|
| `uoc-bcom-hons-2024-25` | `docs/2025-03-10 14_41_05_syl2198.pdf` (438 pp) | `U.O.No. 3843/2025/Admn` (07.03.2025) | `2024-25`, `2025-26` | No |
| `uoc-bcom-hons-2026-27` | `docs/2026-05-05 12_02_48_syl2538.pdf` (459 pp) | `U.O.No. 6775/2026/Admn` (02.05.2026) | `2026-27` onwards | Yes |

## Directory Layout
```text
server/data/syllabus/
  _raw/                          # Git-ignored page-by-page extraction dumps (read-only)
    2024-25/{index.json, pages.jsonl}
    2026-27/{index.json, pages.jsonl}
  2024-25/
    manifest.json                # Source PDF metadata, SHA-256, order details
    structure.json               # Pathways 1-5, Sem 1-8 matrix, electives, minors A-E + F (voc), MDC/SEC/VAC
    evaluation_scheme.json       # Internal/external split, question patterns, 10-pt grading, SGPA/CGPA
    guidelines.json              # Internship (COM6CJ349), Optional Project (COM8CJ449), Research Project (COM8CJ499)
    verification_report.json     # Official PDF anomalies & manual review flags
    courses/                     # (Stage 2C) Course-level modules, units, topics, COs, references
  2026-27/
    manifest.json
    structure.json               # Pathways 1-5, Sem 1-8 matrix, electives, minors A-F + G (voc), MDC/SEC/VAC
    evaluation_scheme.json
    guidelines.json
    verification_report.json
    courses/                     # (Stage 2C)
```

## Key Verified Curriculum Differences (`2024-25` vs `2026-27`)
1. **New Minor Group in `2026-27`:** Group `F` — *Business and Financial Studies* (`F1: Business Studies` `COM1MN111`–`COM8MN311`, `F2: Accounting and Finance` `COM1MN112`–`COM8MN312`).
2. **Vocational Minor Re-lettered:** Tourism Management is Group `F` (`F1`, `F2`) in `2024-25` and Group `G` (`G1`, `G2`) in `2026-27`.
3. **Minor Eligibility Header:** `2024-25` states *"For students from all disciplines, including Commerce."* whereas `2026-27` states *"For students from all disciplines other than the major discipline."*
4. **University Order Updates:** `2026-27` supersedes `U.O.No. 13138/2025/Admn` and revises Major Courses and SEC (exact module-level diffs to be extracted in Stage 2C).

## Rules
- Never merge `2024-25` and `2026-27` JSON files.
- Never silently correct official PDF anomalies; preserve verbatim titles and record flags in `verification_report.json`.
- Validate every stage via Node scripts (`server/scripts/validateStage2B.mjs`).
