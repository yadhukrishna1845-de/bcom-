(function () {
  "use strict";
  window.BComApp = window.BComApp || {};

  function formatINR(num) {
    return "₹" + Number(num || 0).toLocaleString("en-IN");
  }

  function renderAccountingLab(container, initialSubTab) {
    const data = window.BComApp.ACCOUNTING_DATA;
    const State = window.BComApp.State;
    const subtabs = [
      { id: "acc-ledger", label: "1. Bookkeeping & Ledger" },
      { id: "acc-tax", label: "2. GST & Income Tax Workbench" },
      { id: "acc-ratios", label: "3. Financial Ratio Analyzer" },
      { id: "acc-audit", label: "4. Audit Error-Spotting" },
      { id: "accounting-qbank", label: "5. Practical Bank (110 Qs)" }
    ];
    let activeTab = subtabs.some((t) => t.id === initialSubTab) ? initialSubTab : "acc-ledger";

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
        <div id="acc-sub-body"></div>
      `;

      container.querySelectorAll(".lab-subtab").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeTab = btn.dataset.sub;
          renderShell();
        });
      });

      const body = container.querySelector("#acc-sub-body");
      if (activeTab === "acc-ledger") renderLedgerSim(body);
      if (activeTab === "acc-tax") renderTaxWorkbench(body);
      if (activeTab === "acc-ratios") renderRatioAnalyzer(body);
      if (activeTab === "acc-audit") renderAuditChallenge(body);
      if (activeTab === "accounting-qbank") window.BComApp.renderQuestionBank(body, "accounting", "Accounting & Finance");
    }

    // 1. Bookkeeping & Ledger Simulator
    function renderLedgerSim(el) {
      const userEntries = data.vouchers.map((v) => ({
        id: v.id,
        debit: "",
        credit: "",
        amount: ""
      }));

      el.innerHTML = `
        <div class="lab-grid-2">
          <div>
            <h3>Double-Entry Journal Posting Workbench</h3>
            <p class="text-muted">Post Debit, Credit, and Amount (₹) for each April business voucher. Watch the live Trial Balance update automatically.</p>
            <div id="journal-voucher-list" style="display:grid;gap:0.75rem;margin-top:0.85rem;">
              ${data.vouchers.map((v, idx) => `
                <div class="lab-panel-white" data-vidx="${idx}">
                  <div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:0.35rem;">
                    <strong>Voucher #${idx + 1} (${v.date})</strong>
                    <span class="tag">Double Entry</span>
                  </div>
                  <p style="font-size:0.88rem;margin-bottom:0.6rem;">${v.narration}</p>
                  <div class="jv-row-grid">
                    <div class="field-group">
                      <label>Debit Account (Dr.)</label>
                      <select class="jv-debit" data-idx="${idx}">
                        <option value="">-- Select Dr --</option>
                        ${data.accountOptions.map((a) => `<option value="${a}">${a}</option>`).join("")}
                      </select>
                    </div>
                    <div class="field-group">
                      <label>Credit Account (Cr.)</label>
                      <select class="jv-credit" data-idx="${idx}">
                        <option value="">-- Select Cr --</option>
                        ${data.accountOptions.map((a) => `<option value="${a}">${a}</option>`).join("")}
                      </select>
                    </div>
                    <div class="field-group">
                      <label>Amount (₹)</label>
                      <input type="number" class="jv-amt" data-idx="${idx}" placeholder="e.g. 50000" />
                    </div>
                  </div>
                </div>
              `).join("")}
            </div>
            <div style="display:flex;gap:0.6rem;margin-top:1rem;flex-wrap:wrap;">
              <button class="btn btn-primary" id="btn-verify-journal" type="button">Post &amp; Grade Journal</button>
              <button class="btn btn-outline" id="btn-autofill-sample" type="button">Autofill Demo Hint (Voucher 1)</button>
            </div>
            <div id="journal-feedback"></div>
          </div>

          <div class="lab-panel">
            <h3>Live Trial Balance Preview</h3>
            <p class="text-muted" style="font-size:0.84rem;">Updates as you enter Debit/Credit accounts and amounts.</p>
            <div id="live-trial-balance"></div>
          </div>
        </div>
      `;

      function updateTrialBalance() {
        const balances = {};
        userEntries.forEach((e) => {
          const amt = Number(e.amount) || 0;
          if (amt <= 0) return;
          if (e.debit) {
            balances[e.debit] = balances[e.debit] || { dr: 0, cr: 0 };
            balances[e.debit].dr += amt;
          }
          if (e.credit) {
            balances[e.credit] = balances[e.credit] || { dr: 0, cr: 0 };
            balances[e.credit].cr += amt;
          }
        });
        const rows = Object.entries(balances);
        let totalDr = 0;
        let totalCr = 0;
        rows.forEach(([, v]) => {
          totalDr += v.dr;
          totalCr += v.cr;
        });

        const tbEl = el.querySelector("#live-trial-balance");
        if (!rows.length) {
          tbEl.innerHTML = `<p class="text-muted">Start selecting accounts and amounts to see live ledger postings.</p>`;
          return;
        }
        tbEl.innerHTML = `
          <table class="data-table">
            <thead><tr><th>Ledger Account</th><th>Debit (₹)</th><th>Credit (₹)</th></tr></thead>
            <tbody>
              ${rows.map(([acc, v]) => `
                <tr>
                  <td>${acc}</td>
                  <td class="num">${v.dr ? formatINR(v.dr) : "-"}</td>
                  <td class="num">${v.cr ? formatINR(v.cr) : "-"}</td>
                </tr>
              `).join("")}
              <tr style="font-weight:800;background:#f8fafc;">
                <td>Total</td>
                <td class="num">${formatINR(totalDr)}</td>
                <td class="num">${formatINR(totalCr)}</td>
              </tr>
            </tbody>
          </table>
          <p style="margin-top:0.6rem;font-size:0.84rem;font-weight:700;color:${totalDr === totalCr && totalDr > 0 ? "#15803d" : "#b45309"};">
            ${totalDr === totalCr && totalDr > 0 ? "Trial Balance Matched (Dr = Cr)" : "Awaiting balanced entries"}
          </p>
        `;
      }

      el.querySelectorAll(".jv-debit").forEach((s) => {
        s.addEventListener("change", () => {
          userEntries[Number(s.dataset.idx)].debit = s.value;
          updateTrialBalance();
        });
      });
      el.querySelectorAll(".jv-credit").forEach((s) => {
        s.addEventListener("change", () => {
          userEntries[Number(s.dataset.idx)].credit = s.value;
          updateTrialBalance();
        });
      });
      el.querySelectorAll(".jv-amt").forEach((inp) => {
        inp.addEventListener("input", () => {
          userEntries[Number(inp.dataset.idx)].amount = inp.value;
          updateTrialBalance();
        });
      });

      el.querySelector("#btn-autofill-sample").addEventListener("click", () => {
        const v0 = data.vouchers[0];
        userEntries[0] = { id: v0.id, debit: v0.debitAccount, credit: v0.creditAccount, amount: String(v0.amount) };
        el.querySelector('.jv-debit[data-idx="0"]').value = v0.debitAccount;
        el.querySelector('.jv-credit[data-idx="0"]').value = v0.creditAccount;
        el.querySelector('.jv-amt[data-idx="0"]').value = v0.amount;
        updateTrialBalance();
      });

      el.querySelector("#btn-verify-journal").addEventListener("click", () => {
        let score = 0;
        const notes = [];
        data.vouchers.forEach((v, idx) => {
          const u = userEntries[idx];
          const ok = u.debit === v.debitAccount && u.credit === v.creditAccount && Number(u.amount) === v.amount;
          if (ok) {
            score += 20;
            notes.push(`<li><strong>Voucher #${idx + 1}:</strong> Correct (${v.debitAccount} Dr. / ${v.creditAccount} Cr. ${formatINR(v.amount)})</li>`);
          } else {
            notes.push(`<li><strong>Voucher #${idx + 1}:</strong> Expected <em>Dr. ${v.debitAccount}</em> / <em>Cr. ${v.creditAccount}</em> for ${formatINR(v.amount)}</li>`);
          }
        });

        State.recordLabResult("acc-ledger", "accounting", "Bookkeeping & Ledger Simulator", score, 100);
        window.BComApp.Toast(`Journal graded: ${score}/100 saved to Dashboard!`);
        el.querySelector("#journal-feedback").innerHTML = `
          <div class="feedback-box ${score >= 80 ? "success" : score >= 40 ? "warning" : "danger"}">
            <strong>Score: ${score} / 100</strong>
            <ul style="margin:0.5rem 0 0;padding-left:1.2rem;">${notes.join("")}</ul>
          </div>
        `;
        renderShellAfterScore(el, "acc-ledger");
      });

      updateTrialBalance();
    }

    // 2. GST & Income Tax Workbench
    function renderTaxWorkbench(el) {
      el.innerHTML = `
        <div class="lab-grid-2">
          <div class="lab-panel-white">
            <h3>Part A: GSTR-3B Monthly Tax Liability Case</h3>
            <p class="text-muted" style="font-size:0.86rem;">Client: <strong>Horizon Electronics (Maharashtra)</strong></p>
            <ul style="font-size:0.88rem;padding-left:1.15rem;">
              <li>Intra-state Taxable Sales: <strong>₹10,00,000</strong> @ 18% GST (9% CGST + 9% SGST)</li>
              <li>Inter-state Taxable Sales: <strong>₹4,00,000</strong> @ 18% IGST</li>
              <li>Eligible Input Tax Credit (GSTR-2B): IGST <strong>₹45,000</strong>, CGST <strong>₹60,000</strong>, SGST <strong>₹60,000</strong></li>
            </ul>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.65rem;margin-top:0.75rem;">
              <div class="field-group">
                <label>Total Output GST (₹)</label>
                <input type="number" id="gst-output" placeholder="Total Output CGST+SGST+IGST" />
              </div>
              <div class="field-group">
                <label>Total Eligible ITC (₹)</label>
                <input type="number" id="gst-itc" placeholder="Sum of eligible ITC" />
              </div>
              <div class="field-group">
                <label>Net Cash GST Payable (₹)</label>
                <input type="number" id="gst-net" placeholder="Output minus ITC" />
              </div>
            </div>
          </div>

          <div class="lab-panel-white">
            <h3>Part B: Individual Income Tax Case (Salaried)</h3>
            <p class="text-muted" style="font-size:0.86rem;">Client: <strong>Megha Kapoor (Age 32)</strong> — FY 2024-25</p>
            <ul style="font-size:0.88rem;padding-left:1.15rem;">
              <li>Gross Salary: <strong>₹11,75,000</strong></li>
              <li>Standard Deduction (New Regime): <strong>₹75,000</strong></li>
              <li>Under New Tax Regime (Sec 115BAC): 0–3L: Nil | 3–7L: 5% | 7–10L: 10% | 10–12L: 15% (plus 4% Cess)</li>
            </ul>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.65rem;margin-top:0.75rem;">
              <div class="field-group">
                <label>Net Taxable Income (₹)</label>
                <input type="number" id="it-taxable" placeholder="Gross - Std Deduction" />
              </div>
              <div class="field-group">
                <label>Tax Before Cess (₹)</label>
                <input type="number" id="it-slabtax" placeholder="Slab computation" />
              </div>
              <div class="field-group">
                <label>Total Tax incl. 4% Cess (₹)</label>
                <input type="number" id="it-total" placeholder="Tax × 1.04" />
              </div>
            </div>
          </div>
        </div>
        <div style="margin-top:1rem;display:flex;gap:0.65rem;flex-wrap:wrap;">
          <button class="btn btn-primary" id="btn-grade-tax" type="button">Verify GST &amp; Income Tax Return</button>
          <button class="btn btn-outline" id="btn-tax-calc-helper" type="button">Show Slab Breakdown Hint</button>
        </div>
        <div id="tax-feedback"></div>
      `;

      el.querySelector("#btn-tax-calc-helper").addEventListener("click", () => {
        el.querySelector("#tax-feedback").innerHTML = `
          <div class="feedback-box warning">
            <strong>Hint:</strong><br/>
            GST: 18% of ₹10L = ₹1,80,000 (90k CGST + 90k SGST) + 18% of ₹4L = ₹72,000 IGST.<br/>
            Income Tax: ₹11,75,000 - ₹75,000 = ₹11,00,000. Slabs: 0–3L (0) + 3–7L (4L × 5% = 20,000) + 7–10L (3L × 10% = 30,000) + 10–11L (1L × 15% = 15,000). Add 4% Health &amp; Education Cess.
          </div>
        `;
      });

      el.querySelector("#btn-grade-tax").addEventListener("click", () => {
        const rawOut = el.querySelector("#gst-output").value.trim();
        const rawItc = el.querySelector("#gst-itc").value.trim();
        const rawNet = el.querySelector("#gst-net").value.trim();
        const rawTaxable = el.querySelector("#it-taxable").value.trim();
        const rawSlab = el.querySelector("#it-slabtax").value.trim();
        const rawTotal = el.querySelector("#it-total").value.trim();

        const checks = [
          { label: "Total Output GST", raw: rawOut, got: Number(rawOut), exp: 252000, pts: 15 },
          { label: "Total Eligible ITC", raw: rawItc, got: Number(rawItc), exp: 165000, pts: 15 },
          { label: "Net Cash GST Payable", raw: rawNet, got: Number(rawNet), exp: 87000, pts: 20 },
          { label: "Net Taxable Income", raw: rawTaxable, got: Number(rawTaxable), exp: 1100000, pts: 15 },
          { label: "Income Tax Before Cess", raw: rawSlab, got: Number(rawSlab), exp: 65000, pts: 15 },
          { label: "Total Tax incl. 4% Cess", raw: rawTotal, got: Number(rawTotal), exp: 67600, pts: 20 }
        ];

        let score = 0;
        const lines = checks.map((c) => {
          const pass = c.raw !== "" && Number.isFinite(c.got) && Math.abs(c.got - c.exp) <= 10;
          if (pass) score += c.pts;
          return `<li>${pass ? "&#10003;" : "&#10007;"} <strong>${c.label}:</strong> You entered ${c.raw === "" ? "blank" : formatINR(c.got)} | Expected ${formatINR(c.exp)}</li>`;
        });

        State.recordLabResult("acc-tax", "accounting", "GST & Income Tax Workbench", score, 100);
        window.BComApp.Toast(`Tax Return Workbench graded: ${score}/100`);
        el.querySelector("#tax-feedback").innerHTML = `
          <div class="feedback-box ${score >= 80 ? "success" : "warning"}">
            <strong>Workbench Score: ${score} / 100</strong>
            <ul style="margin:0.5rem 0 0;padding-left:1.2rem;">${lines.join("")}</ul>
          </div>
        `;
      });
    }

    // 3. Financial Statement Ratio Analyzer
    function renderRatioAnalyzer(el) {
      const refSectors = window.BComApp.REFERENCE_COMPANIES || [];
      let selectedSectorIdx = 2; // Default FMCG base case (200/24/90/30/45/60/120)

      function drawRatioView() {
        const sec = refSectors[selectedSectorIdx] || {
          sector: "FMCG",
          focus: "Working Capital & Inventory Ratios",
          companies: ["Hindustan Unilever Ltd. (HUL)"],
          sampleCase: { company: "Hindustan Unilever Ltd. (HUL) — Illustrative Case", note: "", rev: 200, pat: 24, ca: 90, inv: 30, cl: 45, debt: 60, eq: 120 }
        };
        const sc = sec.sampleCase;
        const expCR = Number((sc.ca / sc.cl).toFixed(2));
        const expQR = Number(((sc.ca - sc.inv) / sc.cl).toFixed(2));
        const expDE = Number((sc.debt / sc.eq).toFixed(2));
        const expNPM = Number(((sc.pat / sc.rev) * 100).toFixed(1));
        const expROE = Number(((sc.pat / sc.eq) * 100).toFixed(1));
        const expHealth = expCR >= 1.3 && expDE <= 1.0 ? "Healthy" : "Watch";

        el.innerHTML = `
          <div class="lab-panel-white" style="margin-bottom:1rem;">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:0.75rem;">
              <div class="field-group" style="flex:1;min-width:260px;">
                <label>Select Industry Sector &amp; Reference Company Case (26 NSE/BSE Reference Companies)</label>
                <select id="ratio-sector-sel">
                  ${refSectors.map((s, idx) => `<option value="${idx}" ${idx === selectedSectorIdx ? "selected" : ""}>${s.sector}</option>`).join("")}
                </select>
              </div>
              <div class="tag-list">
                ${sec.companies.map((c) => `<span class="tag">${c}</span>`).join("")}
              </div>
            </div>
            <p class="text-muted" style="font-size:0.83rem;margin:0.55rem 0 0;"><strong>Sector Focus:</strong> ${sec.focus} &bull; ${sc.note}</p>
          </div>

          <div class="lab-grid-2">
            <div class="lab-panel">
              <h3>${sc.company} (Illustrative ₹ Cr / Lakhs)</h3>
              <table class="data-table" style="margin-top:0.75rem;">
                <thead><tr><th>Particulars</th><th>Amount</th></tr></thead>
                <tbody>
                  <tr><td>Revenue from Operations</td><td class="num">${sc.rev.toFixed(2)}</td></tr>
                  <tr><td>Net Profit After Tax (PAT)</td><td class="num">${sc.pat.toFixed(2)}</td></tr>
                  <tr><td>Current Assets (incl. Inventory ${sc.inv.toFixed(2)})</td><td class="num">${sc.ca.toFixed(2)}</td></tr>
                  <tr><td>Current Liabilities</td><td class="num">${sc.cl.toFixed(2)}</td></tr>
                  <tr><td>Total Long-Term Debt</td><td class="num">${sc.debt.toFixed(2)}</td></tr>
                  <tr><td>Shareholders' Equity</td><td class="num">${sc.eq.toFixed(2)}</td></tr>
                </tbody>
              </table>
              <p class="text-muted" style="font-size:0.82rem;margin-top:0.6rem;">
                Tip: Quick Assets = Current Assets &minus; Inventory. ROE = (PAT / Shareholders' Equity) &times; 100.
              </p>
            </div>

            <div class="lab-panel-white">
              <h3>Compute Key Ratios &amp; Classify Health</h3>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem;margin-top:0.75rem;">
                <div class="field-group">
                  <label>Current Ratio (CA / CL)</label>
                  <input type="number" step="0.01" id="r-curr" placeholder="e.g. ${expCR}" />
                </div>
                <div class="field-group">
                  <label>Quick Ratio ((CA - Inv) / CL)</label>
                  <input type="number" step="0.01" id="r-quick" placeholder="e.g. ${expQR}" />
                </div>
                <div class="field-group">
                  <label>Debt-to-Equity (Debt / Equity)</label>
                  <input type="number" step="0.01" id="r-de" placeholder="e.g. ${expDE}" />
                </div>
                <div class="field-group">
                  <label>Net Profit Margin %</label>
                  <input type="number" step="0.1" id="r-npm" placeholder="(PAT/Rev)*100" />
                </div>
                <div class="field-group">
                  <label>Return on Equity %</label>
                  <input type="number" step="0.1" id="r-roe" placeholder="(PAT/Eq)*100" />
                </div>
                <div class="field-group">
                  <label>Overall Financial Health</label>
                  <select id="r-health">
                    <option value="">-- Select Verdict --</option>
                    <option value="Healthy">Healthy (Strong liquidity &amp; manageable leverage)</option>
                    <option value="Watch">Watch / Capital Intensive (Monitor leverage)</option>
                  </select>
                </div>
              </div>
              <button class="btn btn-primary" id="btn-grade-ratios" style="margin-top:1rem;" type="button">Analyze &amp; Score Ratios</button>
              <div id="ratio-feedback"></div>
            </div>
          </div>
        `;

        el.querySelector("#ratio-sector-sel").addEventListener("change", (e) => {
          selectedSectorIdx = Number(e.target.value);
          drawRatioView();
        });

        el.querySelector("#btn-grade-ratios").addEventListener("click", () => {
          const tests = [
            { label: "Current Ratio", raw: el.querySelector("#r-curr").value.trim(), exp: expCR, tol: 0.05, pts: 15 },
            { label: "Quick Ratio", raw: el.querySelector("#r-quick").value.trim(), exp: expQR, tol: 0.05, pts: 20 },
            { label: "Debt-to-Equity", raw: el.querySelector("#r-de").value.trim(), exp: expDE, tol: 0.05, pts: 20 },
            { label: "Net Profit Margin %", raw: el.querySelector("#r-npm").value.trim(), exp: expNPM, tol: 0.3, pts: 15 },
            { label: "ROE %", raw: el.querySelector("#r-roe").value.trim(), exp: expROE, tol: 0.3, pts: 15 }
          ];
          let score = 0;
          const rows = tests.map((t) => {
            const val = Number(t.raw);
            const ok = t.raw !== "" && Number.isFinite(val) && Math.abs(val - t.exp) <= t.tol;
            if (ok) score += t.pts;
            return `<li>${ok ? "&#10003;" : "&#10007;"} <strong>${t.label}:</strong> Entered ${t.raw === "" ? "blank" : val} | Expected ${t.exp}</li>`;
          });
          const healthOk = el.querySelector("#r-health").value === expHealth;
          if (healthOk) score += 15;
          rows.push(`<li>${healthOk ? "&#10003;" : "&#10007;"} <strong>Health Classification:</strong> ${expHealth} (CR ${expCR}x, D/E ${expDE}x, ROE ${expROE}%)</li>`);

          State.recordLabResult("acc-ratios", "accounting", "Financial Statement Ratio Analyzer", score, 100);
          window.BComApp.Toast(`Ratio Analyzer scored ${score}/100!`);
          el.querySelector("#ratio-feedback").innerHTML = `
            <div class="feedback-box ${score >= 80 ? "success" : "warning"}">
              <strong>Ratio Score: ${score} / 100</strong>
              <ul style="margin:0.5rem 0 0;padding-left:1.2rem;">${rows.join("")}</ul>
            </div>
          `;
        });
      }

      drawRatioView();
    }

    // 4. Audit Error-Spotting Challenge
    function renderAuditChallenge(el) {
      el.innerHTML = `
        <h3>Statutory Audit Vouching &amp; Compliance Review</h3>
        <p class="text-muted">Inspect each accounting voucher below. Identify whether there is an audit error and choose the correct rectification action.</p>
        <div style="display:grid;gap:0.85rem;margin-top:0.85rem;">
          ${data.auditItems.map((item, idx) => `
            <div class="lab-panel-white">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.4rem;">
                <strong>${item.voucherNo}</strong>
                <span class="tag">Voucher Audit</span>
              </div>
              <p style="font-weight:600;color:var(--text-main);margin-bottom:0.5rem;">${item.entry}</p>
              <div class="field-group">
                <label>Audit Decision / Rectification:</label>
                <select class="audit-select" data-idx="${idx}">
                  <option value="">-- Choose Audit Finding --</option>
                  ${item.options.map((o) => `<option value="${o.replace(/"/g, "&quot;")}">${o}</option>`).join("")}
                </select>
              </div>
            </div>
          `).join("")}
        </div>
        <button class="btn btn-primary" id="btn-grade-audit" style="margin-top:1rem;" type="button">Submit Audit Working Paper</button>
        <div id="audit-feedback"></div>
      `;

      el.querySelector("#btn-grade-audit").addEventListener("click", () => {
        let score = 0;
        const details = [];
        data.auditItems.forEach((item, idx) => {
          const picked = el.querySelector(`.audit-select[data-idx="${idx}"]`).value;
          const ok = picked === item.correctFix;
          if (ok) score += 20;
          details.push(`<li>${ok ? "&#10003;" : "&#10007;"} <strong>${item.voucherNo}:</strong> ${item.explanation}</li>`);
        });

        State.recordLabResult("acc-audit", "accounting", "Audit Error-Spotting Challenge", score, 100);
        window.BComApp.Toast(`Audit Working Paper graded: ${score}/100`);
        el.querySelector("#audit-feedback").innerHTML = `
          <div class="feedback-box ${score >= 80 ? "success" : "warning"}">
            <strong>Audit Score: ${score} / 100</strong>
            <ul style="margin:0.5rem 0 0;padding-left:1.2rem;">${details.join("")}</ul>
          </div>
        `;
      });
    }

    function renderShellAfterScore(_el, _id) {
      // Refresh ticks without wiping feedback if desired on next tab switch
      const tickBtns = container.querySelectorAll(".lab-subtab");
      const doneMap = State.getState().completedLabs;
      tickBtns.forEach((b) => {
        if (doneMap[b.dataset.sub] && !b.querySelector(".done-tick")) {
          b.insertAdjacentHTML("afterbegin", '<span class="done-tick">&#10003; </span>');
        }
      });
    }

    renderShell();
  }

  window.BComApp.Labs = window.BComApp.Labs || {};
  window.BComApp.Labs.accounting = renderAccountingLab;
})();
