(function () {
  "use strict";
  window.BComApp = window.BComApp || {};

  function formatINR(num) {
    return "₹" + Math.round(Number(num || 0)).toLocaleString("en-IN");
  }

  function renderCorporateLab(container, initialSubTab) {
    const data = window.BComApp.CORPORATE_DATA;
    const State = window.BComApp.State;
    const subtabs = [
      { id: "corp-hr", label: "1. HR Screening & Payroll Engine" },
      { id: "corp-crm", label: "2. B2B Sales & CRM Pipeline" },
      { id: "corp-scm", label: "3. Supply Chain & Procurement" },
      { id: "corporate-qbank", label: "4. Practical Bank (110 Qs)" }
    ];
    let activeTab = subtabs.some((t) => t.id === initialSubTab) ? initialSubTab : "corp-hr";

    function renderShell() {
      const doneMap = State.getState().completedLabs;
      container.innerHTML = `
        <div class="lab-subtabs" role="tablist">
          ${subtabs.map((t) => `
            <button class="lab-subtab ${activeTab === t.id ? "active" : ""}" data-sub="${t.id}" type="button">
              ${doneMap[t.id] ? '<span class="done-tick">&#10003;</span>' : ""}
              ${t.label}
            </button>
          `).join("")}
        </div>
        <div id="corp-sub-body"></div>
      `;
      container.querySelectorAll(".lab-subtab").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeTab = btn.dataset.sub;
          renderShell();
        });
      });

      const body = container.querySelector("#corp-sub-body");
      if (activeTab === "corp-hr") renderHRPayroll(body);
      if (activeTab === "corp-crm") renderCRMPipeline(body);
      if (activeTab === "corp-scm") renderSupplyChain(body);
      if (activeTab === "corporate-qbank") window.BComApp.renderQuestionBank(body, "corporate", "Corporate & Management");
    }

    // 1. HR Resume Screening & Payroll Engine
    function renderHRPayroll(el) {
      el.innerHTML = `
        <div class="lab-grid-2">
          <div class="lab-panel-white">
            <h3>Part A: Screen Candidates (JD: Junior Finance &amp; Ops Exec, Max CTC ₹4.5 LPA)</h3>
            <p class="text-muted" style="font-size:0.84rem;">Must have Commerce/Finance background, MS Excel, and CTC &le; ₹4.5 LPA. Select the best 2 candidates to shortlist:</p>
            <div style="display:grid;gap:0.65rem;margin-top:0.75rem;">
              ${data.candidates.map((c) => `
                <label class="lab-panel" style="display:flex;gap:0.65rem;align-items:flex-start;cursor:pointer;">
                  <input type="checkbox" class="hr-cand" value="${c.id}" style="margin-top:0.25rem;" />
                  <div>
                    <strong>${c.name}</strong> <span class="tag">${c.degree}</span>
                    <div style="font-size:0.82rem;color:var(--text-muted);margin:0.2rem 0;">
                      Exp: ${c.experience} | Expected: <strong>${c.expectedCTC}</strong> | Notice: ${c.noticeDays}d
                    </div>
                    <div class="tag-list">${c.skills.map((s) => `<span class="tag">${s}</span>`).join("")}</div>
                  </div>
                </label>
              `).join("")}
            </div>
          </div>

          <div class="lab-panel">
            <h3>Part B: Monthly Statutory Payroll Calculator</h3>
            <p class="text-muted" style="font-size:0.84rem;">Compute Net Take-Home Pay for an employee with Monthly Gross CTC = <strong>₹35,000</strong> (Basic ₹18,000, HRA ₹9,000, Special Allowance ₹8,000). Employee PF = 12% of Basic; Professional Tax = ₹200.</p>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.65rem;margin-top:0.75rem;">
              <div class="field-group"><label>Employee PF @ 12% of Basic (₹)</label><input type="number" id="pay-pf" placeholder="12% of 18,000" /></div>
              <div class="field-group"><label>Professional Tax (₹)</label><input type="number" id="pay-pt" value="200" readonly /></div>
              <div class="field-group"><label>Total Deductions (₹)</label><input type="number" id="pay-ded" placeholder="PF + PT" /></div>
              <div class="field-group"><label>Net Take-Home Salary (₹)</label><input type="number" id="pay-net" placeholder="Gross - Deductions" /></div>
            </div>
            <button class="btn btn-primary" id="btn-grade-hr" style="margin-top:1rem;" type="button">Submit Shortlist &amp; Payroll Run</button>
            <div id="hr-feedback"></div>
          </div>
        </div>
      `;

      el.querySelector("#btn-grade-hr").addEventListener("click", () => {
        const checked = Array.from(el.querySelectorAll(".hr-cand:checked")).map((c) => c.value);
        let score = 0;
        const fitIds = data.candidates.filter((c) => c.fit).map((c) => c.id);
        const shortlistOk = checked.length === 2 && fitIds.every((id) => checked.includes(id));
        if (shortlistOk) score += 50;
        else if (checked.some((id) => fitIds.includes(id))) score += 20;

        const pf = Number(el.querySelector("#pay-pf").value);
        const ded = Number(el.querySelector("#pay-ded").value);
        const net = Number(el.querySelector("#pay-net").value);
        if (pf === 2160) score += 15;
        if (ded === 2360) score += 15;
        if (net === 32640) score += 20;

        State.recordLabResult("corp-hr", "corporate", "HR Resume Screening & Payroll Engine", score, 100);
        window.BComApp.Toast(`HR & Payroll Lab scored ${score}/100`);
        el.querySelector("#hr-feedback").innerHTML = `
          <div class="feedback-box ${score >= 80 ? "success" : "warning"}">
            <strong>HR &amp; Payroll Score: ${score} / 100</strong>
            <ul style="margin:0.5rem 0 0;padding-left:1.2rem;">
              <li>Shortlist: Best fit candidates are <strong>Ananya Iyer</strong> &amp; <strong>Kunal Deshmukh</strong>.</li>
              <li>Payroll: PF = 12% &times; ₹18,000 = ₹2,160; Total Deductions = ₹2,360; Net Take-Home = <strong>₹32,640</strong>.</li>
            </ul>
          </div>
        `;
      });
    }

    // 2. B2B Sales Pitch & CRM Pipeline
    function renderCRMPipeline(el) {
      const stages = data.crmLeads.map((l) => ({ ...l, currentStage: l.stage, pitchScore: 0, handled: false }));

      function drawBoard() {
        const closedRevenue = stages.filter((s) => s.currentStage === "Closed Won").reduce((sum, s) => sum + s.dealValue, 0);
        const target = 800000;
        el.innerHTML = `
          <div class="kpi-strip">
            <div class="kpi-box"><small>Monthly B2B Quota</small><strong>${formatINR(target)}</strong></div>
            <div class="kpi-box"><small>Closed-Won Revenue</small><strong>${formatINR(closedRevenue)}</strong></div>
            <div class="kpi-box"><small>Quota Attainment</small><strong>${Math.round((closedRevenue / target) * 100)}%</strong></div>
          </div>
          <div class="kanban-board">
            ${["Lead", "Qualified", "Proposal", "Closed Won"].map((col) => `
              <div class="kanban-col">
                <strong>${col}</strong>
                ${stages.filter((s) => s.currentStage === col).map((lead) => `
                  <div class="kanban-card">
                    <strong>${lead.company}</strong>
                    <div style="font-size:0.82rem;color:var(--text-muted);margin:0.2rem 0;">Deal Value: <strong>${formatINR(lead.dealValue)}</strong></div>
                    ${col !== "Closed Won" ? `
                      <button class="btn btn-sm btn-outline crm-pitch-btn" data-id="${lead.id}" type="button" style="width:100%;margin-top:0.4rem;">
                        Handle Pitch &amp; Advance &rarr;
                      </button>
                    ` : `<span class="dept-chip" style="background:#dcfce7;color:#15803d;">Closed Won (+${lead.pitchScore} pts)</span>`}
                  </div>
                `).join("")}
              </div>
            `).join("")}
          </div>
          <div id="crm-pitch-modal" style="margin-top:1rem;"></div>
          <button class="btn btn-primary" id="btn-finish-crm" style="margin-top:1rem;" type="button">Finalize Monthly CRM Pipeline</button>
          <div id="crm-feedback"></div>
        `;

        el.querySelectorAll(".crm-pitch-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            const lead = stages.find((s) => s.id === btn.dataset.id);
            const box = el.querySelector("#crm-pitch-modal");
            box.innerHTML = `
              <div class="lab-panel-white">
                <strong>Sales Objection Handling — ${lead.company}</strong>
                <p style="margin:0.35rem 0 0.6rem;">${lead.pitchQuestion}</p>
                <div style="display:grid;gap:0.45rem;">
                  ${lead.options.map((o, idx) => `
                    <button class="btn btn-outline crm-opt" data-idx="${idx}" type="button" style="justify-content:flex-start;text-align:left;">${o}</button>
                  `).join("")}
                </div>
              </div>
            `;
            box.querySelectorAll(".crm-opt").forEach((ob) => {
              ob.addEventListener("click", () => {
                const chosen = Number(ob.dataset.idx);
                if (chosen === lead.bestIdx) {
                  lead.currentStage = "Closed Won";
                  lead.pitchScore = 33;
                  lead.handled = true;
                  window.BComApp.Toast(`Great pitch! ${lead.company} moved to Closed Won.`);
                  drawBoard();
                } else {
                  window.BComApp.Toast("Weak pitch response — try a value/ROI-based approach!");
                }
              });
            });
          });
        });

        el.querySelector("#btn-finish-crm").addEventListener("click", () => {
          const won = stages.filter((s) => s.currentStage === "Closed Won").length;
          const score = won === 3 ? 100 : won * 33;
          State.recordLabResult("corp-crm", "corporate", "B2B Sales Pitch & CRM Pipeline", score, 100);
          window.BComApp.Toast(`CRM Pipeline Score: ${score}/100`);
          el.querySelector("#crm-feedback").innerHTML = `
            <div class="feedback-box ${score >= 66 ? "success" : "warning"}">
              <strong>CRM Pipeline Score: ${score} / 100</strong> (${won}/3 deals closed-won, ${formatINR(closedRevenue)} revenue booked).
            </div>
          `;
        });
      }

      drawBoard();
    }

    // 3. Inventory & Supply Chain Procurement Simulator
    function renderSupplyChain(el) {
      el.innerHTML = `
        <div class="lab-grid-2">
          <div class="lab-panel">
            <h3>EOQ &amp; Reorder Point Calculator</h3>
            <p class="text-muted" style="font-size:0.84rem;">Case: Annual Demand (D) = <strong>10,000 units</strong> | Ordering Cost (S) = <strong>₹500 / order</strong> | Holding Cost (H) = <strong>₹25 / unit / yr</strong>. Daily usage = 40 units/day; Lead Time = 5 days; Safety Stock = 80 units.</p>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.65rem;margin-top:0.75rem;">
              <div class="field-group"><label>EOQ = &radic;(2DS / H)</label><input type="number" id="scm-eoq" placeholder="Units per order" /></div>
              <div class="field-group"><label>Reorder Point (ROP)</label><input type="number" id="scm-rop" placeholder="(Daily×Lead)+Safety" /></div>
            </div>
          </div>

          <div class="lab-panel-white">
            <h3>Vendor Matrix Evaluation (Pick Best Total-Value Supplier)</h3>
            <table class="data-table" style="margin-top:0.65rem;">
              <thead><tr><th>Supplier</th><th>Price/Unit</th><th>Lead Time</th><th>Defect %</th><th>Credit</th></tr></thead>
              <tbody>
                ${data.vendors.map((v) => `
                  <tr>
                    <td><strong>${v.name}</strong></td>
                    <td class="num">₹${v.unitPrice}</td>
                    <td class="num">${v.leadTimeDays} days</td>
                    <td class="num">${v.defectPct}%</td>
                    <td class="num">${v.creditDays}d</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
            <div class="field-group" style="margin-top:0.75rem;">
              <label>Recommended Procurement Vendor:</label>
              <select id="scm-vendor">
                <option value="">-- Select Best Vendor --</option>
                ${data.vendors.map((v) => `<option value="${v.id}">${v.name}</option>`).join("")}
              </select>
            </div>
          </div>
        </div>
        <button class="btn btn-primary" id="btn-grade-scm" style="margin-top:1rem;" type="button">Evaluate Procurement Decision</button>
        <div id="scm-feedback"></div>
      `;

      el.querySelector("#btn-grade-scm").addEventListener("click", () => {
        const eoq = Number(el.querySelector("#scm-eoq").value);
        const rop = Number(el.querySelector("#scm-rop").value);
        const ven = el.querySelector("#scm-vendor").value;
        // EOQ = sqrt((2 * 10000 * 500)/25) = sqrt(400000) = 632.45 -> ~632
        let score = 0;
        if (Math.abs(eoq - 632) <= 5) score += 35;
        if (rop === 280) score += 35;
        if (ven === "venA") score += 30;

        State.recordLabResult("corp-scm", "corporate", "Inventory & Supply Chain Procurement", score, 100);
        window.BComApp.Toast(`Supply Chain Lab scored ${score}/100`);
        el.querySelector("#scm-feedback").innerHTML = `
          <div class="feedback-box ${score >= 70 ? "success" : "warning"}">
            <strong>Procurement Score: ${score} / 100</strong>
            <ul style="margin:0.5rem 0 0;padding-left:1.2rem;">
              <li>EOQ = &radic;(2 &times; 10,000 &times; 500 / 25) = <strong>632 units</strong>.</li>
              <li>Reorder Point = (40 &times; 5) + 80 = <strong>280 units</strong>.</li>
              <li>Best Vendor: <strong>Alpha Packaging Co.</strong> (lowest defect-adjusted cost + 45-day credit + 5-day SLA).</li>
            </ul>
          </div>
        `;
      });
    }

    renderShell();
  }

  window.BComApp.Labs = window.BComApp.Labs || {};
  window.BComApp.Labs.corporate = renderCorporateLab;
})();
