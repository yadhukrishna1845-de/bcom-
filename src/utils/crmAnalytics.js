/**
 * Pure CRM Kanban analytics & transition validation.
 */

export const CRM_STAGES = [
  "New Lead",
  "Contacted",
  "Qualified",
  "Proposal Sent",
  "Negotiation",
  "Won",
  "Lost"
];

export function computeCrmAnalytics(leads = []) {
  if (!Array.isArray(leads)) {
    return { valid: false, error: "Invalid leads dataset." };
  }
  const totalLeads = leads.length;
  const stageCounts = Object.fromEntries(CRM_STAGES.map((st) => [st, 0]));
  const stageValues = Object.fromEntries(CRM_STAGES.map((st) => [st, 0]));

  let totalPipelineValue = 0;
  let wonRevenue = 0;
  let qualifiedOrBeyond = 0;

  const QUALIFIED_PLUS = new Set(["Qualified", "Proposal Sent", "Negotiation", "Won"]);

  for (const lead of leads) {
    const st = CRM_STAGES.includes(lead.stage) ? lead.stage : "New Lead";
    const val = Math.max(0, Number(lead.dealValue) || 0);
    stageCounts[st] += 1;
    stageValues[st] += val;
    if (st !== "Lost") totalPipelineValue += val;
    if (st === "Won") wonRevenue += val;
    if (QUALIFIED_PLUS.has(st)) qualifiedOrBeyond += 1;
  }

  const wonCount = stageCounts["Won"];
  const lostCount = stageCounts["Lost"];
  const closedCount = wonCount + lostCount;
  // Defined conversion rate: Won deals as % of all leads in pipeline, alongside Closed Win Rate
  const overallConversionPct = totalLeads > 0 ? Math.round((wonCount / totalLeads) * 1000) / 10 : 0;
  const winRateClosedPct = closedCount > 0 ? Math.round((wonCount / closedCount) * 1000) / 10 : 0;

  const funnelData = CRM_STAGES.map((stage) => ({
    stage,
    count: stageCounts[stage],
    value: stageValues[stage]
  }));

  return {
    valid: true,
    error: null,
    totalLeads,
    qualifiedLeads: qualifiedOrBeyond,
    wonCount,
    lostCount,
    overallConversionPct,
    winRateClosedPct,
    totalPipelineValue,
    wonRevenue,
    stageCounts,
    funnelData
  };
}
