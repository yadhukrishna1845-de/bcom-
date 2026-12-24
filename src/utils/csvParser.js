/**
 * Pure safe in-browser CSV parser with schema, missing-value, numeric, and duplicate row checks.
 */

export function parseCsvSafe(rawText, { maxBytes = 1024 * 512 } = {}) {
  if (typeof rawText !== "string" || !rawText.trim()) {
    return { valid: false, error: "CSV input is empty." };
  }
  if (rawText.length > maxBytes) {
    return { valid: false, error: `CSV exceeds browser safety limit (${Math.round(maxBytes / 1024)} KB).` };
  }

  const lines = rawText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    return { valid: false, error: "CSV must include a header row and at least one data row." };
  }

  const splitCsvRow = (line) => {
    const cells = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        cells.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    cells.push(cur.trim());
    return cells;
  };

  const columns = splitCsvRow(lines[0]).map((h, i) => h || `Column_${i + 1}`);
  const rows = [];
  let missingValuesCount = 0;
  const seenSerialized = new Set();
  let duplicateRowsCount = 0;

  for (let r = 1; r < lines.length; r++) {
    const vals = splitCsvRow(lines[r]);
    const rowObj = {};
    columns.forEach((col, cIdx) => {
      const cell = vals[cIdx] ?? "";
      if (cell === "") {
        missingValuesCount += 1;
        rowObj[col] = "";
      } else {
        const asNum = Number(cell.replace(/,/g, ""));
        rowObj[col] = cell !== "" && Number.isFinite(asNum) && !isNaN(parseFloat(cell)) && /^-?[\d,]+(\.\d+)?$/.test(cell)
          ? asNum
          : cell;
      }
    });
    const sig = JSON.stringify(rowObj);
    if (seenSerialized.has(sig)) duplicateRowsCount += 1;
    else seenSerialized.add(sig);
    rows.push(rowObj);
  }

  const numericColumns = columns.filter((col) =>
    rows.some((row) => typeof row[col] === "number" && Number.isFinite(row[col]))
  );
  const categoricalColumns = columns.filter((col) => !numericColumns.includes(col));

  return {
    valid: true,
    error: null,
    columns,
    numericColumns,
    categoricalColumns,
    rows,
    rowCount: rows.length,
    missingValuesCount,
    duplicateRowsCount
  };
}
