(function () {
  "use strict";
  window.BComApp = window.BComApp || {};

  function renderGovernmentLab(container, initialSubTab) {
    const data = window.BComApp.GOVERNMENT_DATA;
    const State = window.BComApp.State;
    const subtabs = [
      { id: "gov-mock", label: "1. Real-Time Timed Mock Exam" },
      { id: "gov-case", label: "2. CAG Audit & Commercial Tax Cases" },
      { id: "government-qbank", label: "3. Practical Bank (110 Qs)" }
    ];
    let activeTab = subtabs.some((t) => t.id === initialSubTab) ? initialSubTab : "gov-mock";
    let timerInterval = null;

    function stopTimer() {
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
    }

    function renderShell() {
      stopTimer();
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
        <div id="gov-sub-body"></div>
      `;
      container.querySelectorAll(".lab-subtab").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeTab = btn.dataset.sub;
          renderShell();
        });
      });

      const body = container.querySelector("#gov-sub-body");
      if (activeTab === "gov-mock") renderMockExam(body);
      if (activeTab === "gov-case") renderGovCases(body);
      if (activeTab === "government-qbank") window.BComApp.renderQuestionBank(body, "government", "Government Sector");
    }

    // 1. Real-Time Timed Mock Exam Engine
    function renderMockExam(el) {
      let selectedPattern = "SSC CGL";
      let started = false;
      let submitted = false;
      let currentQ = 0;
      let answers = {};
      let marked = new Set();
      let secondsLeft = 300;

      function formatClock(sec) {
        const m = String(Math.floor(sec / 60)).padStart(2, "0");
        const s = String(sec % 60).padStart(2, "0");
        return `${m}:${s}`;
      }

      function renderStartScreen() {
        const exam = data.exams[selectedPattern];
        el.innerHTML = `
          <div class="lab-grid-2">
            <div class="lab-panel-white">
              <h3>Select Competitive Exam Pattern</h3>
              <p class="text-muted">Experience authentic CBT interface with live countdown timer, question palette, mark-for-review, and negative marking.</p>
              <div class="field-group" style="margin-top:0.85rem;">
                <label>Exam Track</label>
                <select id="gov-exam-select">
                  ${Object.keys(data.exams).map((k) => `<option value="${k}" ${k === selectedPattern ? "selected" : ""}>${data.exams[k].name}</option>`).join("")}
                </select>
              </div>
              <div class="kpi-strip" style="margin-top:1rem;">
                <div class="kpi-box"><small>Questions</small><strong>${exam.questions.length} MCQs</strong></div>
                <div class="kpi-box"><small>Positive / Negative</small><strong>+${exam.positiveMark} / -${exam.negativeMark}</strong></div>
                <div class="kpi-box"><small>Time Limit</small><strong>${Math.round(exam.durationSec / 60)} Mins</strong></div>
              </div>
              <button class="btn btn-primary btn-lg" id="btn-start-exam" type="button">Start Timed Mock Test</button>
            </div>
            <div class="lab-panel">
              <h3>Exam Day Instructions</h3>
              <ul style="font-size:0.88rem;padding-left:1.2rem;">
                <li>Green palette buttons indicate <strong>Answered</strong> questions.</li>
                <li>Amber palette buttons indicate <strong>Marked for Review</strong>.</li>
                <li>Leaving a question blank carries <strong>0 penalty</strong>; wrong options deduct negative marks.</li>
                <li>Instant topic-wise accuracy &amp; detailed solutions appear immediately upon submission.</li>
              </ul>
            </div>
          </div>
        `;
        el.querySelector("#gov-exam-select").addEventListener("change", (e) => {
          selectedPattern = e.target.value;
          renderStartScreen();
        });
        el.querySelector("#btn-start-exam").addEventListener("click", () => {
          started = true;
          submitted = false;
          currentQ = 0;
          answers = {};
          marked = new Set();
          secondsLeft = data.exams[selectedPattern].durationSec;
          renderExamUI();
          timerInterval = setInterval(() => {
            if (!document.body.contains(el)) {
              stopTimer();
              return;
            }
            const labsView = document.getElementById("view-labs");
            if (labsView && labsView.hidden) {
              return;
            }
            secondsLeft--;
            const clockEl = el.querySelector("#exam-clock");
            if (clockEl) clockEl.textContent = formatClock(secondsLeft);
            if (secondsLeft <= 0) {
              stopTimer();
              submitExam();
            }
          }, 1000);
        });
      }

      function renderExamUI() {
        const exam = data.exams[selectedPattern];
        const qObj = exam.questions[currentQ];
        el.innerHTML = `
          <div class="exam-topbar">
            <div>
              <strong>${exam.name}</strong>
              <div style="font-size:0.8rem;opacity:0.8;">Question ${currentQ + 1} of ${exam.questions.length} &bull; Topic: ${qObj.topic}</div>
            </div>
            <div style="display:flex;align-items:center;gap:0.75rem;">
              <span class="timer-badge" id="exam-clock">${formatClock(secondsLeft)}</span>
              <button class="btn btn-danger btn-sm" id="btn-submit-exam" type="button">Submit Exam</button>
            </div>
          </div>
          <div class="lab-grid-2">
            <div class="lab-panel-white">
              <p style="font-weight:700;font-size:1rem;color:var(--text-main);">Q${currentQ + 1}. ${qObj.q}</p>
              <div style="display:grid;gap:0.55rem;margin:1rem 0;">
                ${qObj.opts.map((opt, idx) => `
                  <label class="quiz-option ${answers[qObj.id] === idx ? "selected" : ""}" style="padding:0.75rem 0.9rem;display:flex;gap:0.6rem;align-items:center;">
                    <input type="radio" name="exam-opt" value="${idx}" ${answers[qObj.id] === idx ? "checked" : ""} />
                    <span>${opt}</span>
                  </label>
                `).join("")}
              </div>
              <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;">
                <div style="display:flex;gap:0.45rem;">
                  <button class="btn btn-outline btn-sm" id="btn-clear-opt" type="button">Clear</button>
                  <button class="btn btn-outline btn-sm" id="btn-mark-review" type="button">${marked.has(qObj.id) ? "Unmark Review" : "Mark for Review"}</button>
                </div>
                <div style="display:flex;gap:0.45rem;">
                  <button class="btn btn-outline btn-sm" id="btn-prev-q" ${currentQ === 0 ? "disabled" : ""} type="button">&larr; Prev</button>
                  <button class="btn btn-primary btn-sm" id="btn-next-q" type="button">${currentQ < exam.questions.length - 1 ? "Save & Next &rarr;" : "Save & Review"}</button>
                </div>
              </div>
            </div>

            <div class="lab-panel">
              <h3>Question Palette</h3>
              <div class="palette-grid" style="margin-top:0.65rem;">
                ${exam.questions.map((q, idx) => {
                  const cls = [
                    "palette-btn",
                    idx === currentQ ? "current" : "",
                    answers[q.id] !== undefined ? "answered" : "",
                    marked.has(q.id) ? "marked" : ""
                  ].join(" ");
                  return `<button class="${cls}" data-q="${idx}" type="button">${idx + 1}</button>`;
                }).join("")}
              </div>
              <p class="text-muted" style="font-size:0.78rem;margin-top:0.8rem;">
                Green = Answered | Amber = Marked | White = Unvisited
              </p>
            </div>
          </div>
        `;

        el.querySelectorAll('input[name="exam-opt"]').forEach((r) => {
          r.addEventListener("change", () => {
            answers[qObj.id] = Number(r.value);
            renderExamUI();
          });
        });
        el.querySelector("#btn-clear-opt").addEventListener("click", () => {
          delete answers[qObj.id];
          renderExamUI();
        });
        el.querySelector("#btn-mark-review").addEventListener("click", () => {
          if (marked.has(qObj.id)) marked.delete(qObj.id);
          else marked.add(qObj.id);
          renderExamUI();
        });
        el.querySelector("#btn-prev-q").addEventListener("click", () => {
          if (currentQ > 0) {
            currentQ--;
            renderExamUI();
          }
        });
        el.querySelector("#btn-next-q").addEventListener("click", () => {
          if (currentQ < exam.questions.length - 1) currentQ++;
          renderExamUI();
        });
        el.querySelectorAll(".palette-btn").forEach((pb) => {
          pb.addEventListener("click", () => {
            currentQ = Number(pb.dataset.q);
            renderExamUI();
          });
        });
        el.querySelector("#btn-submit-exam").addEventListener("click", submitExam);
      }

      function submitExam() {
        stopTimer();
        submitted = true;
        const exam = data.exams[selectedPattern];
        let correct = 0;
        let wrong = 0;
        let unattempted = 0;
        exam.questions.forEach((q) => {
          if (answers[q.id] === undefined) unattempted++;
          else if (answers[q.id] === q.ans) correct++;
          else wrong++;
        });
        const maxMarks = exam.questions.length * exam.positiveMark;
        const netMarks = Math.max(0, Number((correct * exam.positiveMark - wrong * exam.negativeMark).toFixed(2)));
        const pct = Math.round((netMarks / maxMarks) * 100);

        State.recordLabResult("gov-mock", "government", `Mock Exam (${selectedPattern})`, pct, 100);
        window.BComApp.Toast(`${selectedPattern} Mock submitted: ${pct}% (${netMarks}/${maxMarks} marks)`);

        el.innerHTML = `
          <div class="kpi-strip">
            <div class="kpi-box"><small>Net Score (${selectedPattern})</small><strong>${netMarks} / ${maxMarks} (${pct}%)</strong></div>
            <div class="kpi-box"><small>Correct</small><strong style="color:#15803d;">${correct}</strong></div>
            <div class="kpi-box"><small>Wrong (Neg. Applied)</small><strong style="color:#b91c1c;">${wrong}</strong></div>
            <div class="kpi-box"><small>Unattempted</small><strong>${unattempted}</strong></div>
          </div>
          <h3>Detailed Solution Analytics</h3>
          <div style="display:grid;gap:0.75rem;margin-top:0.75rem;">
            ${exam.questions.map((q, idx) => {
              const u = answers[q.id];
              const status = u === undefined ? "Skipped" : u === q.ans ? "Correct" : "Incorrect";
              const cls = u === q.ans ? "success" : u === undefined ? "warning" : "danger";
              return `
                <div class="feedback-box ${cls}" style="margin-top:0;">
                  <strong>Q${idx + 1} [${q.topic}] — ${status}</strong>
                  <p style="margin:0.25rem 0;">${q.q}</p>
                  <div style="font-size:0.84rem;">
                    Correct Answer: <strong>${q.opts[q.ans]}</strong><br/>
                    <em>Explanation:</em> ${q.exp}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
          <button class="btn btn-primary" id="btn-retake-mock" style="margin-top:1rem;" type="button">Take Another Exam Pattern</button>
        `;
        el.querySelector("#btn-retake-mock").addEventListener("click", renderStartScreen);
      }

      if (!started && !submitted) renderStartScreen();
    }

    // 2. CAG Audit & Commercial Tax Case Lab
    function renderGovCases(el) {
      el.innerHTML = `
        <h3>Practical Government Audit (CAG) &amp; Commercial Tax Enforcement</h3>
        <p class="text-muted">Analyze real statutory enforcement scenarios and select the legally valid action.</p>
        <div style="display:grid;gap:1rem;margin-top:0.85rem;">
          ${data.cases.map((cs, cIdx) => `
            <div class="lab-panel-white">
              <span class="dept-chip" style="background:var(--dept-government-soft);color:var(--dept-government);">${cs.title}</span>
              <p style="margin:0.6rem 0;font-weight:500;">${cs.scenario}</p>
              ${cs.questions.map((q, qIdx) => `
                <div style="border-top:1px solid var(--border-light);padding-top:0.65rem;margin-top:0.65rem;">
                  <strong style="font-size:0.9rem;">${qIdx + 1}. ${q.q}</strong>
                  <div style="display:grid;gap:0.35rem;margin-top:0.45rem;">
                    ${q.opts.map((o, oIdx) => `
                      <label style="display:flex;gap:0.5rem;align-items:flex-start;font-size:0.87rem;cursor:pointer;">
                        <input type="radio" name="gcase-${cIdx}-${qIdx}" value="${oIdx}" />
                        <span>${o}</span>
                      </label>
                    `).join("")}
                  </div>
                </div>
              `).join("")}
            </div>
          `).join("")}
        </div>
        <button class="btn btn-primary" id="btn-grade-govcase" style="margin-top:1rem;" type="button">Submit Statutory Audit &amp; Tax Report</button>
        <div id="govcase-feedback"></div>
      `;

      el.querySelector("#btn-grade-govcase").addEventListener("click", () => {
        let total = 0;
        let correct = 0;
        const notes = [];
        data.cases.forEach((cs, cIdx) => {
          cs.questions.forEach((q, qIdx) => {
            total++;
            const sel = el.querySelector(`input[name="gcase-${cIdx}-${qIdx}"]:checked`);
            const ok = sel && Number(sel.value) === q.ans;
            if (ok) correct++;
            notes.push(`<li>${ok ? "&#10003;" : "&#10007;"} <strong>${cs.title} (Q${qIdx + 1}):</strong> ${q.exp}</li>`);
          });
        });
        const score = Math.round((correct / total) * 100);
        State.recordLabResult("gov-case", "government", "CAG Audit & Commercial Tax Case Lab", score, 100);
        window.BComApp.Toast(`Govt Case Lab scored ${score}/100`);
        el.querySelector("#govcase-feedback").innerHTML = `
          <div class="feedback-box ${score >= 75 ? "success" : "warning"}">
            <strong>Case Study Score: ${score} / 100</strong>
            <ul style="margin:0.5rem 0 0;padding-left:1.2rem;">${notes.join("")}</ul>
          </div>
        `;
      });
    }

    renderShell();
  }

  window.BComApp.Labs = window.BComApp.Labs || {};
  window.BComApp.Labs.government = renderGovernmentLab;
})();
