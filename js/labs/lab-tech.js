(function () {
  "use strict";
  window.BComApp = window.BComApp || {};

  function formatINR(num) {
    return "₹" + Math.round(Number(num || 0)).toLocaleString("en-IN");
  }

  function renderTechLab(container, initialSubTab) {
    const data = window.BComApp.TECH_DATA;
    const State = window.BComApp.State;
    const subtabs = [
      { id: "tech-bi", label: "1. Dataset & KPI Dashboard" },
      { id: "tech-sap", label: "2. SAP FICO Flow Simulator" },
      { id: "tech-mktg", label: "3. Digital Marketing & ROI" },
      { id: "tech-model", label: "4. Financial Modeling Sandbox" },
      { id: "tech-qbank", label: "5. Practical Bank (110 Qs)" }
    ];
    let activeTab = subtabs.some((t) => t.id === initialSubTab) ? initialSubTab : "tech-bi";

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
        <div id="tech-sub-body"></div>
      `;
      container.querySelectorAll(".lab-subtab").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeTab = btn.dataset.sub;
          renderShell();
        });
      });

      const body = container.querySelector("#tech-sub-body");
      if (activeTab === "tech-bi") renderBIDashboard(body);
      if (activeTab === "tech-sap") renderSAPFico(body);
      if (activeTab === "tech-mktg") renderDigitalMktg(body);
      if (activeTab === "tech-model") renderFinancialModel(body);
      if (activeTab === "tech-qbank") window.BComApp.renderQuestionBank(body, "tech", "Tech & Modern Roles");
    }

    // 1. Dataset Analysis & KPI Dashboard Builder
    function renderBIDashboard(el) {
      let regionFilter = "All";
      let catFilter = "All";
      let biShellReady = false;

      function ensureBIShell() {
        if (biShellReady) return;
        el.innerHTML = `
          <div style="display:flex;flex-wrap:wrap;gap:0.75rem;align-items:end;margin-bottom:1rem;">
            <div class="field-group" style="width:180px;">
              <label for="bi-reg">Filter Region</label>
              <select id="bi-reg">
                ${["All", "West", "South", "North", "East"].map((v) => `<option value="${v}" ${v === regionFilter ? "selected" : ""}>${v}</option>`).join("")}
              </select>
            </div>
            <div class="field-group" style="width:180px;">
              <label for="bi-cat">Filter Category</label>
              <select id="bi-cat">
                ${["All", "Electronics", "Apparel", "Home"].map((v) => `<option value="${v}" ${v === catFilter ? "selected" : ""}>${v}</option>`).join("")}
              </select>
            </div>
          </div>

          <div id="bi-kpis"></div>

          <div class="lab-grid-2">
            <div class="lab-panel" id="bi-chart-panel"></div>

            <div class="lab-panel-white">
              <h3>Business Analyst Insight Challenge</h3>
              <p class="text-muted" style="font-size:0.85rem;">Slice the dashboard above (switch filters to 'All' or specific categories) to answer these executive questions:</p>
              <div style="display:grid;gap:0.75rem;margin-top:0.75rem;">
                <div class="field-group">
                  <label for="bi-q1">1. Which region generates the highest total revenue overall?</label>
                  <select id="bi-q1"><option value="">-- Select --</option><option value="West">West</option><option value="South">South</option><option value="North">North</option><option value="East">East</option></select>
                </div>
                <div class="field-group">
                  <label for="bi-q2">2. Which category delivers the highest Gross Margin % (filter by Category)?</label>
                  <select id="bi-q2"><option value="">-- Select --</option><option value="Electronics">Electronics</option><option value="Apparel">Apparel (40.0%)</option><option value="Home">Home</option></select>
                </div>
                <div class="field-group">
                  <label for="bi-q3">3. Total Company Revenue across all regions &amp; quarters (₹ Lakhs, approx):</label>
                  <input type="number" id="bi-q3" placeholder="e.g. 115.29" step="0.1" />
                </div>
              </div>
              <button class="btn btn-primary" id="btn-grade-bi" style="margin-top:1rem;" type="button">Verify BI Insights</button>
              <div id="bi-feedback"></div>
            </div>
          </div>
        `;

        el.querySelector("#bi-reg").addEventListener("change", (e) => { regionFilter = e.target.value; drawBI(); });
        el.querySelector("#bi-cat").addEventListener("change", (e) => { catFilter = e.target.value; drawBI(); });

        el.querySelector("#btn-grade-bi").addEventListener("click", () => {
          let score = 0;
          if (el.querySelector("#bi-q1").value === "West") score += 35;
          if (el.querySelector("#bi-q2").value === "Apparel") score += 35;
          const rawQ3 = el.querySelector("#bi-q3").value.trim();
          const q3 = Number(rawQ3);
          if (rawQ3 !== "" && Number.isFinite(q3) && (Math.abs(q3 - 115.29) <= 1.5 || Math.abs(q3 - 11529000) <= 50000)) score += 30;
          State.recordLabResult("tech-bi", "tech", "Dataset Analysis & KPI Dashboard Builder", score, 100);
          window.BComApp.Toast(`BI Dashboard Lab scored ${score}/100`);
          el.querySelector("#bi-feedback").innerHTML = `
            <div class="feedback-box ${score >= 70 ? "success" : "warning"}">
              <strong>Analytics Score: ${score} / 100</strong><br/>
              West leads total revenue (₹53.25L), Apparel achieves the highest Gross Margin (40.0%), and Total Revenue is ₹115.29 Lakhs (₹1,15,29,000).
            </div>
          `;
        });
        biShellReady = true;
      }

      function drawBI() {
        ensureBIShell();
        const rows = data.biSales.filter((r) =>
          (regionFilter === "All" || r.region === regionFilter) &&
          (catFilter === "All" || r.category === catFilter)
        );
        const totalRev = rows.reduce((s, r) => s + r.revenue, 0);
        const totalCost = rows.reduce((s, r) => s + r.cost, 0);
        const totalUnits = rows.reduce((s, r) => s + r.units, 0);
        const gp = totalRev - totalCost;
        const marginPct = totalRev ? ((gp / totalRev) * 100).toFixed(1) : 0;
        const aov = totalUnits ? Math.round(totalRev / totalUnits) : 0;

        // Aggregate by region for bar chart
        const regTotals = ["West", "South", "North", "East"].map((reg) => ({
          reg,
          rev: rows.filter((r) => r.region === reg).reduce((s, r) => s + r.revenue, 0)
        }));
        const maxRegRev = Math.max(...regTotals.map((r) => r.rev), 1);

        el.querySelector("#bi-kpis").innerHTML = `
          <div class="kpi-strip">
            <div class="kpi-box"><small>Filtered Revenue</small><strong>${formatINR(totalRev)}</strong></div>
            <div class="kpi-box"><small>Gross Profit</small><strong>${formatINR(gp)}</strong></div>
            <div class="kpi-box"><small>Gross Margin %</small><strong>${marginPct}%</strong></div>
            <div class="kpi-box"><small>Avg Revenue / Unit</small><strong>${formatINR(aov)}</strong></div>
          </div>
        `;

        el.querySelector("#bi-chart-panel").innerHTML = `
          <h3>Regional Revenue Distribution</h3>
          <div style="display:grid;gap:0.65rem;margin-top:0.85rem;">
            ${regTotals.map((r) => `
              <div>
                <div style="display:flex;justify-content:space-between;font-size:0.84rem;font-weight:600;">
                  <span>${r.reg}</span>
                  <span class="num">${formatINR(r.rev)}</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width:${(r.rev / maxRegRev) * 100}%;background:#6d28d9;"></div>
                </div>
              </div>
            `).join("")}
          </div>
          <table class="data-table" style="margin-top:1rem;">
            <thead><tr><th>Qtr</th><th>Region</th><th>Category</th><th>Revenue</th></tr></thead>
            <tbody>
              ${rows.length ? rows.map((r) => `
                <tr><td>${r.quarter}</td><td>${r.region}</td><td>${r.category}</td><td class="num">${formatINR(r.revenue)}</td></tr>
              `).join("") : `<tr><td colspan="4" class="text-muted">No rows for this filter combination.</td></tr>`}
            </tbody>
          </table>
        `;
      }

      drawBI();
    }

    // 2. SAP FICO Transaction Flow Simulator
    function renderSAPFico(el) {
      el.innerHTML = `
        <h3>SAP S/4HANA FICO — Transaction &amp; Posting Key Simulator</h3>
        <p class="text-muted">Configure the correct SAP T-Code, Document Type, and Posting Keys (40=Dr GL, 50=Cr GL, 31=Cr Vendor, 25=Dr Vendor Outgoing, 01=Dr Customer) for each business process.</p>
        <div style="display:grid;gap:0.85rem;margin-top:0.85rem;">
          ${data.sapScenarios.map((sc, idx) => `
            <div class="lab-panel-white">
              <strong>${sc.stepTitle}</strong>
              <p style="font-size:0.86rem;color:var(--text-muted);margin:0.25rem 0 0.65rem;">${sc.desc}</p>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:0.55rem;">
                <div class="field-group">
                  <label>SAP T-Code</label>
                  <select class="sap-tcode" data-idx="${idx}">
                    <option value="">-- T-Code --</option>
                    ${sc.tcodeOpts.map((o) => `<option value="${o.split(" ")[0]}">${o}</option>`).join("")}
                  </select>
                </div>
                <div class="field-group">
                  <label>Document Type</label>
                  <select class="sap-doc" data-idx="${idx}">
                    <option value="">-- Doc Type --</option>
                    ${sc.docOpts.map((o) => `<option value="${o.split(" ")[0]}">${o}</option>`).join("")}
                  </select>
                </div>
                <div class="field-group">
                  <label>Debit Posting Key</label>
                  <select class="sap-dk" data-idx="${idx}">
                    <option value="">-- Key --</option>
                    <option value="40">40 (Debit G/L)</option>
                    <option value="25">25 (Vendor Outgoing Dr)</option>
                    <option value="01">01 (Customer Invoice Dr)</option>
                  </select>
                </div>
                <div class="field-group">
                  <label>Credit Posting Key</label>
                  <select class="sap-ck" data-idx="${idx}">
                    <option value="">-- Key --</option>
                    <option value="50">50 (Credit G/L)</option>
                    <option value="31">31 (Vendor Invoice Cr)</option>
                  </select>
                </div>
              </div>
            </div>
          `).join("")}
        </div>
        <button class="btn btn-primary" id="btn-grade-sap" style="margin-top:1rem;" type="button">Execute &amp; Verify SAP Postings</button>
        <div id="sap-feedback"></div>
      `;

      el.querySelector("#btn-grade-sap").addEventListener("click", () => {
        let pts = 0;
        const notes = data.sapScenarios.map((sc, idx) => {
          const tc = el.querySelector(`.sap-tcode[data-idx="${idx}"]`).value;
          const dc = el.querySelector(`.sap-doc[data-idx="${idx}"]`).value;
          const dk = el.querySelector(`.sap-dk[data-idx="${idx}"]`).value;
          const ck = el.querySelector(`.sap-ck[data-idx="${idx}"]`).value;
          const ok = tc === sc.tcode && dc === sc.docType && dk === sc.debitKey && ck === sc.creditKey;
          if (ok) pts += 25;
          return `<li>${ok ? "&#10003;" : "&#10007;"} <strong>${sc.stepTitle}:</strong> ${sc.explanation}</li>`;
        });
        State.recordLabResult("tech-sap", "tech", "SAP FICO Transaction Flow Simulator", pts, 100);
        window.BComApp.Toast(`SAP FICO Simulator scored ${pts}/100`);
        el.querySelector("#sap-feedback").innerHTML = `
          <div class="feedback-box ${pts >= 75 ? "success" : "warning"}">
            <strong>SAP FICO Score: ${pts} / 100</strong>
            <ul style="margin:0.5rem 0 0;padding-left:1.2rem;">${notes.join("")}</ul>
          </div>
        `;
      });
    }

    // 3. Digital Marketing Campaign & ROI Planner
    function renderDigitalMktg(el) {
      el.innerHTML = `
        <div class="lab-grid-2">
          <div class="lab-panel-white">
            <h3>Performance Ad Funnel &amp; ROAS Simulator (Budget: ₹1,00,000)</h3>
            <p class="text-muted" style="font-size:0.84rem;">Allocate budget between Search Ads (CPC ₹25, Conv 4.5%) and Social Ads (CPC ₹12, Conv 2.0%) with Product AOV = ₹2,200. Target: achieve <strong>ROAS &ge; 3.2x</strong>.</p>
            <div style="display:grid;gap:0.75rem;margin-top:0.85rem;">
              <div>
                <div style="display:flex;justify-content:space-between;font-size:0.85rem;font-weight:600;">
                  <span>Google Search Budget</span><span id="dm-g-lbl">₹50,000</span>
                </div>
                <input type="range" id="dm-g-slider" min="0" max="100000" step="5000" value="50000" style="width:100%;" />
              </div>
              <div class="kpi-strip">
                <div class="kpi-box"><small>Total Clicks</small><strong id="dm-clicks">--</strong></div>
                <div class="kpi-box"><small>Total Orders</small><strong id="dm-orders">--</strong></div>
                <div class="kpi-box"><small>Blended CAC</small><strong id="dm-cac">--</strong></div>
                <div class="kpi-box"><small>Projected ROAS</small><strong id="dm-roas">--</strong></div>
              </div>
            </div>
          </div>

          <div class="lab-panel">
            <h3>Campaign Unit-Economics Quiz</h3>
            <div style="display:grid;gap:0.65rem;margin-top:0.65rem;">
              <div class="field-group">
                <label>If Ad Spend = ₹50,000 and Revenue = ₹2,00,000, what is ROAS?</label>
                <input type="number" step="0.1" id="dm-q1" placeholder="e.g. 4.0" />
              </div>
              <div class="field-group">
                <label>If 100 Orders cost ₹50,000 in ad spend, what is CAC (₹)?</label>
                <input type="number" id="dm-q2" placeholder="Spend / Customers" />
              </div>
            </div>
            <button class="btn btn-primary" id="btn-grade-dm" style="margin-top:1rem;" type="button">Submit Campaign Plan &amp; Metrics</button>
            <div id="dm-feedback"></div>
          </div>
        </div>
      `;

      let currentRoas = 0;
      function updateFunnel() {
        const gSpend = Number(el.querySelector("#dm-g-slider").value);
        const sSpend = 100000 - gSpend;
        el.querySelector("#dm-g-lbl").textContent = `${formatINR(gSpend)} (Social: ${formatINR(sSpend)})`;
        const gClicks = gSpend / 25;
        const sClicks = sSpend / 12;
        const orders = Math.round(gClicks * 0.045 + sClicks * 0.02);
        const rev = orders * 2200;
        currentRoas = rev / 100000;
        const cac = orders > 0 ? 100000 / orders : 0;

        el.querySelector("#dm-clicks").textContent = Math.round(gClicks + sClicks).toLocaleString("en-IN");
        el.querySelector("#dm-orders").textContent = orders;
        el.querySelector("#dm-cac").textContent = formatINR(cac);
        el.querySelector("#dm-roas").textContent = `${currentRoas.toFixed(2)}x`;
      }
      el.querySelector("#dm-g-slider").addEventListener("input", updateFunnel);
      updateFunnel();

      el.querySelector("#btn-grade-dm").addEventListener("click", () => {
        let score = 0;
        if (currentRoas >= 3.2) score += 40;
        if (Math.abs(Number(el.querySelector("#dm-q1").value) - 4.0) <= 0.1) score += 30;
        if (Number(el.querySelector("#dm-q2").value) === 500) score += 30;
        State.recordLabResult("tech-mktg", "tech", "Digital Marketing Campaign & ROI Planner", score, 100);
        window.BComApp.Toast(`Digital Marketing Lab scored ${score}/100`);
        el.querySelector("#dm-feedback").innerHTML = `
          <div class="feedback-box ${score >= 70 ? "success" : "warning"}">
            <strong>Campaign ROI Score: ${score} / 100</strong><br/>
            High-intent Search ads convert at 4.5% (ROAS ~3.96x vs Social 3.67x). ROAS = 2,00,000 / 50,000 = 4.0x; CAC = ₹500.
          </div>
        `;
      });
    }

    // 4. Live Financial Modeling Spreadsheet Sandbox
    function renderFinancialModel(el) {
      const inputs = {
        y1Rev: 100,
        growth: 20,
        ebitdaMargin: 25,
        taxRate: 25,
        capexPct: 5,
        wacc: 12,
        termGrowth: 4
      };

      el.innerHTML = `
        <div class="lab-grid-2">
          <div class="lab-panel-white">
            <h3>3-Year DCF Financial Model Sandbox (₹ Crores)</h3>
            <p class="text-muted" style="font-size:0.84rem;">Adjust model drivers in blue cells. Formula engine recalculates Revenue, EBITDA, NOPAT, Free Cash Flow (FCFF), Terminal Value, and Enterprise Value live.</p>
            <table class="sheet-grid" style="margin-top:0.75rem;">
              <thead><tr><th>Line Item</th><th>Driver / Year 1</th><th>Year 2</th><th>Year 3</th></tr></thead>
              <tbody>
                <tr>
                  <td>Revenue Growth %</td>
                  <td><input class="sheet-input fm-in" data-k="growth" type="number" value="${inputs.growth}" /></td>
                  <td class="num" id="fm-g2">20%</td><td class="num" id="fm-g3">20%</td>
                </tr>
                <tr>
                  <td>Revenue (₹ Cr)</td>
                  <td><input class="sheet-input fm-in" data-k="y1Rev" type="number" value="${inputs.y1Rev}" /></td>
                  <td class="num" id="fm-rev2">--</td><td class="num" id="fm-rev3">--</td>
                </tr>
                <tr>
                  <td>EBITDA (Margin <input class="sheet-input fm-in" data-k="ebitdaMargin" type="number" value="${inputs.ebitdaMargin}" style="width:55px;display:inline;" />%)</td>
                  <td class="num" id="fm-eb1">--</td><td class="num" id="fm-eb2">--</td><td class="num" id="fm-eb3">--</td>
                </tr>
                <tr>
                  <td>Less: Tax (25%) &amp; CapEx (<input class="sheet-input fm-in" data-k="capexPct" type="number" value="${inputs.capexPct}" style="width:45px;display:inline;" />% Rev)</td>
                  <td class="num" id="fm-ded1">--</td><td class="num" id="fm-ded2">--</td><td class="num" id="fm-ded3">--</td>
                </tr>
                <tr style="font-weight:700;background:#f8fafc;">
                  <td>Free Cash Flow (FCFF)</td>
                  <td class="num" id="fm-fcf1">--</td><td class="num" id="fm-fcf2">--</td><td class="num" id="fm-fcf3">--</td>
                </tr>
              </tbody>
            </table>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.65rem;margin-top:0.85rem;">
              <div class="field-group"><label>WACC (%)</label><input class="fm-in" data-k="wacc" type="number" step="0.5" value="${inputs.wacc}" /></div>
              <div class="field-group"><label>Terminal Growth g (%)</label><input class="fm-in" data-k="termGrowth" type="number" step="0.5" value="${inputs.termGrowth}" /></div>
            </div>
            <div class="kpi-strip" style="margin-top:0.85rem;">
              <div class="kpi-box"><small>PV of 3-Yr FCF</small><strong id="fm-pvfcf">--</strong></div>
              <div class="kpi-box"><small>PV of Terminal Value</small><strong id="fm-pvtv">--</strong></div>
              <div class="kpi-box"><small>Enterprise Value (EV)</small><strong id="fm-ev">--</strong></div>
            </div>
          </div>

          <div class="lab-panel">
            <h3>Valuation Analyst Verification Task</h3>
            <p class="text-muted" style="font-size:0.85rem;">Using the default base case (Y1 Rev ₹100 Cr, Growth 20%, EBITDA Margin 25%, CapEx 5%, WACC 12%, Terminal g 4%):</p>
            <div style="display:grid;gap:0.65rem;margin-top:0.75rem;">
              <div class="field-group"><label>1. Year 3 Projected Revenue (₹ Cr)</label><input type="number" id="fm-q1" placeholder="100 × 1.2 × 1.2" /></div>
              <div class="field-group"><label>2. Year 1 Free Cash Flow (₹ Cr)</label><input type="number" step="0.01" id="fm-q2" placeholder="EBITDA*(1-0.25) - CapEx" /></div>
              <div class="field-group"><label>3. Base-Case Enterprise Value (₹ Cr, ±3 Cr tolerance)</label><input type="number" step="0.1" id="fm-q3" placeholder="Check EV output" /></div>
            </div>
            <button class="btn btn-primary" id="btn-grade-fm" style="margin-top:1rem;" type="button">Verify DCF Model Answers</button>
            <div id="fm-feedback"></div>
          </div>
        </div>
      `;

      function recalcDCF() {
        const g = inputs.growth / 100;
        const m = inputs.ebitdaMargin / 100;
        const cap = inputs.capexPct / 100;
        const w = Math.max(inputs.wacc / 100, 0.02);
        const tg = Math.min(inputs.termGrowth / 100, w - 0.01);

        const r1 = inputs.y1Rev;
        const r2 = r1 * (1 + g);
        const r3 = r2 * (1 + g);
        const eb = [r1 * m, r2 * m, r3 * m];
        const fcf = [
          eb[0] * 0.75 - r1 * cap,
          eb[1] * 0.75 - r2 * cap,
          eb[2] * 0.75 - r3 * cap
        ];
        const pvFCF = fcf[0] / (1 + w) + fcf[1] / Math.pow(1 + w, 2) + fcf[2] / Math.pow(1 + w, 3);
        const tv = (fcf[2] * (1 + tg)) / (w - tg);
        const pvTV = tv / Math.pow(1 + w, 3);
        const ev = pvFCF + pvTV;

        el.querySelector("#fm-g2").textContent = `${inputs.growth}%`;
        el.querySelector("#fm-g3").textContent = `${inputs.growth}%`;
        el.querySelector("#fm-rev2").textContent = r2.toFixed(1);
        el.querySelector("#fm-rev3").textContent = r3.toFixed(1);
        el.querySelector("#fm-eb1").textContent = eb[0].toFixed(2);
        el.querySelector("#fm-eb2").textContent = eb[1].toFixed(2);
        el.querySelector("#fm-eb3").textContent = eb[2].toFixed(2);
        el.querySelector("#fm-ded1").textContent = (eb[0] * 0.25 + r1 * cap).toFixed(2);
        el.querySelector("#fm-ded2").textContent = (eb[1] * 0.25 + r2 * cap).toFixed(2);
        el.querySelector("#fm-ded3").textContent = (eb[2] * 0.25 + r3 * cap).toFixed(2);
        el.querySelector("#fm-fcf1").textContent = fcf[0].toFixed(2);
        el.querySelector("#fm-fcf2").textContent = fcf[1].toFixed(2);
        el.querySelector("#fm-fcf3").textContent = fcf[2].toFixed(2);
        el.querySelector("#fm-pvfcf").textContent = `₹${pvFCF.toFixed(2)} Cr`;
        el.querySelector("#fm-pvtv").textContent = `₹${pvTV.toFixed(2)} Cr`;
        el.querySelector("#fm-ev").textContent = `₹${ev.toFixed(2)} Cr`;
      }

      el.querySelectorAll(".fm-in").forEach((inp) => {
        inp.addEventListener("input", () => {
          inputs[inp.dataset.k] = Number(inp.value) || 0;
          recalcDCF();
        });
      });
      recalcDCF();

      el.querySelector("#btn-grade-fm").addEventListener("click", () => {
        // Base case: Y3 Rev = 144, Y1 FCF = 25*0.75 - 5 = 13.75, Y2 FCF = 16.5, Y3 FCF = 19.8 -> EV ≈ 222.74 Cr
        const r1 = el.querySelector("#fm-q1").value.trim();
        const r2 = el.querySelector("#fm-q2").value.trim();
        const r3 = el.querySelector("#fm-q3").value.trim();
        const q1 = Number(r1);
        const q2 = Number(r2);
        const q3 = Number(r3);
        let score = 0;
        if (r1 !== "" && Number.isFinite(q1) && Math.abs(q1 - 144) <= 1) score += 30;
        if (r2 !== "" && Number.isFinite(q2) && Math.abs(q2 - 13.75) <= 0.25) score += 35;
        if (r3 !== "" && Number.isFinite(q3) && Math.abs(q3 - 222.74) <= 3.5) score += 35;
        State.recordLabResult("tech-model", "tech", "Live Financial Modeling Spreadsheet", score, 100);
        window.BComApp.Toast(`Financial Modeling Lab scored ${score}/100`);
        el.querySelector("#fm-feedback").innerHTML = `
          <div class="feedback-box ${score >= 65 ? "success" : "warning"}">
            <strong>DCF Model Score: ${score} / 100</strong><br/>
            Base Case: Y3 Revenue = <strong>₹144.0 Cr</strong> | Y1 FCFF = <strong>₹13.75 Cr</strong> | Enterprise Value = <strong>₹222.74 Cr</strong>.
          </div>
        `;
      });
    }

    renderShell();
  }

  window.BComApp.Labs = window.BComApp.Labs || {};
  window.BComApp.Labs.tech = renderTechLab;
})();
