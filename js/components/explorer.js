(function () {
  "use strict";
  window.BComApp = window.BComApp || {};

  function initExplorer() {
    const DEPARTMENTS = window.BComApp.DEPARTMENTS;
    const ALL_ROLES = window.BComApp.ALL_ROLES;
    const State = window.BComApp.State;
    const tabsEl = document.getElementById("dept-selector-tabs");
    const detailEl = document.getElementById("dept-detail-container");
    const modalBackdrop = document.getElementById("role-modal-backdrop");
    const modalBody = document.getElementById("role-modal-body");
    const modalClose = document.getElementById("role-modal-close");

    let activeDeptId = DEPARTMENTS[0].id;

    function renderDepartmentExplorer(deptId) {
      if (deptId) activeDeptId = deptId;
      const dept = DEPARTMENTS.find((d) => d.id === activeDeptId) || DEPARTMENTS[0];
      const prog = State.getDeptProgress(dept.id);

      tabsEl.innerHTML = DEPARTMENTS.map((d) => `
        <button class="dept-tab ${d.id === dept.id ? "active" : ""}" data-dept="${d.id}" type="button" style="--dept-accent:${d.accent}">
          <span>${d.icon}</span>
          <span>${d.shortName} (${d.roles.length})</span>
        </button>
      `).join("");

      tabsEl.querySelectorAll(".dept-tab").forEach((btn) => {
        btn.addEventListener("click", () => renderDepartmentExplorer(btn.dataset.dept));
      });

      detailEl.innerHTML = `
        <div class="dept-hero-banner" style="--dept-accent:${dept.accent}">
          <div>
            <span class="dept-chip" style="background:${dept.softBg};color:${dept.accent}">${dept.roles.length} Specializations &bull; Lab Progress: ${prog.done}/${prog.total} Modules</span>
            <h2 style="margin-top:0.4rem;">${dept.icon} ${dept.name}</h2>
            <p style="margin:0;color:var(--text-muted);max-width:65ch;">${dept.overview}</p>
          </div>
          <div>
            <button class="btn btn-primary btn-lg" id="explorer-launch-lab" type="button" style="background:${dept.accent};border-color:${dept.accent};">
              Launch ${dept.shortName} Lab &rarr;
            </button>
            <div style="font-size:0.78rem;color:var(--text-muted);margin-top:0.35rem;text-align:center;">${dept.labTitle}</div>
          </div>
        </div>

        <div class="roles-grid">
          ${dept.roles.map((r) => {
            const saved = State.isRoleSaved(r.id);
            return `
              <article class="role-card" style="--dept-accent:${dept.accent};--dept-soft:${dept.softBg};">
                <div>
                  <div class="role-card-head">
                    <span class="dept-chip">${dept.shortName}</span>
                    <span class="tag">${r.workStyle}</span>
                  </div>
                  <h3 style="margin-top:0.55rem;">${r.title}</h3>
                  <p style="font-size:0.86rem;color:var(--text-muted);">${r.summary}</p>
                  <div style="margin:0.65rem 0;">
                    <strong style="font-size:0.78rem;text-transform:uppercase;color:var(--text-muted);">Top Skills</strong>
                    <div class="tag-list" style="margin-top:0.3rem;">
                      ${r.skills.map((s) => `<span class="tag">${s}</span>`).join("")}
                    </div>
                  </div>
                  <div>
                    <strong style="font-size:0.78rem;text-transform:uppercase;color:var(--text-muted);">Certifications / Exams</strong>
                    <p style="font-size:0.82rem;margin:0.2rem 0 0;">${r.certifications.join(" &bull; ")}</p>
                  </div>
                </div>
                <div>
                  <div class="role-meta">
                    <span>Entry Pay: <strong>${r.salaryRange}</strong></span>
                  </div>
                  <div class="role-actions" style="margin-top:0.65rem;">
                    <button class="btn btn-sm btn-primary exp-view-role" data-role="${r.id}" type="button" style="flex:1;">Responsibilities &amp; Roadmap</button>
                    <button class="btn btn-sm btn-outline exp-save-role ${saved ? "saved" : ""}" data-save="${r.id}" type="button">${saved ? "★ Saved" : "☆ Save"}</button>
                  </div>
                </div>
              </article>
            `;
          }).join("")}
        </div>
      `;

      detailEl.querySelector("#explorer-launch-lab").addEventListener("click", () => {
        window.BComApp.openLab(dept.id);
      });
      detailEl.querySelectorAll(".exp-view-role").forEach((b) => {
        b.addEventListener("click", () => openRoleModal(b.dataset.role));
      });
      detailEl.querySelectorAll(".exp-save-role").forEach((b) => {
        b.addEventListener("click", () => {
          const added = State.toggleSavedRole(b.dataset.save);
          b.classList.toggle("saved", added);
          b.textContent = added ? "★ Saved" : "☆ Save";
          window.BComApp.Toast(added ? "Role saved to Student Dashboard" : "Removed from Saved Roles");
        });
      });
    }

    function openRoleModal(roleId) {
      const role = ALL_ROLES.find((r) => r.id === roleId);
      if (!role) return;
      const saved = State.isRoleSaved(role.id);
      modalBody.innerHTML = `
        <span class="dept-chip" style="background:${role.deptSoftBg};color:${role.deptAccent};">${role.deptName}</span>
        <h2 id="role-modal-title" style="margin-top:0.45rem;">${role.title}</h2>
        <p style="color:var(--text-muted);">${role.summary}</p>
        <div class="kpi-strip" style="margin-top:0.75rem;">
          <div class="kpi-box"><small>Starting Compensation</small><strong>${role.salaryRange}</strong></div>
          <div class="kpi-box"><small>Work Style</small><strong>${role.workStyle}</strong></div>
        </div>

        <h3 style="margin-top:1rem;">Key Responsibilities</h3>
        <ul style="padding-left:1.2rem;font-size:0.9rem;">
          ${role.responsibilities.map((item) => `<li>${item}</li>`).join("")}
        </ul>

        <h3 style="margin-top:1rem;">Required Skills &amp; Certifications</h3>
        <div class="tag-list" style="margin-bottom:0.65rem;">
          ${role.skills.map((s) => `<span class="tag">${s}</span>`).join("")}
        </div>
        <p style="font-size:0.88rem;"><strong>Recommended Certifications / Exams:</strong> ${role.certifications.join(" &bull; ")}</p>

        <h3 style="margin-top:1rem;">Career Growth Roadmap</h3>
        <div class="roadmap-steps">
          ${role.roadmap.map((step) => `
            <div class="roadmap-step">
              <small style="color:var(--text-muted);font-weight:700;">${step.stage}</small>
              <strong style="display:block;margin:0.2rem 0;">${step.role}</strong>
              <span style="font-size:0.84rem;color:${role.deptAccent};font-weight:700;">${step.pay}</span>
            </div>
          `).join("")}
        </div>

        <div style="display:flex;gap:0.65rem;flex-wrap:wrap;margin-top:1.35rem;padding-top:1rem;border-top:1px solid var(--border-light);">
          <button class="btn btn-primary" id="modal-launch-lab" type="button">Practice in ${role.deptShortName} Lab &rarr;</button>
          <button class="btn btn-outline ${saved ? "saved" : ""}" id="modal-save-role" type="button">${saved ? "★ Saved in Dashboard" : "☆ Save Role"}</button>
        </div>
      `;

      modalBackdrop.hidden = false;
      modalClose.focus();

      modalBody.querySelector("#modal-launch-lab").addEventListener("click", () => {
        modalBackdrop.hidden = true;
        window.BComApp.openLab(role.deptId);
      });
      modalBody.querySelector("#modal-save-role").addEventListener("click", (e) => {
        const added = State.toggleSavedRole(role.id);
        e.currentTarget.classList.toggle("saved", added);
        e.currentTarget.textContent = added ? "★ Saved in Dashboard" : "☆ Save Role";
        window.BComApp.Toast(added ? "Saved to Student Dashboard" : "Removed from Saved Roles");
      });
    }

    modalClose.addEventListener("click", () => { modalBackdrop.hidden = true; });
    modalBackdrop.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) modalBackdrop.hidden = true;
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modalBackdrop.hidden) modalBackdrop.hidden = true;
    });

    State.subscribe(() => {
      detailEl.querySelectorAll(".exp-save-role").forEach((b) => {
        const saved = State.isRoleSaved(b.dataset.save);
        b.classList.toggle("saved", saved);
        b.textContent = saved ? "★ Saved" : "☆ Save";
      });
    });

    window.BComApp.openDepartment = renderDepartmentExplorer;
    window.BComApp.openRoleModal = openRoleModal;

    renderDepartmentExplorer(activeDeptId);
  }

  window.BComApp.initExplorer = initExplorer;
})();
