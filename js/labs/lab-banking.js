(function () {
  "use strict";
  window.BComApp = window.BComApp || {};

  function formatINR(num) {
    return "₹" + Math.round(Number(num || 0)).toLocaleString("en-IN");
  }

  function renderBankingLab(container, initialSubTab) {
    const data = window.BComApp.BANKING_DATA;
    const State = window.BComApp.State;
    const subtabs = [
      { id: "bank-loan", label: "1. Loan & Credit Risk Simulator" },
      { id: "bank-ops", label: "2. Banking Ops & Advisory Desk" },
      { id: "bank-ins", label: "3. Insurance Underwriting Calc" },
      { id: "bank-wealth", label: "4. Wealth Portfolio Builder" },
      { id: "banking-qbank", label: "5. Practical Bank (110 Qs)" }
    ];
    let activeTab = subtabs.some((t) => t.id === initialSubTab) ? initialSubTab : "bank-loan";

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
        <div id="bank-sub-body"></div>
      `;
      container.querySelectorAll(".lab-subtab").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeTab = btn.dataset.sub;
          renderShell();
        });
      });

      const body = container.querySelector("#bank-sub-body");
      if (activeTab === "bank-loan") renderLoanSim(body);
      if (activeTab === "bank-ops") renderOpsAdvisory(body);
      if (activeTab === "bank-ins") renderUnderwriting(body);
      if (activeTab === "bank-wealth") renderWealthBuilder(body);
      if (activeTab === "banking-qbank") window.BComApp.renderQuestionBank(body, "banking", "Banking & Insurance");
    }

    // 1. Loan Approval & Credit Risk Simulator
    function renderLoanSim(el) {
      el.innerHTML = `
        <div class="lab-grid-2">
          <div>
            <h3>Credit Committee — Loan Underwriting Queue</h3>
            <p class="text-muted">Compute FOIR = (Existing EMIs + Proposed EMI) / Net Monthly Income. Benchmark rules: FOIR &le; 50%, CIBIL &ge; 700, DSCR &ge; 1.25x, LTV &le; 80%.</p>
            <div style="display:grid;gap:0.85rem;margin-top:0.85rem;">
              ${data.loanCases.map((c, idx) => {
                const foir = (((c.existingEmis + c.proposedEmi) / c.monthlyNetIncome) * 100).toFixed(1);
                return `
                  <div class="lab-panel-white">
                    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;">
                      <strong>${c.applicant}</strong>
                      <span class="tag">${c.loanType}</span>
                    </div>
                    <div class="kpi-strip" style="margin-top:0.65rem;">
                      <div class="kpi-box"><small>Monthly Income</small><strong>${formatINR(c.monthlyNetIncome)}</strong></div>
                      <div class="kpi-box"><small>Total EMIs</small><strong>${formatINR(c.existingEmis + c.proposedEmi)}</strong></div>
                      <div class="kpi-box"><small>Computed FOIR</small><strong>${foir}%</strong></div>
                      <div class="kpi-box"><small>CIBIL / DSCR / LTV</small><strong>${c.cibil} / ${c.dscr}x / ${c.ltv}%</strong></div>
                    </div>
                    <p style="font-size:0.84rem;color:var(--text-muted);">${c.notes}</p>
                    <div class="field-group">
                      <label>Sanction Decision:</label>
                      <select class="loan-decision" data-idx="${idx}">
                        <option value="">-- Select Credit Verdict --</option>
                        <option value="Approve">Approve (Standard Sanction)</option>
                        <option value="Approve with Conditions">Approve with Conditions (Mitigant Required)</option>
                        <option value="Reject">Reject (High Default Risk)</option>
                      </select>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
            <button class="btn btn-primary" id="btn-submit-credit" style="margin-top:1rem;" type="button">Submit Credit Committee Decisions</button>
            <div id="loan-feedback"></div>
          </div>

          <div class="lab-panel">
            <h3>Interactive EMI &amp; FOIR Sandbox</h3>
            <p class="text-muted" style="font-size:0.84rem;">Test how loan tenure and interest rate impact a borrower's EMI and FOIR.</p>
            <div style="display:grid;gap:0.65rem;margin-top:0.75rem;">
              <div class="field-group"><label>Loan Amount (₹)</label><input type="number" id="calc-p" value="2500000" /></div>
              <div class="field-group"><label>Interest Rate (% p.a.)</label><input type="number" step="0.1" id="calc-r" value="9.2" /></div>
              <div class="field-group"><label>Tenure (Months)</label><input type="number" id="calc-n" value="60" /></div>
              <div class="field-group"><label>Net Monthly Income (₹)</label><input type="number" id="calc-inc" value="120000" /></div>
            </div>
            <div class="kpi-box" style="margin-top:0.85rem;">
              <small>Estimated Monthly EMI &amp; FOIR</small>
              <strong id="calc-emi-out">--</strong>
            </div>
          </div>
        </div>
      `;

      function recalcEmi() {
        const P = Math.max(0, Number(el.querySelector("#calc-p").value) || 0);
        const annualR = Math.max(0, Number(el.querySelector("#calc-r").value) || 0);
        const N = Math.max(1, Number(el.querySelector("#calc-n").value) || 1);
        const inc = Math.max(1, Number(el.querySelector("#calc-inc").value) || 1);
        const r = annualR / 12 / 100;
        const emi = r > 0 ? (P * r * Math.pow(1 + r, N)) / (Math.pow(1 + r, N) - 1) : P / N;
        const foir = ((emi / inc) * 100).toFixed(1);
        el.querySelector("#calc-emi-out").textContent = `${formatINR(emi)} / mo (${foir}% FOIR)`;
      }
      ["#calc-p", "#calc-r", "#calc-n", "#calc-inc"].forEach((id) => el.querySelector(id).addEventListener("input", recalcEmi));
      recalcEmi();

      el.querySelector("#btn-submit-credit").addEventListener("click", () => {
        let correct = 0;
        const notes = data.loanCases.map((c, idx) => {
          const picked = el.querySelector(`.loan-decision[data-idx="${idx}"]`).value;
          const ok = picked === c.expectedDecision;
          if (ok) correct++;
          return `<li>${ok ? "&#10003;" : "&#10007;"} <strong>${c.applicant}:</strong> ${c.expectedDecision} — ${c.rationale}</li>`;
        });
        const score = Math.round((correct / data.loanCases.length) * 100);
        State.recordLabResult("bank-loan", "banking", "Loan Approval & Credit Risk Simulator", score, 100);
        window.BComApp.Toast(`Credit Simulator graded: ${score}/100`);
        el.querySelector("#loan-feedback").innerHTML = `
          <div class="feedback-box ${score >= 67 ? "success" : "warning"}">
            <strong>Credit Committee Score: ${score} / 100</strong>
            <ul style="margin:0.5rem 0 0;padding-left:1.2rem;">${notes.join("")}</ul>
          </div>
        `;
      });
    }

    // 2. Banking Ops & Customer Advisory
    function renderOpsAdvisory(el) {
      el.innerHTML = `
        <h3>Branch Operations &amp; Relationship Advisory Desk</h3>
        <p class="text-muted">Handle 4 real-world branch compliance and customer suitability situations.</p>
        <div style="display:grid;gap:0.85rem;margin-top:0.85rem;">
          ${data.advisoryScenarios.map((sc, idx) => `
            <div class="lab-panel-white">
              <strong>${idx + 1}. ${sc.title}</strong>
              <p style="margin:0.35rem 0 0.6rem;">${sc.prompt}</p>
              <div style="display:grid;gap:0.4rem;">
                ${sc.options.map((opt, oIdx) => `
                  <label style="display:flex;gap:0.5rem;align-items:flex-start;font-size:0.88rem;cursor:pointer;">
                    <input type="radio" name="adv-${idx}" value="${oIdx}" />
                    <span>${opt}</span>
                  </label>
                `).join("")}
              </div>
            </div>
          `).join("")}
        </div>
        <button class="btn btn-primary" id="btn-grade-ops" style="margin-top:1rem;" type="button">Evaluate Advisory Responses</button>
        <div id="ops-feedback"></div>
      `;

      el.querySelector("#btn-grade-ops").addEventListener("click", () => {
        let right = 0;
        const items = data.advisoryScenarios.map((sc, idx) => {
          const checked = el.querySelector(`input[name="adv-${idx}"]:checked`);
          const ok = checked && Number(checked.value) === sc.correctIdx;
          if (ok) right++;
          return `<li>${ok ? "&#10003;" : "&#10007;"} <strong>${sc.title}:</strong> ${sc.explanation}</li>`;
        });
        const score = Math.round((right / data.advisoryScenarios.length) * 100);
        State.recordLabResult("bank-ops", "banking", "Banking Operations & Advisory Desk", score, 100);
        window.BComApp.Toast(`Branch & Advisory Desk: ${score}/100`);
        el.querySelector("#ops-feedback").innerHTML = `
          <div class="feedback-box ${score >= 75 ? "success" : "warning"}">
            <strong>Score: ${score} / 100</strong>
            <ul style="margin:0.5rem 0 0;padding-left:1.2rem;">${items.join("")}</ul>
          </div>
        `;
      });
    }

    // 3. Insurance Underwriting Premium Calculator
    function renderUnderwriting(el) {
      el.innerHTML = `
        <div class="lab-grid-2">
          <div class="lab-panel">
            <h3>Live Term Insurance Underwriting Calculator</h3>
            <p class="text-muted" style="font-size:0.85rem;">Adjust applicant risk factors to compute Risk Loading % and Annual Premium (incl. 18% GST).</p>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem;margin-top:0.75rem;">
              <div class="field-group"><label>Applicant Age</label><input type="number" id="uw-age" value="32" /></div>
              <div class="field-group"><label>Sum Assured (₹ Lakhs)</label><input type="number" id="uw-sum" value="100" /></div>
              <div class="field-group">
                <label>Tobacco / Smoker</label>
                <select id="uw-smoke"><option value="no">Non-Smoker (0%)</option><option value="yes">Smoker (+40%)</option></select>
              </div>
              <div class="field-group">
                <label>BMI Category</label>
                <select id="uw-bmi"><option value="0">Normal 18.5–25 (0%)</option><option value="15">Overweight 25–30 (+15%)</option><option value="30">Obese 30+ (+30%)</option></select>
              </div>
              <div class="field-group">
                <label>Occupation Risk</label>
                <select id="uw-occ"><option value="0">Desk / Low Hazard (0%)</option><option value="25">Field / High Hazard (+25%)</option></select>
              </div>
            </div>
            <div class="kpi-strip" style="margin-top:1rem;">
              <div class="kpi-box"><small>Total Risk Loading</small><strong id="uw-load-out">0%</strong></div>
              <div class="kpi-box"><small>Annual Premium (incl. 18% GST)</small><strong id="uw-prem-out">--</strong></div>
              <div class="kpi-box"><small>Underwriting Class</small><strong id="uw-class-out">Standard</strong></div>
            </div>
          </div>

          <div class="lab-panel-white">
            <h3>Underwriting Case Assessment</h3>
            <p class="text-muted" style="font-size:0.85rem;">Use the underwriting rules (Smoker +40%, High Hazard +25%, Overweight +15%) to classify these 2 proposals:</p>
            ${data.insuranceCases.map((ic, idx) => `
              <div style="border-top:1px solid var(--border-light);padding-top:0.75rem;margin-top:0.75rem;">
                <p style="font-weight:600;font-size:0.88rem;">Case ${idx + 1}: ${ic.applicant}</p>
                <select class="uw-case-ans" data-idx="${idx}">
                  <option value="">-- Select Underwriting Decision --</option>
                  <option value="Standard Acceptance">Standard Acceptance (0% Loading)</option>
                  <option value="Rated-Up (Loading Applied)">Rated-Up (Mortality Loading Applied)</option>
                  <option value="Declined">Declined</option>
                </select>
              </div>
            `).join("")}
            <button class="btn btn-primary" id="btn-grade-uw" style="margin-top:1rem;" type="button">Submit Underwriting Decisions</button>
            <div id="uw-feedback"></div>
          </div>
        </div>
      `;

      function calcUW() {
        const age = Math.max(18, Number(el.querySelector("#uw-age").value) || 30);
        const sumL = Math.max(1, Number(el.querySelector("#uw-sum").value) || 50);
        const smoke = el.querySelector("#uw-smoke").value === "yes" ? 40 : 0;
        const bmi = Number(el.querySelector("#uw-bmi").value) || 0;
        const occ = Number(el.querySelector("#uw-occ").value) || 0;
        const basePerLakh = age < 35 ? 95 : age < 45 ? 160 : 260;
        const totalLoad = smoke + bmi + occ;
        const netPrem = sumL * basePerLakh * (1 + totalLoad / 100);
        const finalPrem = netPrem * 1.18;
        el.querySelector("#uw-load-out").textContent = `+${totalLoad}%`;
        el.querySelector("#uw-prem-out").textContent = formatINR(finalPrem);
        el.querySelector("#uw-class-out").textContent = totalLoad === 0 ? "Standard" : totalLoad <= 50 ? "Rated-Up" : "Sub-Standard";
      }
      ["#uw-age", "#uw-sum", "#uw-smoke", "#uw-bmi", "#uw-occ"].forEach((s) => {
        const node = el.querySelector(s);
        node.addEventListener("input", calcUW);
        node.addEventListener("change", calcUW);
      });
      calcUW();

      el.querySelector("#btn-grade-uw").addEventListener("click", () => {
        let okCount = 0;
        data.insuranceCases.forEach((ic, idx) => {
          if (el.querySelector(`.uw-case-ans[data-idx="${idx}"]`).value === ic.expectedDecision) okCount++;
        });
        const score = Math.round((okCount / data.insuranceCases.length) * 100);
        State.recordLabResult("bank-ins", "banking", "Insurance Underwriting Calculator", score, 100);
        window.BComApp.Toast(`Underwriting Lab scored ${score}/100`);
        el.querySelector("#uw-feedback").innerHTML = `
          <div class="feedback-box ${score === 100 ? "success" : "warning"}">
            <strong>Score: ${score} / 100</strong><br/>
            Case 1 is Standard Acceptance (low risk, non-smoker, normal BMI). Case 2 requires Rated-Up mortality loading (Smoker +40%, Overweight +15%, Commercial Driver +25%).
          </div>
        `;
      });
    }

    // 4. Wealth Portfolio Builder
    function renderWealthBuilder(el) {
      let selectedProfileIdx = 0;
      const alloc = { equity: 65, debt: 20, gold: 10, liquid: 5 };

      el.innerHTML = `
        <div class="lab-grid-2">
          <div class="lab-panel-white">
            <h3>Client Asset Allocation Studio (₹10,00,000 Corpus)</h3>
            <div class="field-group" style="margin-top:0.65rem;">
              <label>Select Client Risk Profile:</label>
              <select id="wp-profile">
                ${data.wealthProfiles.map((p, i) => `<option value="${i}">${p.name} — ${p.goal}</option>`).join("")}
              </select>
            </div>
            <div style="display:grid;gap:0.75rem;margin-top:1rem;">
              ${[
                { key: "equity", label: "Equity Mutual Funds (Exp. 12.5% CAGR)", color: "#1d4ed8" },
                { key: "debt", label: "Debt / Corporate & G-Sec Bonds (Exp. 7.2% CAGR)", color: "#059669" },
                { key: "gold", label: "Gold ETF Hedge (Exp. 8.0% CAGR)", color: "#d97706" },
                { key: "liquid", label: "Liquid Emergency Fund (Exp. 6.0% CAGR)", color: "#64748b" }
              ].map((a) => `
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:0.85rem;font-weight:600;">
                    <span>${a.label}</span>
                    <span id="wp-val-${a.key}">${alloc[a.key]}%</span>
                  </div>
                  <input type="range" min="0" max="100" step="5" value="${alloc[a.key]}" class="wp-slider" data-key="${a.key}" style="width:100%;accent-color:${a.color};" />
                </div>
              `).join("")}
            </div>
            <button class="btn btn-primary" id="btn-validate-portfolio" style="margin-top:1rem;" type="button">Evaluate Client Portfolio Fit</button>
            <div id="wp-feedback"></div>
          </div>

          <div class="lab-panel">
            <h3>Live Allocation &amp; Projected Corpus</h3>
            <div style="display:flex;justify-content:center;margin:1rem 0;">
              <svg id="wp-donut" width="210" height="210" viewBox="0 0 42 42" role="img" aria-label="Asset Allocation Donut Chart"></svg>
            </div>
            <div class="kpi-strip">
              <div class="kpi-box"><small>Allocation Total</small><strong id="wp-sum">100%</strong></div>
              <div class="kpi-box"><small>Blended CAGR</small><strong id="wp-cagr">--</strong></div>
              <div class="kpi-box"><small>10-Yr Projected Value</small><strong id="wp-fv">--</strong></div>
            </div>
          </div>
        </div>
      `;

      function updateChart() {
        const total = alloc.equity + alloc.debt + alloc.gold + alloc.liquid;
        el.querySelector("#wp-sum").textContent = `${total}%`;
        el.querySelector("#wp-sum").style.color = total === 100 ? "#15803d" : "#b91c1c";

        const cagr = total > 0
          ? (alloc.equity * 12.5 + alloc.debt * 7.2 + alloc.gold * 8.0 + alloc.liquid * 6.0) / total
          : 0;
        const fv = 1000000 * Math.pow(1 + cagr / 100, 10);
        el.querySelector("#wp-cagr").textContent = `${cagr.toFixed(2)}%`;
        el.querySelector("#wp-fv").textContent = formatINR(fv);

        const segs = [
          { val: alloc.equity, color: "#1d4ed8" },
          { val: alloc.debt, color: "#059669" },
          { val: alloc.gold, color: "#d97706" },
          { val: alloc.liquid, color: "#64748b" }
        ];
        const svg = el.querySelector("#wp-donut");
        let offset = 25;
        const norm = total > 0 ? total : 100;
        const circles = segs.map((s) => {
          const pct = (s.val / norm) * 100;
          const dash = `${pct} ${100 - pct}`;
          const c = `<circle cx="21" cy="21" r="15.9155" fill="transparent" stroke="${s.color}" stroke-width="6" stroke-dasharray="${dash}" stroke-dashoffset="${offset}"></circle>`;
          offset -= pct;
          return c;
        }).join("");
        svg.innerHTML = `<circle cx="21" cy="21" r="15.9155" fill="#fff" stroke="#e2e8f0" stroke-width="6"></circle>${circles}`;
      }

      el.querySelectorAll(".wp-slider").forEach((sl) => {
        sl.addEventListener("input", () => {
          const k = sl.dataset.key;
          alloc[k] = Number(sl.value);
          el.querySelector(`#wp-val-${k}`).textContent = `${alloc[k]}%`;
          updateChart();
        });
      });

      el.querySelector("#wp-profile").addEventListener("change", (e) => {
        selectedProfileIdx = Number(e.target.value);
      });

      el.querySelector("#btn-validate-portfolio").addEventListener("click", () => {
        const p = data.wealthProfiles[selectedProfileIdx];
        const total = alloc.equity + alloc.debt + alloc.gold + alloc.liquid;
        if (total !== 100) {
          el.querySelector("#wp-feedback").innerHTML = `<div class="feedback-box danger">Allocation must total exactly <strong>100%</strong> (currently ${total}%).</div>`;
          return;
        }
        let score = 20;
        const checks = [
          { name: "Equity", val: alloc.equity, min: p.targetEquityMin, max: p.targetEquityMax },
          { name: "Debt", val: alloc.debt, min: p.targetDebtMin, max: p.targetDebtMax },
          { name: "Gold", val: alloc.gold, min: p.targetGoldMin, max: p.targetGoldMax },
          { name: "Liquid", val: alloc.liquid, min: p.targetLiquidMin, max: p.targetLiquidMax }
        ];
        const notes = checks.map((c) => {
          const ok = c.val >= c.min && c.val <= c.max;
          if (ok) score += 20;
          return `<li>${ok ? "&#10003;" : "&#10007;"} <strong>${c.name}:</strong> ${c.val}% (Recommended band: ${c.min}%–${c.max}%)</li>`;
        });
        State.recordLabResult("bank-wealth", "banking", "Wealth Portfolio Builder", score, 100);
        window.BComApp.Toast(`Wealth Portfolio scored ${score}/100`);
        el.querySelector("#wp-feedback").innerHTML = `
          <div class="feedback-box ${score >= 80 ? "success" : "warning"}">
            <strong>Suitability Score for ${p.name}: ${score} / 100</strong>
            <ul style="margin:0.5rem 0 0;padding-left:1.2rem;">${notes.join("")}</ul>
          </div>
        `;
      });

      updateChart();
    }

    renderShell();
  }

  window.BComApp.Labs = window.BComApp.Labs || {};
  window.BComApp.Labs.banking = renderBankingLab;
})();
