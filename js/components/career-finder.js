(function () {
  "use strict";
  window.BComApp = window.BComApp || {};

  function initCareerFinder() {
    const tabQuiz = document.getElementById("finder-tab-quiz");
    const tabFilter = document.getElementById("finder-tab-filter");
    const quizPanel = document.getElementById("finder-quiz-panel");
    const filterPanel = document.getElementById("finder-filter-panel");
    const State = window.BComApp.State;
    const esc = window.BComApp.escapeHtml;
    const QUESTIONS = window.BComApp.QUIZ_QUESTIONS;
    const ALL_ROLES = window.BComApp.ALL_ROLES;
    const DEPARTMENTS = window.BComApp.DEPARTMENTS;

    let currentStep = 0;
    let userAnswers = {};
    let isRetaking = false;
    let filterInitialized = false;

    function setMode(mode) {
      const isQuiz = mode === "quiz";
      tabQuiz.classList.toggle("active", isQuiz);
      tabFilter.classList.toggle("active", !isQuiz);
      tabQuiz.setAttribute("aria-selected", String(isQuiz));
      tabFilter.setAttribute("aria-selected", String(!isQuiz));
      quizPanel.hidden = !isQuiz;
      filterPanel.hidden = isQuiz;
      if (isQuiz) renderQuiz();
      else renderFilterExplorer();
    }

    tabQuiz.addEventListener("click", () => setMode("quiz"));
    tabFilter.addEventListener("click", () => setMode("filter"));

    function computeMatches(answers) {
      const profile = { numbers: 0, compliance: 0, tech: 0, client: 0, exam: 0, corporate: 0 };
      QUESTIONS.forEach((q, idx) => {
        const optIdx = answers[q.id];
        if (optIdx !== undefined && q.options[optIdx]) {
          const w = q.options[optIdx].weights;
          Object.keys(w).forEach((k) => {
            profile[k] = (profile[k] || 0) + w[k];
          });
        }
      });

      const scoredRoles = ALL_ROLES.map((role) => {
        let dot = 0;
        let maxPossible = 0;
        Object.keys(profile).forEach((k) => {
          dot += (profile[k] || 0) * (role.traits[k] || 0);
          maxPossible += (profile[k] || 0) * 5;
        });
        const matchPct = maxPossible > 0 ? Math.min(99, Math.max(48, Math.round((dot / maxPossible) * 100 + 18))) : 75;
        return { role, matchPct };
      }).sort((a, b) => b.matchPct - a.matchPct);

      const deptSums = {};
      DEPARTMENTS.forEach((d) => {
        const deptRoles = scoredRoles.filter((s) => s.role.deptId === d.id);
        const topAvg = deptRoles.slice(0, 3).reduce((sum, s) => sum + s.matchPct, 0) / Math.min(3, deptRoles.length);
        deptSums[d.id] = Math.round(topAvg);
      });

      const topDeptId = Object.entries(deptSums).sort((a, b) => b[1] - a[1])[0][0];
      return { profile, scoredRoles, deptSums, topDeptId };
    }

    function renderQuiz() {
      const savedAssmt = State.getState().assessment;
      if (savedAssmt.completed && !isRetaking && (currentStep === -1 || Object.keys(userAnswers).length === 0)) {
        renderQuizResults(savedAssmt);
        return;
      }
      if (currentStep < 0 || currentStep >= QUESTIONS.length) {
        currentStep = 0;
      }

      const q = QUESTIONS[currentStep];
      const pct = Math.round(((currentStep + 1) / QUESTIONS.length) * 100);
      quizPanel.innerHTML = `
        <div class="quiz-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;">
            <span class="section-tag">Question ${currentStep + 1} of ${QUESTIONS.length}</span>
            <span class="text-muted" style="font-size:0.85rem;">${pct}% Complete</span>
          </div>
          <div class="quiz-progress-bar"><div class="quiz-progress-fill" style="width:${pct}%"></div></div>
          <h2>${q.question}</h2>
          <div class="quiz-options-grid">
            ${q.options.map((opt, idx) => `
              <button type="button" class="quiz-option ${userAnswers[q.id] === idx ? "selected" : ""}" data-opt="${idx}">
                <strong>${opt.label}</strong>
                <span>${opt.desc}</span>
              </button>
            `).join("")}
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:1.5rem;">
            <button type="button" class="btn btn-outline" id="quiz-prev" ${currentStep === 0 ? "disabled" : ""}>&larr; Previous</button>
            <button type="button" class="btn btn-primary" id="quiz-next">${currentStep === QUESTIONS.length - 1 ? "Calculate My Career Matches" : "Next Question &rarr;"}</button>
          </div>
        </div>
      `;

      quizPanel.querySelectorAll(".quiz-option").forEach((btn) => {
        btn.addEventListener("click", () => {
          userAnswers[q.id] = Number(btn.dataset.opt);
          renderQuiz();
        });
      });

      quizPanel.querySelector("#quiz-prev").addEventListener("click", () => {
        if (currentStep > 0) {
          currentStep--;
          renderQuiz();
        }
      });

      quizPanel.querySelector("#quiz-next").addEventListener("click", () => {
        if (userAnswers[q.id] === undefined) {
          window.BComApp.Toast("Please select an option to continue.");
          return;
        }
        if (currentStep < QUESTIONS.length - 1) {
          currentStep++;
          renderQuiz();
        } else {
          const result = computeMatches(userAnswers);
          const roleScores = {};
          result.scoredRoles.forEach((s) => { roleScores[s.role.id] = s.matchPct; });
          State.saveAssessment(userAnswers, result.topDeptId, roleScores);
          window.BComApp.Toast("Assessment complete! Personalized B.Com matches saved.");
          isRetaking = false;
          currentStep = -1;
          renderQuizResults(State.getState().assessment);
        }
      });
    }

    function renderQuizResults(assmt) {
      const topDept = DEPARTMENTS.find((d) => d.id === assmt.topDeptId) || DEPARTMENTS[0];
      const ranked = ALL_ROLES.map((r) => ({
        role: r,
        matchPct: assmt.roleScores[r.id] || 75
      })).sort((a, b) => b.matchPct - a.matchPct);

      quizPanel.innerHTML = `
        <div class="dept-hero-banner" style="--dept-accent:${topDept.accent}">
          <div>
            <span class="dept-chip" style="background:${topDept.softBg};color:${topDept.accent}">Top Recommended Department</span>
            <h2 style="margin-top:0.35rem;">${topDept.icon} ${topDept.name}</h2>
            <p style="margin:0;color:var(--text-muted);max-width:60ch;">${topDept.overview}</p>
          </div>
          <div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
            <button class="btn btn-primary" id="btn-launch-top-lab" type="button">Launch ${topDept.shortName} Lab</button>
            <button class="btn btn-outline" id="btn-retake-quiz" type="button">Retake Assessment</button>
          </div>
        </div>

        <h3 style="margin-bottom:0.85rem;">Your Top 6 Best-Fit B.Com Job Roles</h3>
        <div class="roles-grid">
          ${ranked.slice(0, 6).map(({ role, matchPct }) => renderRoleCardHTML(role, matchPct)).join("")}
        </div>
      `;

      quizPanel.querySelector("#btn-launch-top-lab").addEventListener("click", () => {
        window.BComApp.openLab(topDept.id);
      });
      quizPanel.querySelector("#btn-retake-quiz").addEventListener("click", () => {
        isRetaking = true;
        userAnswers = {};
        currentStep = 0;
        renderQuiz();
      });
      bindRoleCardEvents(quizPanel);
    }

    // Filter Explorer across all 28 roles
    let filterState = { search: "", dept: "all", workStyle: "all", minSalary: 0, skill: "all" };

    function renderFilterResults() {
      const resultsWrap = filterPanel.querySelector("#finder-filter-results");
      if (!resultsWrap) return;

      const filtered = ALL_ROLES.filter((r) => {
        if (filterState.dept !== "all" && r.deptId !== filterState.dept) return false;
        if (filterState.workStyle !== "all" && r.workStyle !== filterState.workStyle) return false;
        if (r.minLPA < filterState.minSalary) return false;
        if (filterState.skill !== "all" && !r.skills.some((s) => s.toLowerCase().includes(filterState.skill.toLowerCase()))) return false;
        if (filterState.search.trim()) {
          const q = filterState.search.toLowerCase();
          const hay = `${r.title} ${r.summary} ${r.skills.join(" ")} ${r.certifications.join(" ")}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const assmt = State.getState().assessment;
      resultsWrap.innerHTML = `
        <p class="text-muted" style="margin-bottom:0.85rem;">Showing <strong>${filtered.length}</strong> of ${ALL_ROLES.length} B.Com roles</p>
        <div class="roles-grid">
          ${filtered.length ? filtered.map((r) => renderRoleCardHTML(r, assmt.completed ? assmt.roleScores[r.id] : null)).join("") : `<p>No roles match your filters. Try clearing one filter.</p>`}
        </div>
      `;
      bindRoleCardEvents(resultsWrap);
    }

    function renderFilterExplorer() {
      if (!filterInitialized) {
        const workStyles = Array.from(new Set(ALL_ROLES.map((r) => r.workStyle)));
        const skillOpts = ["MS Excel", "TallyPrime", "GST", "Financial Statements", "Communication", "SAP FICO", "Power BI", "Quantitative Aptitude"];

        filterPanel.innerHTML = `
          <div class="filter-toolbar">
            <div class="field-group">
              <label for="f-search">Search Role, Skill or Cert</label>
              <input type="search" id="f-search" value="${esc(filterState.search)}" placeholder="e.g. GST, SAP, Analyst, RBI..." />
            </div>
            <div class="field-group">
              <label for="f-dept">Department</label>
              <select id="f-dept">
                <option value="all">All 5 Departments (28 Roles)</option>
                ${DEPARTMENTS.map((d) => `<option value="${d.id}" ${filterState.dept === d.id ? "selected" : ""}>${esc(d.name)}</option>`).join("")}
              </select>
            </div>
            <div class="field-group">
              <label for="f-skill">Core Skill</label>
              <select id="f-skill">
                <option value="all">Any Skill</option>
                ${skillOpts.map((sk) => `<option value="${esc(sk)}" ${filterState.skill === sk ? "selected" : ""}>${esc(sk)}</option>`).join("")}
              </select>
            </div>
            <div class="field-group">
              <label for="f-work">Work Style</label>
              <select id="f-work">
                <option value="all">All Work Styles</option>
                ${workStyles.map((w) => `<option value="${esc(w)}" ${filterState.workStyle === w ? "selected" : ""}>${esc(w)}</option>`).join("")}
              </select>
            </div>
            <div class="field-group">
              <label for="f-sal">Min Starting Salary: <span id="f-sal-val">₹${filterState.minSalary} LPA</span></label>
              <input type="range" id="f-sal" min="0" max="8" step="0.5" value="${filterState.minSalary}" />
            </div>
          </div>
          <div id="finder-filter-results"></div>
        `;

        filterPanel.querySelector("#f-search").addEventListener("input", (e) => {
          filterState.search = e.target.value;
          renderFilterResults();
        });
        filterPanel.querySelector("#f-dept").addEventListener("change", (e) => {
          filterState.dept = e.target.value;
          renderFilterResults();
        });
        filterPanel.querySelector("#f-skill").addEventListener("change", (e) => {
          filterState.skill = e.target.value;
          renderFilterResults();
        });
        filterPanel.querySelector("#f-work").addEventListener("change", (e) => {
          filterState.workStyle = e.target.value;
          renderFilterResults();
        });
        filterPanel.querySelector("#f-sal").addEventListener("input", (e) => {
          filterState.minSalary = Number(e.target.value);
          const lbl = filterPanel.querySelector("#f-sal-val");
          if (lbl) lbl.textContent = `₹${filterState.minSalary} LPA`;
          renderFilterResults();
        });

        filterInitialized = true;
      }

      renderFilterResults();
    }

    function renderRoleCardHTML(role, matchPct) {
      const saved = State.isRoleSaved(role.id);
      return `
        <article class="role-card" style="--dept-accent:${role.deptAccent};--dept-soft:${role.deptSoftBg};">
          <div>
            <div class="role-card-head">
              <span class="dept-chip">${role.deptShortName}</span>
              ${matchPct ? `<span class="match-badge">${matchPct}% Match</span>` : ""}
            </div>
            <h3 style="margin-top:0.55rem;">${role.title}</h3>
            <p style="font-size:0.86rem;color:var(--text-muted);margin-bottom:0.65rem;">${role.summary}</p>
            <div class="tag-list">
              ${role.skills.slice(0, 4).map((s) => `<span class="tag">${s}</span>`).join("")}
            </div>
          </div>
          <div>
            <div class="role-meta">
              <span><strong>${role.salaryRange}</strong></span>
              <span>${role.workStyle}</span>
            </div>
            <div class="role-actions" style="margin-top:0.65rem;">
              <button class="btn btn-sm btn-primary view-role-btn" data-role="${role.id}" type="button" style="flex:1;">Role Roadmap</button>
              <button class="btn btn-sm btn-outline save-btn ${saved ? "saved" : ""}" data-save="${role.id}" type="button">${saved ? "★ Saved" : "☆ Save"}</button>
            </div>
          </div>
        </article>
      `;
    }

    function bindRoleCardEvents(root) {
      root.querySelectorAll(".view-role-btn").forEach((b) => {
        b.addEventListener("click", () => window.BComApp.openRoleModal(b.dataset.role));
      });
      root.querySelectorAll(".save-btn").forEach((b) => {
        b.addEventListener("click", () => {
          const added = State.toggleSavedRole(b.dataset.save);
          b.classList.toggle("saved", added);
          b.textContent = added ? "★ Saved" : "☆ Save";
          window.BComApp.Toast(added ? "Role saved to Student Dashboard" : "Removed from Saved Roles");
        });
      });
    }

    State.subscribe(() => {
      if (!State.getState().assessment.completed && !isRetaking && currentStep === -1) {
        currentStep = 0;
      }
      if (!quizPanel.hidden) {
        if (!State.getState().assessment.completed && currentStep === 0 && Object.keys(userAnswers).length === 0) {
          renderQuiz();
        } else {
          quizPanel.querySelectorAll(".save-btn").forEach((b) => {
            const saved = State.isRoleSaved(b.dataset.save);
            b.classList.toggle("saved", saved);
            b.textContent = saved ? "★ Saved" : "☆ Save";
          });
        }
      }
      if (!filterPanel.hidden) {
        filterPanel.querySelectorAll(".save-btn").forEach((b) => {
          const saved = State.isRoleSaved(b.dataset.save);
          b.classList.toggle("saved", saved);
          b.textContent = saved ? "★ Saved" : "☆ Save";
        });
      }
    });

    renderQuiz();
  }

  window.BComApp.initCareerFinder = initCareerFinder;
})();
