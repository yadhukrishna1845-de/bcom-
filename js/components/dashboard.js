(function () {
  "use strict";
  window.BComApp = window.BComApp || {};

  function renderDashboard() {
    const root = document.getElementById("dashboard-root");
    if (!root) return;
    const State = window.BComApp.State;
    const esc = window.BComApp.escapeHtml;
    const DEPARTMENTS = window.BComApp.DEPARTMENTS;
    const ALL_ROLES = window.BComApp.ALL_ROLES;
    const MODULES = window.BComApp.LAB_MODULES;

    const st = State.getState();
    const completedList = Object.values(st.completedLabs);
    const avgScore = completedList.length
      ? Math.round(completedList.reduce((s, l) => s + (l.pct || 0), 0) / completedList.length)
      : 0;
    const xp = State.getXP();
    const savedRoles = ALL_ROLES.filter((r) => st.savedRoleIds.includes(r.id));
    const topDept = st.assessment.completed ? DEPARTMENTS.find((d) => d.id === st.assessment.topDeptId) : null;

    // Recommended next lab
    const nextLab = MODULES.find((m) => !st.completedLabs[m.id]) || MODULES[0];

    root.innerHTML = `
      <div class="page-banner">
        <div>
          <span class="section-tag">B.Com Student Portfolio &amp; Analytics</span>
          <h1 id="dashboard-title">${esc(st.profile.name)} — Career Readiness Dashboard</h1>
          <p>${esc(st.profile.semester)} &bull; ${esc(st.profile.college)} &bull; Track: ${esc(st.profile.targetGoal)}</p>
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button class="btn btn-outline btn-sm" id="dash-edit-profile" type="button">Edit Profile</button>
          <button class="btn btn-outline btn-sm" id="dash-print" type="button">Print / Save PDF</button>
          <button class="btn btn-outline btn-sm" id="dash-reset" type="button">Reset Progress</button>
        </div>
      </div>

      <div id="dash-profile-editor" class="lab-panel-white" hidden style="margin-bottom:1.25rem;">
        <h3>Update Student Profile</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:0.75rem;margin-top:0.65rem;">
          <div class="field-group"><label for="prof-name">Student Name</label><input type="text" id="prof-name" value="${esc(st.profile.name)}" /></div>
          <div class="field-group"><label for="prof-sem">Semester / Stream</label><input type="text" id="prof-sem" value="${esc(st.profile.semester)}" /></div>
          <div class="field-group"><label for="prof-goal">Career Target</label><input type="text" id="prof-goal" value="${esc(st.profile.targetGoal)}" /></div>
        </div>
        <button class="btn btn-primary btn-sm" id="prof-save" style="margin-top:0.75rem;" type="button">Save Profile</button>
      </div>

      <div class="kpi-strip">
        <div class="kpi-box"><small>Practice XP Earned</small><strong>${xp} XP</strong></div>
        <div class="kpi-box"><small>Labs Completed</small><strong>${completedList.length} / ${MODULES.length}</strong></div>
        <div class="kpi-box"><small>Avg Lab Accuracy</small><strong>${avgScore}%</strong></div>
        <div class="kpi-box"><small>Saved Job Roles</small><strong>${savedRoles.length} Roles</strong></div>
      </div>

      <div class="dash-grid">
        <div class="dash-card">
          <h3>Department Practice Progress</h3>
          <p class="text-muted" style="font-size:0.85rem;">Complete simulation modules across all 5 commerce departments.</p>
          <div style="margin-top:1rem;">
            ${DEPARTMENTS.map((d) => {
              const p = State.getDeptProgress(d.id);
              const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
              return `
                <div class="progress-row">
                  <div class="progress-row-head">
                    <span>${d.icon} ${d.name}</span>
                    <span>${p.done}/${p.total} Labs ${p.done ? `(${p.avgPct}% avg)` : ""}</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill" style="width:${pct}%;background:${d.accent};"></div>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
          <div style="margin-top:1rem;padding-top:0.85rem;border-top:1px solid var(--border-light);display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
            <span style="font-size:0.85rem;">Next Recommended Lab: <strong>${nextLab.title}</strong></span>
            <button class="btn btn-sm btn-primary" id="dash-launch-next" type="button">Launch &rarr;</button>
          </div>
        </div>

        <div class="dash-card">
          <h3>Career Assessment &amp; Recommended Path</h3>
          ${topDept ? `
            <div class="feedback-box success" style="margin-top:0.5rem;">
              <strong>Best-Fit Track: ${topDept.icon} ${topDept.name}</strong>
              <p style="margin:0.3rem 0 0;font-size:0.86rem;">${topDept.tagline}</p>
            </div>
            <div style="margin-top:0.85rem;display:flex;gap:0.5rem;flex-wrap:wrap;">
              <button class="btn btn-sm btn-primary" id="dash-go-finder" type="button">View All Matches</button>
              <button class="btn btn-sm btn-outline" id="dash-go-dept-lab" type="button">Practice ${topDept.shortName}</button>
            </div>
          ` : `
            <p class="text-muted">You haven't completed the Career Interest Assessment yet. Take the 6-question quiz to unlock personalized B.Com role rankings.</p>
            <button class="btn btn-primary" id="dash-take-quiz" type="button">Take Career Assessment &rarr;</button>
          `}

          <h3 style="margin-top:1.35rem;">Saved Job Roles (${savedRoles.length})</h3>
          ${savedRoles.length ? `
            <div style="display:grid;gap:0.5rem;margin-top:0.6rem;">
              ${savedRoles.map((r) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:0.55rem 0.7rem;background:var(--bg-page);border-radius:8px;border:1px solid var(--border-light);">
                  <div>
                    <strong style="font-size:0.88rem;">${r.title}</strong>
                    <div style="font-size:0.76rem;color:var(--text-muted);">${r.deptShortName} &bull; ${r.salaryRange}</div>
                  </div>
                  <div style="display:flex;gap:0.35rem;">
                    <button class="btn btn-sm btn-outline dash-view-role" data-role="${r.id}" type="button">View</button>
                    <button class="btn btn-sm btn-outline dash-unsave" data-role="${r.id}" type="button">&times;</button>
                  </div>
                </div>
              `).join("")}
            </div>
          ` : `<p class="text-muted" style="font-size:0.85rem;">No roles bookmarked yet. Save roles from Career Finder or Departments.</p>`}
        </div>
      </div>

      <div class="dash-card" style="margin-top:1.25rem;">
        <h3>Completed Practice Lab Transcript</h3>
        ${completedList.length ? `
          <table class="data-table" style="margin-top:0.75rem;">
            <thead><tr><th>Lab Module</th><th>Department</th><th>Best Score</th><th>Attempts</th><th>Last Practiced</th></tr></thead>
            <tbody>
              ${completedList.map((item) => {
                const dept = DEPARTMENTS.find((d) => d.id === item.deptId);
                return `
                  <tr>
                    <td><strong>${item.title}</strong></td>
                    <td><span class="dept-chip" style="background:${dept ? dept.softBg : "#eee"};color:${dept ? dept.accent : "#333"};">${dept ? dept.shortName : item.deptId}</span></td>
                    <td class="num"><strong>${item.pct}%</strong></td>
                    <td class="num">${item.attempts}</td>
                    <td>${new Date(item.completedAt).toLocaleDateString()}</td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        ` : `<p class="text-muted" style="margin-top:0.5rem;">Complete any simulation lab across the 5 departments to record your verified score here.</p>`}
      </div>
    `;

    root.querySelector("#dash-edit-profile").addEventListener("click", () => {
      const ed = root.querySelector("#dash-profile-editor");
      ed.hidden = !ed.hidden;
    });
    root.querySelector("#prof-save").addEventListener("click", () => {
      State.updateProfile({
        name: root.querySelector("#prof-name").value.trim() || "B.Com Student",
        semester: root.querySelector("#prof-sem").value.trim(),
        targetGoal: root.querySelector("#prof-goal").value.trim()
      });
      window.BComApp.Toast("Profile updated!");
      renderDashboard();
    });
    root.querySelector("#dash-print").addEventListener("click", () => window.print());
    root.querySelector("#dash-reset").addEventListener("click", () => {
      State.resetProgress();
      window.BComApp.Toast("Student progress reset.");
      renderDashboard();
    });
    root.querySelector("#dash-launch-next").addEventListener("click", () => {
      window.BComApp.openLab(nextLab.deptId, nextLab.id);
    });
    const goQuiz = root.querySelector("#dash-take-quiz");
    if (goQuiz) goQuiz.addEventListener("click", () => window.BComApp.navigate("finder"));
    const goFinder = root.querySelector("#dash-go-finder");
    if (goFinder) goFinder.addEventListener("click", () => window.BComApp.navigate("finder"));
    const goDeptLab = root.querySelector("#dash-go-dept-lab");
    if (goDeptLab && topDept) goDeptLab.addEventListener("click", () => window.BComApp.openLab(topDept.id));

    root.querySelectorAll(".dash-view-role").forEach((b) => {
      b.addEventListener("click", () => window.BComApp.openRoleModal(b.dataset.role));
    });
    root.querySelectorAll(".dash-unsave").forEach((b) => {
      b.addEventListener("click", () => {
        State.toggleSavedRole(b.dataset.role);
        renderDashboard();
      });
    });
  }

  window.BComApp.renderDashboard = renderDashboard;
})();
