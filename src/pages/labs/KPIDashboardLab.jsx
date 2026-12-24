import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { Download, Printer, Upload } from "lucide-react";
import LabShell from "../../components/labs/LabShell";
import ValidationMessage from "../../components/labs/ValidationMessage";
import kpiSamples from "../../data/kpiSampleDatasets.json";
import { parseCsvSafe } from "../../utils/csvParser";
import { computeKpiAggregation, groupRowsForChart } from "../../utils/kpiCalculations";
import { buildCsvString, downloadCsvFile } from "../../utils/csvExport";
import { downloadTextPdf } from "../../utils/pdfExport";
import { computeLabScore } from "../../utils/labScoring";

const PALETTE = ["#7957F5", "#15D4D9", "#7BF2C0", "#D92BEA", "#F4EC00", "#F04450"];

export default function KPIDashboardLab({ lab }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [datasetId, setDatasetId] = useState(kpiSamples.datasets[0].id);
  const [customParsed, setCustomParsed] = useState(null);
  const [csvErr, setCsvErr] = useState("");

  const activeDataset = useMemo(() => {
    if (customParsed) {
      return {
        id: "custom-csv",
        name: "Uploaded Custom CSV Dataset",
        columns: customParsed.columns,
        rows: customParsed.rows,
        missingValuesCount: customParsed.missingValuesCount,
        duplicateRowsCount: customParsed.duplicateRowsCount
      };
    }
    const preset = kpiSamples.datasets.find((d) => d.id === datasetId) || kpiSamples.datasets[0];
    return { ...preset, missingValuesCount: 0, duplicateRowsCount: 0 };
  }, [datasetId, customParsed]);

  const numericCols = useMemo(
    () =>
      activeDataset.columns.filter((c) =>
        activeDataset.rows.some((r) => typeof r[c] === "number" && Number.isFinite(r[c]))
      ),
    [activeDataset]
  );
  const categoryCols = useMemo(
    () => activeDataset.columns.filter((c) => !numericCols.includes(c)),
    [activeDataset, numericCols]
  );

  const [valueCol, setValueCol] = useState("Sales");
  const [groupCol, setGroupCol] = useState("Region");
  const [aggregation, setAggregation] = useState("sum");
  const [chartType, setChartType] = useState("bar");
  const [filterCol, setFilterCol] = useState("");
  const [filterVal, setFilterVal] = useState("ALL");
  const [studentKpiAnswer, setStudentKpiAnswer] = useState("");
  const [err, setErr] = useState("");

  const safeValueCol = numericCols.includes(valueCol) ? valueCol : numericCols[0] || "";
  const safeGroupCol = categoryCols.includes(groupCol) ? groupCol : categoryCols[0] || "";

  const filterValues = useMemo(() => {
    if (!filterCol) return [];
    return [...new Set(activeDataset.rows.map((r) => String(r[filterCol] || "")).filter(Boolean))];
  }, [activeDataset, filterCol]);

  const filteredRows = useMemo(() => {
    if (!filterCol || filterVal === "ALL") return activeDataset.rows;
    return activeDataset.rows.filter((r) => String(r[filterCol]) === filterVal);
  }, [activeDataset, filterCol, filterVal]);

  const primaryKpi = useMemo(
    () => computeKpiAggregation(filteredRows, safeValueCol, aggregation),
    [filteredRows, safeValueCol, aggregation]
  );
  const chartData = useMemo(
    () => groupRowsForChart(filteredRows, safeGroupCol, safeValueCol, aggregation),
    [filteredRows, safeGroupCol, safeValueCol, aggregation]
  );

  const handleFileUpload = (e) => {
    setCsvErr("");
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setCsvErr("Please upload a valid .csv file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const parsed = parseCsvSafe(String(ev.target?.result || ""));
      if (!parsed.valid) {
        setCsvErr(parsed.error);
        return;
      }
      setCustomParsed(parsed);
      setFilterCol("");
      setFilterVal("ALL");
    };
    reader.readAsText(file);
  };

  const handleExportCsv = () => {
    const csvStr = buildCsvString(activeDataset.columns, filteredRows);
    downloadCsvFile(`${activeDataset.id}_filtered.csv`, csvStr);
  };

  const handleExportPdf = () => {
    downloadTextPdf(`${activeDataset.id}_KPI_Report.pdf`, `KPI Dashboard Report — ${activeDataset.name}`, [
      {
        heading: "Summary Metrics",
        lines: [
          `Metric: ${aggregation.toUpperCase()} of ${safeValueCol} = ${primaryKpi.value}`,
          `Rows Included: ${filteredRows.length} | Missing Cells: ${activeDataset.missingValuesCount} | Duplicate Rows: ${activeDataset.duplicateRowsCount}`,
          ...chartData.map((d) => `${d.name}: ${d.value}`)
        ]
      }
    ]);
  };

  const handleSubmit = (hintsUsed, onSubmitAttempt) => {
    setErr("");
    if (!primaryKpi.valid) {
      setErr(primaryKpi.error);
      return;
    }
    const ans = Number(studentKpiAnswer);
    if (!studentKpiAnswer || !Number.isFinite(ans)) {
      setErr(`Enter the computed ${aggregation.toUpperCase()} value for "${safeValueCol}" before submitting.`);
      return;
    }
    const ok = Math.abs(ans - primaryKpi.value) <= Math.max(1, primaryKpi.value * 0.01);
    const scored = computeLabScore({ earnedPoints: ok ? 100 : 35, maxPoints: 100, hintsUsed });
    onSubmitAttempt(
      scored,
      ok
        ? `Verified ${aggregation.toUpperCase()}(${safeValueCol}) = ${primaryKpi.value.toLocaleString("en-IN")} across ${filteredRows.length} rows.`
        : `Submitted ${ans.toLocaleString("en-IN")} vs actual ${primaryKpi.value.toLocaleString("en-IN")}.`
    );
  };

  const handleReset = () => {
    setCustomParsed(null);
    setDatasetId(kpiSamples.datasets[0].id);
    setFilterCol("");
    setFilterVal("ALL");
    setStudentKpiAnswer("");
    setErr("");
    setCsvErr("");
  };

  return (
    <LabShell
      lab={lab}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      onResetWorkspace={handleReset}
      disclaimer="All CSV uploads are parsed locally inside your browser; no files leave your device. Sample datasets use fictional values."
      instructions={[
        "Choose a preset dataset or upload your own .csv file cleanly.",
        "Configure KPI column, aggregation (Sum/Avg/Count/Min/Max), group-by column, and chart type.",
        "Confirm the live KPI figure below and export CSV or PDF reports."
      ]}
    >
      {({ hintsUsed, onSubmitAttempt }) => (
        <div className="space-y-4">
          <div className="corp-card p-5 space-y-3 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="kpi-ds" className="mb-1 block font-bold">Load Sample Dataset</label>
                <select
                  id="kpi-ds"
                  value={customParsed ? "custom" : datasetId}
                  onChange={(e) => {
                    setCustomParsed(null);
                    setDatasetId(e.target.value);
                    setFilterCol("");
                    setFilterVal("ALL");
                  }}
                  className="w-full rounded-xl border px-3 py-2 dark:border-white/15 dark:bg-[#080B35]"
                >
                  {kpiSamples.datasets.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="kpi-csv-upload" className="mb-1 block font-bold">Or Upload Custom .CSV (Local Browser Only)</label>
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-teal-500/60 bg-teal-50/40 px-3 py-2 font-semibold text-teal-800 dark:bg-teal-950/20 dark:text-[#15D4D9]">
                  <Upload className="h-4 w-4" />
                  <span>Select CSV File</span>
                  <input id="kpi-csv-upload" type="file" accept=".csv" onChange={handleFileUpload} className="sr-only" />
                </label>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-4">
              <div>
                <label htmlFor="kpi-val-col" className="mb-1 block font-bold">Numeric Metric Column</label>
                <select id="kpi-val-col" value={safeValueCol} onChange={(e) => setValueCol(e.target.value)} className="w-full rounded-xl border px-2.5 py-2 dark:border-white/15 dark:bg-[#080B35]">
                  {numericCols.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="kpi-agg" className="mb-1 block font-bold">Aggregation</label>
                <select id="kpi-agg" value={aggregation} onChange={(e) => setAggregation(e.target.value)} className="w-full rounded-xl border px-2.5 py-2 dark:border-white/15 dark:bg-[#080B35]">
                  <option value="sum">Sum</option>
                  <option value="avg">Average</option>
                  <option value="count">Count</option>
                  <option value="min">Minimum</option>
                  <option value="max">Maximum</option>
                </select>
              </div>
              <div>
                <label htmlFor="kpi-grp" className="mb-1 block font-bold">Group Chart By</label>
                <select id="kpi-grp" value={safeGroupCol} onChange={(e) => setGroupCol(e.target.value)} className="w-full rounded-xl border px-2.5 py-2 dark:border-white/15 dark:bg-[#080B35]">
                  {categoryCols.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="kpi-chart-type" className="mb-1 block font-bold">Chart Visual</label>
                <select id="kpi-chart-type" value={chartType} onChange={(e) => setChartType(e.target.value)} className="w-full rounded-xl border px-2.5 py-2 dark:border-white/15 dark:bg-[#080B35]">
                  <option value="bar">Bar Chart</option>
                  <option value="line">Line Chart</option>
                  <option value="area">Area Chart</option>
                  <option value="pie">Pie Chart</option>
                  <option value="donut">Donut Chart</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <select aria-label="Filter Column" value={filterCol} onChange={(e) => { setFilterCol(e.target.value); setFilterVal("ALL"); }} className="rounded-lg border px-2.5 py-1.5 dark:border-white/15 dark:bg-[#080B35]">
                  <option value="">No Filter</option>
                  {categoryCols.map((c) => <option key={c} value={c}>Filter: {c}</option>)}
                </select>
                {filterCol && (
                  <select aria-label="Filter Value" value={filterVal} onChange={(e) => setFilterVal(e.target.value)} className="rounded-lg border px-2.5 py-1.5 dark:border-white/15 dark:bg-[#080B35]">
                    <option value="ALL">All Values</option>
                    {filterValues.map((v) => <option key={v} value={v}>{v}</option>)}
                  </select>
                )}
              </div>
              <div className="flex gap-2 no-print">
                <button type="button" onClick={handleExportCsv} className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-semibold dark:border-white/15"><Download className="h-3.5 w-3.5" /> CSV</button>
                <button type="button" onClick={handleExportPdf} className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-semibold dark:border-white/15"><Download className="h-3.5 w-3.5" /> PDF</button>
                <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-semibold dark:border-white/15"><Printer className="h-3.5 w-3.5" /> Print</button>
              </div>
            </div>
          </div>

          <ValidationMessage type="error" message={csvErr || err} />

          {/* KPI Summary Strip */}
          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            <div className="rounded-full border border-[#080B35]/12 bg-white p-4 dark:border-white/15 dark:bg-[#111648]">
              <span className="text-[#626879]">{aggregation.toUpperCase()} ({safeValueCol})</span>
              <strong className="mt-1 block text-xl tabular-nums text-[#7957F5] dark:text-[#15D4D9]">
                {primaryKpi.valid ? primaryKpi.value.toLocaleString("en-IN") : "—"}
              </strong>
            </div>
            <div className="rounded-full border border-[#080B35]/12 bg-white p-4 dark:border-white/15 dark:bg-[#111648]">
              <span className="text-[#626879]">Filtered Rows</span>
              <strong className="mt-1 block text-xl tabular-nums">{filteredRows.length}</strong>
            </div>
            <div className="rounded-full border border-[#080B35]/12 bg-white p-4 dark:border-white/15 dark:bg-[#111648]">
              <span className="text-[#626879]">Data Quality Checks</span>
              <strong className="mt-1 block text-sm">
                Missing: {activeDataset.missingValuesCount} • Duplicates: {activeDataset.duplicateRowsCount}
              </strong>
            </div>
          </div>

          {/* Interactive Chart */}
          <div className="corp-card p-5">
            <h3 className="text-sm font-bold">{aggregation.toUpperCase()} of {safeValueCol} by {safeGroupCol}</h3>
            <div className="mt-3 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartType === "bar" ? (
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#080B35" radius={[4, 4, 0, 0]} />
                  </BarChart>
                ) : chartType === "line" ? (
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="value" stroke="#080B35" strokeWidth={2} />
                  </LineChart>
                ) : chartType === "area" ? (
                  <AreaChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="value" stroke="#080B35" fill="#080B35" fillOpacity={0.25} />
                  </AreaChart>
                ) : (
                  <PieChart>
                    <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={chartType === "donut" ? 48 : 0} outerRadius={84} label>
                      {chartData.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          {/* Data Preview + Verification */}
          <div className="corp-card p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold">Verify KPI Insight</h3>
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[200px]">
                <label htmlFor="kpi-ans-val" className="mb-1 block font-bold">
                  Confirm {aggregation.toUpperCase()}({safeValueCol})
                </label>
                <input id="kpi-ans-val" type="number" value={studentKpiAnswer} onChange={(e) => setStudentKpiAnswer(e.target.value)} placeholder="Enter computed aggregate" className="w-full rounded-xl border px-3 py-2 text-sm tabular-nums dark:border-white/15 dark:bg-[#080B35]" />
              </div>
              <button type="button" onClick={() => handleSubmit(hintsUsed, onSubmitAttempt)} className="rounded-full bg-[#1A7DF0] px-5 py-2.5 font-bold text-white hover:bg-[#7957F5]">
                Submit KPI Dashboard Check
              </button>
            </div>
          </div>
        </div>
      )}
    </LabShell>
  );
}
