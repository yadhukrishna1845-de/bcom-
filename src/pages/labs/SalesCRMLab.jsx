import React, { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Plus, Trash2 } from "lucide-react";
import LabShell from "../../components/labs/LabShell";
import ValidationMessage from "../../components/labs/ValidationMessage";
import salesData from "../../data/salesScenarios.json";
import crmData from "../../data/crmLeads.json";
import { evaluateSalesResponses } from "../../utils/salesScoring";
import { CRM_STAGES, computeCrmAnalytics } from "../../utils/crmAnalytics";
import { computeLabScore } from "../../utils/labScoring";
import { formatINR } from "../../utils/salaryFormatter";

export default function SalesCRMLab({ lab }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [activeTab, setActiveTab] = useState("pitch");

  // Sales Pitch State
  const [selections, setSelections] = useState({});
  const [pitchFeedback, setPitchFeedback] = useState(null);
  const [pitchErr, setPitchErr] = useState("");

  // CRM Kanban State
  const [leads, setLeads] = useState(crmData.leads);
  const [dragLeadId, setDragLeadId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [sortDesc, setSortDesc] = useState(true);
  const [newLeadForm, setNewLeadForm] = useState({ customerName: "", category: "Services", dealValue: 90000, priority: "Medium" });

  const activeScenarios = useMemo(() => {
    if (difficulty === "easy") return salesData.scenarios.slice(0, 3);
    if (difficulty === "medium") return salesData.scenarios.slice(0, 7);
    return salesData.scenarios;
  }, [difficulty]);

  const activeLeadPool = useMemo(() => {
    const base =
      difficulty === "easy" ? leads.slice(0, 5) : difficulty === "medium" ? leads.slice(0, 12) : leads;
    return base
      .filter((l) => {
        if (priorityFilter !== "ALL" && l.priority !== priorityFilter) return false;
        if (searchTerm && !l.customerName.toLowerCase().includes(searchTerm.toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => (sortDesc ? b.dealValue - a.dealValue : a.dealValue - b.dealValue));
  }, [leads, difficulty, priorityFilter, searchTerm, sortDesc]);

  const analytics = useMemo(() => computeCrmAnalytics(activeLeadPool), [activeLeadPool]);

  const handleStageChange = (leadId, targetStage) => {
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, stage: targetStage } : l)));
  };

  const handleAddLead = () => {
    if (!newLeadForm.customerName.trim() || Number(newLeadForm.dealValue) <= 0) return;
    const id = `LD-${100 + leads.length + 1}`;
    setLeads((prev) => [
      {
        id,
        customerName: `${newLeadForm.customerName.trim()} (Custom)`,
        category: newLeadForm.category,
        contact: "custom@example.com",
        source: "Manual Entry",
        dealValue: Number(newLeadForm.dealValue),
        priority: newLeadForm.priority,
        stage: "New Lead",
        followUpDate: "2026-12-24",
        owner: "You",
        notes: "Added inside CRM workspace."
      },
      ...prev
    ]);
    setNewLeadForm({ customerName: "", category: "Services", dealValue: 90000, priority: "Medium" });
  };

  const handleDeleteLead = (leadId) => {
    setLeads((prev) => prev.filter((l) => l.id !== leadId));
  };

  const handleSubmit = (hintsUsed, onSubmitAttempt) => {
    setPitchErr("");
    if (activeTab === "pitch") {
      const res = evaluateSalesResponses(activeScenarios, selections);
      if (!res.valid) {
        setPitchErr(res.error);
        return;
      }
      setPitchFeedback(res);
      const scored = computeLabScore({ earnedPoints: res.avgScore, maxPoints: 100, hintsUsed });
      onSubmitAttempt(
        scored,
        `Ethical score ${res.ethicalPct}% across ${activeScenarios.length} customer objections.`
      );
      return;
    }

    const wonShare = analytics.wonCount >= 1 ? 1 : 0.4;
    const scored = computeLabScore({
      earnedPoints: analytics.wonRevenue > 0 ? 100 * wonShare : 50,
      maxPoints: 100,
      hintsUsed
    });
    onSubmitAttempt(
      scored,
      `CRM Snapshot: ${analytics.totalLeads} active leads, Won Revenue ${formatINR(analytics.wonRevenue)}, Closed Win Rate ${analytics.winRateClosedPct}%.`
    );
  };

  const handleReset = () => {
    setSelections({});
    setPitchFeedback(null);
    setPitchErr("");
    setLeads(crmData.leads);
    setSearchTerm("");
    setPriorityFilter("ALL");
  };

  return (
    <LabShell
      lab={lab}
      difficulty={difficulty}
      onDifficultyChange={(d) => {
        setDifficulty(d);
        setSelections({});
        setPitchFeedback(null);
      }}
      onResetWorkspace={handleReset}
      disclaimer="Educational Sales & CRM Training: Buyer personas and pipeline values are synthetic; misleading or aggressive sales claims score zero."
      instructions={[
        "Module A: Read each buyer objection and select the consultative, ethical response.",
        "Module B: Drag cards across CRM stages (or use mobile quick-move dropdowns), search/filter deals, and analyze pipeline conversion."
      ]}
    >
      {({ hintsUsed, onSubmitAttempt }) => (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("pitch")}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                activeTab === "pitch"
                  ? "bg-[#1A7DF0] text-white"
                  : "border border-[#080B35]/12 bg-white text-[#10122F] dark:border-white/15 dark:bg-[#111648] dark:text-white"
              }`}
            >
              Module A: Sales Objections ({activeScenarios.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("crm")}
              className={`rounded-xl px-4 py-2 text-xs font-bold ${
                activeTab === "crm"
                  ? "bg-[#1A7DF0] text-white"
                  : "border border-[#080B35]/12 bg-white text-[#10122F] dark:border-white/15 dark:bg-[#111648] dark:text-white"
              }`}
            >
              Module B: CRM Kanban Board ({activeLeadPool.length} Leads)
            </button>
          </div>

          {activeTab === "pitch" && (
            <div className="space-y-4">
              <ValidationMessage type="error" message={pitchErr} />
              {activeScenarios.map((scen, idx) => (
                <div key={scen.id} className="corp-card p-5">
                  <div className="flex flex-wrap justify-between gap-2 text-xs">
                    <span className="font-bold text-[#7957F5]">Scenario {idx + 1}: {scen.category} — {scen.persona}</span>
                    <span className="text-[#626879]">{scen.buyerName}</span>
                  </div>
                  <p className="mt-2 rounded-xl bg-[#F7F8FC] p-3 text-sm font-medium text-[#10122F] dark:bg-[#080B35] dark:text-white">
                    &ldquo;{scen.objection}&rdquo;
                  </p>
                  <div className="mt-3 space-y-2">
                    {scen.options.map((opt) => {
                      const picked = selections[scen.id] === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSelections((p) => ({ ...p, [scen.id]: opt.id }))}
                          className={`block w-full rounded-xl border-2 p-3 text-left text-xs transition ${
                            picked
                              ? "border-orange-600 bg-[#F7F8FC]/70 dark:bg-[#171D58]/30"
                              : "border-[#080B35]/12 hover:border-[#080B35]/12 dark:border-white/15"
                          }`}
                        >
                          {opt.text}
                        </button>
                      );
                    })}
                  </div>
                  {pitchFeedback && (
                    <div className="mt-3">
                      {(() => {
                        const det = pitchFeedback.details.find((d) => d.scenarioId === scen.id);
                        return det ? (
                          <ValidationMessage
                            type={det.score >= 80 ? "success" : "error"}
                            message={`Score ${det.score}/100 — ${det.feedback}`}
                          />
                        ) : null;
                      })()}
                    </div>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => handleSubmit(hintsUsed, onSubmitAttempt)}
                className="rounded-xl bg-[#1A7DF0] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#7957F5]"
              >
                Submit Sales Pitch Responses ({activeScenarios.length})
              </button>
            </div>
          )}

          {activeTab === "crm" && (
            <div className="space-y-4">
              {/* Analytics KPIs */}
              <div className="grid gap-3 sm:grid-cols-4 text-xs">
                <div className="rounded-full border border-[#080B35]/12 bg-white p-3 dark:border-white/15 dark:bg-[#111648]">
                  <span className="text-[#626879]">Pipeline Value</span>
                  <strong className="mt-1 block text-base tabular-nums">{formatINR(analytics.totalPipelineValue)}</strong>
                </div>
                <div className="rounded-full border border-[#080B35]/12 bg-white p-3 dark:border-white/15 dark:bg-[#111648]">
                  <span className="text-[#626879]">Won Revenue</span>
                  <strong className="mt-1 block text-base tabular-nums text-[#7957F5] dark:text-[#15D4D9]">{formatINR(analytics.wonRevenue)}</strong>
                </div>
                <div className="rounded-full border border-[#080B35]/12 bg-white p-3 dark:border-white/15 dark:bg-[#111648]">
                  <span className="text-[#626879]">Overall Win %</span>
                  <strong className="mt-1 block text-base tabular-nums">{analytics.overallConversionPct}%</strong>
                </div>
                <div className="rounded-full border border-[#080B35]/12 bg-white p-3 dark:border-white/15 dark:bg-[#111648]">
                  <span className="text-[#626879]">Closed Win Rate</span>
                  <strong className="mt-1 block text-base tabular-nums">{analytics.winRateClosedPct}%</strong>
                </div>
              </div>

              {/* Filter + Add Bar */}
              <div className="corp-card p-4 space-y-3">
                <div className="flex flex-wrap gap-2 text-xs">
                  <input
                    type="text"
                    placeholder="Search customer..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="rounded-lg border px-2.5 py-1.5 dark:border-white/15 dark:bg-[#080B35]"
                  />
                  <select
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value)}
                    aria-label="Filter priority"
                    className="rounded-lg border px-2.5 py-1.5 dark:border-white/15 dark:bg-[#080B35]"
                  >
                    <option value="ALL">All Priorities</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setSortDesc((s) => !s)}
                    className="rounded-lg border px-3 py-1.5 font-semibold dark:border-white/15"
                  >
                    Value: {sortDesc ? "High -> Low" : "Low -> High"}
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[#080B35]/12 pt-3 text-xs dark:border-white/15">
                  <input
                    type="text"
                    placeholder="New Lead Customer"
                    value={newLeadForm.customerName}
                    onChange={(e) => setNewLeadForm((p) => ({ ...p, customerName: e.target.value }))}
                    className="rounded-lg border px-2.5 py-1.5 dark:border-white/15 dark:bg-[#080B35]"
                  />
                  <input
                    type="number"
                    placeholder="Deal ₹"
                    value={newLeadForm.dealValue}
                    onChange={(e) => setNewLeadForm((p) => ({ ...p, dealValue: e.target.value }))}
                    className="w-28 rounded-lg border px-2.5 py-1.5 dark:border-white/15 dark:bg-[#080B35]"
                  />
                  <button
                    type="button"
                    onClick={handleAddLead}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1A7DF0] px-3 py-1.5 font-bold text-white dark:bg-[#1A7DF0]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Lead
                  </button>
                </div>
              </div>

              {/* 7-Stage Drag-and-Drop Kanban */}
              <div className="table-scroll pb-2">
                <div className="grid min-w-[980px] grid-cols-7 gap-2.5">
                  {CRM_STAGES.map((stage) => {
                    const colLeads = activeLeadPool.filter((l) => l.stage === stage);
                    return (
                      <div
                        key={stage}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragLeadId) handleStageChange(dragLeadId, stage);
                          setDragLeadId(null);
                        }}
                        className="rounded-full border border-[#080B35]/12 bg-[#F7F8FC] p-2.5 dark:border-white/15 dark:bg-[#111648]/60"
                      >
                        <p className="text-[11px] font-bold uppercase text-[#626879] dark:text-[#D4D7E5]">
                          {stage} ({colLeads.length})
                        </p>
                        <div className="mt-2 space-y-2">
                          {colLeads.map((lead) => (
                            <div
                              key={lead.id}
                              draggable
                              onDragStart={() => setDragLeadId(lead.id)}
                              className="cursor-grab rounded-lg border border-[#080B35]/12 bg-white p-2 text-[11px] shadow-sm dark:border-white/15 dark:bg-[#080B35]"
                            >
                              <div className="flex items-start justify-between gap-1">
                                <strong className="text-[#10122F] dark:text-white">{lead.customerName}</strong>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteLead(lead.id)}
                                  aria-label={`Delete ${lead.id}`}
                                  className="text-rose-500 hover:text-rose-700"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                              <p className="mt-0.5 tabular-nums font-bold text-[#7957F5] dark:text-[#15D4D9]">
                                {formatINR(lead.dealValue)}
                              </p>
                              <p className="text-[10px] text-[#626879]">{lead.priority} • {lead.followUpDate}</p>
                              <select
                                aria-label={`Move ${lead.id} stage`}
                                value={lead.stage}
                                onChange={(e) => handleStageChange(lead.id, e.target.value)}
                                className="mt-1.5 w-full rounded border border-[#080B35]/12 bg-[#F7F8FC] px-1 py-0.5 text-[10px] dark:border-slate-600 dark:bg-[#111648]"
                              >
                                {CRM_STAGES.map((st) => (
                                  <option key={st} value={st}>{st}</option>
                                ))}
                              </select>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Funnel Chart */}
              <div className="corp-card p-5">
                <h3 className="text-sm font-bold">CRM Stage Distribution Funnel</h3>
                <div className="mt-3 h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.funnelData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="stage" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" name="Deals" fill="#7957F5" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <button
                  type="button"
                  onClick={() => handleSubmit(hintsUsed, onSubmitAttempt)}
                  className="mt-3 rounded-xl bg-[#1A7DF0] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#7957F5]"
                >
                  Save CRM Pipeline Assessment
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </LabShell>
  );
}
