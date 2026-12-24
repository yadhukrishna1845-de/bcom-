/**
 * Pure RFC 4180 CSV serializer and browser download utility.
 */

export function escapeCsvCell(val) {
  let s = val === null || val === undefined ? "" : String(val);
  // Neutralize spreadsheet formula triggers (=, +, @, tab, CR, or non-numeric leading -)
  const trimmedStart = s.trimStart();
  const isNegativeNumeric = /^-\d+(\.\d+)?$/.test(trimmedStart);
  if (
    trimmedStart.startsWith("=") ||
    trimmedStart.startsWith("+") ||
    trimmedStart.startsWith("@") ||
    s.startsWith("\t") ||
    s.startsWith("\r") ||
    (trimmedStart.startsWith("-") && !isNegativeNumeric)
  ) {
    s = `'${s}`;
  }
  if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildCsvString(headers, rows) {
  const headerLine = headers.map(escapeCsvCell).join(",");
  const bodyLines = rows.map((row) =>
    headers.map((h) => escapeCsvCell(Array.isArray(row) ? row[headers.indexOf(h)] : row[h])).join(",")
  );
  return [headerLine, ...bodyLines].join("\r\n");
}

export function downloadCsvFile(filename, csvContent) {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
