(function () {
  "use strict";
  window.BComApp = window.BComApp || {};

  function renderQuestionBank(container, deptId, deptTitle) {
    const bank = (window.BComApp.QUESTION_BANKS && window.BComApp.QUESTION_BANKS[deptId]) || [];
    const State = window.BComApp.State;
    const esc = window.BComApp.escapeHtml;
    const topics = ["All", ...Array.from(new Set(bank.map((q) => q.topic)))];
    const diffs = ["All", "Basic", "Intermediate"];

    let topicFilter = "All";
    let diffFilter = "All";
    let searchFilter = "";
    let page = 0;
    const pageSize = 10;
    const userAnswers = {}; // qId -> chosenIdx
    const checkedMap = {}; // qId -> boolean

    function getFiltered() {
      return bank.filter((item) => {
        if (topicFilter !== "All" && item.topic !== topicFilter) return false;
        if (diffFilter !== "All" && item.difficulty !== diffFilter) return false;
        if (searchFilter.trim()) {
          const s = searchFilter.toLowerCase();
          if (!`${item.q} ${item.topic} ${item.exp}`.toLowerCase().includes(s)) return false;
        }
        return true;
      });
    }

    function computeStats() {
      const answeredIds = Object.keys(checkedMap);
      let correct = 0;
      answeredIds.forEach((id) => {
        const q = bank.find((x) => x.id === id);
        if (q && userAnswers[id] === q.ans) correct++;
      });
      return { attempted: answeredIds.length, correct, total: bank.length };
    }

    function renderShell() {
      container.innerHTML = `
        <div id="qb-kpis"></div>
        <div class="filter-toolbar" style="margin-bottom:1rem;">
          <div class="field-group">
            <label for="qb-topic">Topic Filter</label>
            <select id="qb-topic">
              ${topics.map((t) => `<option value="${esc(t)}" ${t === topicFilter ? "selected" : ""}>${t === "All" ? `All Topics (${bank.length})` : esc(t)}</option>`).join("")}
            </select>
          </div>
          <div class="field-group">
            <label for="qb-diff">Level (Basic &rarr; Intermediate)</label>
            <select id="qb-diff">
              ${diffs.map((d) => `<option value="${esc(d)}" ${d === diffFilter ? "selected" : ""}>${d === "All" ? "All Levels (Basic & Intermediate)" : esc(d)}</option>`).join("")}
            </select>
          </div>
          <div class="field-group">
            <label for="qb-search">Search Questions</label>
            <input type="search" id="qb-search" value="${esc(searchFilter)}" placeholder="e.g. GST, FOIR, SAP, EOQ..." />
          </div>
          <div class="field-group">
            <label for="qb-page-jump">Jump to Set (${pageSize} / page)</label>
            <select id="qb-page-jump"></select>
          </div>
        </div>
        <div id="qb-body"></div>
      `;

      container.querySelector("#qb-topic").addEventListener("change", (e) => { topicFilter = e.target.value; page = 0; draw(); });
      container.querySelector("#qb-diff").addEventListener("change", (e) => { diffFilter = e.target.value; page = 0; draw(); });
      container.querySelector("#qb-search").addEventListener("input", (e) => { searchFilter = e.target.value; page = 0; draw(); });
      container.querySelector("#qb-page-jump").addEventListener("change", (e) => { page = Number(e.target.value); draw(); });
    }

    function draw() {
      const filtered = getFiltered();
      const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
      if (page >= totalPages) page = totalPages - 1;
      const start = page * pageSize;
      const slice = filtered.slice(start, start + pageSize);
      const stats = computeStats();
      const accPct = stats.attempted ? Math.round((stats.correct / stats.attempted) * 100) : 0;

      const kpiWrap = container.querySelector("#qb-kpis");
      if (kpiWrap) {
        kpiWrap.innerHTML = `
          <div class="kpi-strip">
            <div class="kpi-box"><small>Practical Bank Size</small><strong>${bank.length} Questions</strong></div>
            <div class="kpi-box"><small>Attempted &amp; Graded</small><strong>${stats.attempted} / ${bank.length}</strong></div>
            <div class="kpi-box"><small>Live Accuracy</small><strong>${accPct}% (${stats.correct} Correct)</strong></div>
            <div class="kpi-box"><small>Filtered View</small><strong>${filtered.length} Questions</strong></div>
          </div>
        `;
      }

      const jumpSel = container.querySelector("#qb-page-jump");
      if (jumpSel) {
        jumpSel.innerHTML = Array.from({ length: totalPages }, (_, idx) => {
          const s = filtered.length ? idx * pageSize + 1 : 0;
          const e = Math.min(filtered.length, (idx + 1) * pageSize);
          return `<option value="${idx}" ${idx === page ? "selected" : ""}>Set ${idx + 1} (Q${s}–Q${e})</option>`;
        }).join("");
      }

      const bodyWrap = container.querySelector("#qb-body");
      if (!bodyWrap) return;

      bodyWrap.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.85rem;">
          <span class="text-muted" style="font-size:0.86rem;">
            Showing questions <strong>${filtered.length ? start + 1 : 0}&ndash;${Math.min(filtered.length, start + pageSize)}</strong> of <strong>${filtered.length}</strong>
          </span>
          <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
            <button class="btn btn-sm btn-outline" id="qb-prev" ${page === 0 ? "disabled" : ""} type="button">&larr; Prev 10</button>
            <button class="btn btn-sm btn-outline" id="qb-next" ${page >= totalPages - 1 ? "disabled" : ""} type="button">Next 10 &rarr;</button>
            <button class="btn btn-sm btn-primary" id="qb-grade-page" type="button">Grade Visible Page &amp; Save Progress</button>
          </div>
        </div>

        <div style="display:grid;gap:0.85rem;">
          ${slice.length ? slice.map((item, idx) => {
            const globalNum = start + idx + 1;
            const chosen = userAnswers[item.id];
            const isChecked = !!checkedMap[item.id];
            const isRight = isChecked && chosen === item.ans;
            return `
              <article class="lab-panel-white" data-qid="${item.id}">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.4rem;margin-bottom:0.4rem;">
                  <div style="display:flex;gap:0.4rem;align-items:center;flex-wrap:wrap;">
                    <strong>Q${globalNum}.</strong>
                    <span class="tag">${item.topic}</span>
                    <span class="tag">${item.difficulty}</span>
                  </div>
                  ${isChecked ? `<span class="dept-chip" style="background:${isRight ? "#dcfce7" : "#fee2e2"};color:${isRight ? "#15803d" : "#b91c1c"};">${isRight ? "✓ Correct" : "✗ Review"}</span>` : ""}
                </div>
                <p style="font-weight:600;color:var(--text-main);margin-bottom:0.65rem;">${item.q}</p>
                <div style="display:grid;gap:0.4rem;">
                  ${item.opts.map((opt, oIdx) => `
                    <label class="quiz-option ${chosen === oIdx ? "selected" : ""}" style="padding:0.55rem 0.75rem;display:flex;gap:0.55rem;align-items:center;border-width:1px;">
                      <input type="radio" name="qb-${item.id}" value="${oIdx}" ${chosen === oIdx ? "checked" : ""} />
                      <span style="font-size:0.88rem;">${opt}</span>
                    </label>
                  `).join("")}
                </div>
                <div style="display:flex;gap:0.5rem;align-items:center;margin-top:0.65rem;">
                  <button class="btn btn-sm btn-outline qb-check-one" data-qid="${item.id}" type="button">Check Answer</button>
                </div>
                ${isChecked ? `
                  <div class="feedback-box ${isRight ? "success" : "danger"}" style="margin-top:0.65rem;padding:0.7rem 0.9rem;">
                    <strong>${isRight ? "Correct!" : `Correct Answer: ${item.opts[item.ans]}`}</strong><br/>
                    <span style="font-size:0.84rem;">${item.exp}</span>
                  </div>
                ` : ""}
              </article>
            `;
          }).join("") : `<div class="lab-panel-white"><p class="text-muted" style="margin:0;">No questions match your current filters.</p></div>`}
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;margin-top:1rem;">
          <button class="btn btn-sm btn-outline" id="qb-prev-btm" ${page === 0 ? "disabled" : ""} type="button">&larr; Prev 10</button>
          <span class="text-muted" style="font-size:0.84rem;">Page ${page + 1} of ${totalPages}</span>
          <button class="btn btn-sm btn-outline" id="qb-next-btm" ${page >= totalPages - 1 ? "disabled" : ""} type="button">Next 10 &rarr;</button>
        </div>
      `;

      const goPrev = () => { if (page > 0) { page--; draw(); } };
      const goNext = () => { if (page < totalPages - 1) { page++; draw(); } };
      bodyWrap.querySelector("#qb-prev").addEventListener("click", goPrev);
      bodyWrap.querySelector("#qb-next").addEventListener("click", goNext);
      bodyWrap.querySelector("#qb-prev-btm").addEventListener("click", goPrev);
      bodyWrap.querySelector("#qb-next-btm").addEventListener("click", goNext);

      bodyWrap.querySelectorAll('input[type="radio"]').forEach((r) => {
        r.addEventListener("change", () => {
          const qid = r.name.replace("qb-", "");
          userAnswers[qid] = Number(r.value);
        });
      });

      bodyWrap.querySelectorAll(".qb-check-one").forEach((btn) => {
        btn.addEventListener("click", () => {
          const qid = btn.dataset.qid;
          if (userAnswers[qid] === undefined) {
            window.BComApp.Toast("Select an option first.");
            return;
          }
          checkedMap[qid] = true;
          saveBankProgress();
          draw();
        });
      });

      bodyWrap.querySelector("#qb-grade-page").addEventListener("click", () => {
        let gradedNow = 0;
        slice.forEach((item) => {
          if (userAnswers[item.id] !== undefined) {
            checkedMap[item.id] = true;
            gradedNow++;
          }
        });
        if (!gradedNow) {
          window.BComApp.Toast("Answer at least one question on this page first.");
          return;
        }
        const res = saveBankProgress();
        window.BComApp.Toast(`Saved ${deptTitle} Bank progress: ${res.pct}% accuracy (${Object.keys(checkedMap).length}/${bank.length} attempted)`);
        draw();
      });
    }

    function saveBankProgress() {
      const stats = computeStats();
      const pct = stats.attempted ? Math.round((stats.correct / stats.attempted) * 100) : 0;
      return State.recordLabResult(`${deptId}-qbank`, deptId, `${deptTitle} (${bank.length}-Q Practical Bank)`, pct, 100);
    }

    renderShell();
    draw();
  }

  window.BComApp.renderQuestionBank = renderQuestionBank;
})();
