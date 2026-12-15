(function () {
  "use strict";
  window.BComApp = window.BComApp || {};

  function showToast(msg) {
    const box = document.getElementById("toast-container");
    if (!box) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3200);
  }

  window.BComApp.Toast = showToast;

  document.addEventListener("DOMContentLoaded", () => {
    const DEPARTMENTS = window.BComApp.DEPARTMENTS;
    const MODULES = window.BComApp.LAB_MODULES;
    const State = window.BComApp.State;

    const views = {
      home: document.getElementById("view-home"),
      finder: document.getElementById("view-finder"),
      departments: document.getElementById("view-departments"),
      labs: document.getElementById("view-labs"),
      dashboard: document.getElementById("view-dashboard")
    };

    const mobileBtn = document.getElementById("mobile-menu-btn");
    const mobileNav = document.getElementById("mobile-nav");
    let activeView = "home";
    let activeLabDept = "accounting";
    let labRendered = false;

    function navigate(viewName, options) {
      if (!views[viewName]) return;
      const opts = options || {};
      activeView = viewName;
      Object.entries(views).forEach(([key, sec]) => {
        const isCurrent = key === viewName;
        sec.hidden = !isCurrent;
        sec.classList.toggle("active", isCurrent);
      });
      document.querySelectorAll("[data-nav]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.nav === viewName);
      });
      mobileNav.hidden = true;
      mobileBtn.setAttribute("aria-expanded", "false");

      if (viewName === "dashboard") {
        window.BComApp.renderDashboard();
      } else if (viewName === "labs" && !opts.skipLabRender) {
        if (!labRendered) {
          renderLabHub(activeLabDept);
        } else {
          syncLabBadges();
        }
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function openLab(deptId, subTabId) {
      activeLabDept = deptId || "accounting";
      navigate("labs", { skipLabRender: true });
      renderLabHub(activeLabDept, subTabId);
    }

    window.BComApp.navigate = navigate;
    window.BComApp.openLab = openLab;

    // Render Home Overview Cards
    function renderHome() {
      const deptGrid = document.getElementById("home-dept-cards");
      deptGrid.innerHTML = DEPARTMENTS.map((d) => `
        <article class="dept-card" style="--dept-accent:${d.accent};--dept-soft:${d.softBg};">
          <div>
            <div class="dept-card-top">
              <span class="dept-icon">${d.icon}</span>
              <span class="role-count-pill">${d.roles.length} Job Roles</span>
            </div>
            <h3>${d.name}</h3>
            <p>${d.tagline}</p>
            <ul class="dept-role-preview">
              ${d.roles.slice(0, 3).map((r) => `<li>${r.title.split("(")[0].trim()}</li>`).join("")}
              ${d.roles.length > 3 ? `<li>+${d.roles.length - 3} more</li>` : ""}
            </ul>
          </div>
          <div class="dept-card-actions">
            <button class="btn btn-sm btn-outline home-explore-dept" data-dept="${d.id}" type="button">Explore Roles</button>
            <button class="btn btn-sm btn-primary home-open-lab" data-dept="${d.id}" type="button" style="background:${d.accent};border-color:${d.accent};">Open Lab</button>
          </div>
        </article>
      `).join("");

      deptGrid.querySelectorAll(".home-explore-dept").forEach((b) => {
        b.addEventListener("click", () => {
          navigate("departments");
          window.BComApp.openDepartment(b.dataset.dept);
        });
      });
      deptGrid.querySelectorAll(".home-open-lab").forEach((b) => {
        b.addEventListener("click", () => openLab(b.dataset.dept));
      });

      const labGrid = document.getElementById("home-lab-highlights");
      labGrid.innerHTML = DEPARTMENTS.map((d) => {
        const modCount = MODULES.filter((m) => m.deptId === d.id).length;
        return `
          <div class="lab-highlight-card" style="border-left:4px solid ${d.accent};">
            <div>
              <span class="dept-chip" style="background:${d.softBg};color:${d.accent};">${d.shortName} &bull; ${modCount} Modules</span>
              <h3 style="margin-top:0.45rem;">${d.labTitle}</h3>
              <p style="font-size:0.86rem;color:var(--text-muted);">${d.labSummary}</p>
            </div>
            <button class="btn btn-sm btn-secondary home-launch-lab" data-dept="${d.id}" type="button">Start Simulation &rarr;</button>
          </div>
        `;
      }).join("");

      labGrid.querySelectorAll(".home-launch-lab").forEach((b) => {
        b.addEventListener("click", () => openLab(b.dataset.dept));
      });
    }

    function syncLabBadges() {
      const doneMap = State.getState().completedLabs;
      const switcher = document.getElementById("lab-dept-switcher");
      if (switcher) {
        switcher.querySelectorAll(".dept-tab").forEach((btn) => {
          const dept = DEPARTMENTS.find((d) => d.id === btn.dataset.dept);
          if (!dept) return;
          const prog = State.getDeptProgress(dept.id);
          const labelSpan = btn.querySelector("span:last-child");
          if (labelSpan) labelSpan.textContent = `${dept.shortName} (${prog.done}/${prog.total})`;
        });
      }
      const workspace = document.getElementById("lab-workspace");
      if (workspace) {
        workspace.querySelectorAll(".lab-subtab").forEach((b) => {
          const tick = b.querySelector(".done-tick");
          if (doneMap[b.dataset.sub]) {
            if (!tick) b.insertAdjacentHTML("afterbegin", '<span class="done-tick">&#10003; </span>');
          } else if (tick) {
            tick.remove();
          }
        });
      }
    }

    // Practice Lab Hub Switcher
    function renderLabHub(deptId, subTabId) {
      activeLabDept = deptId || activeLabDept;
      labRendered = true;
      const switcher = document.getElementById("lab-dept-switcher");
      const workspace = document.getElementById("lab-workspace");
      const summaryEl = document.getElementById("lab-completed-summary");

      const doneCount = Object.keys(State.getState().completedLabs).length;
      summaryEl.textContent = `${doneCount} / ${MODULES.length} Modules`;

      switcher.innerHTML = DEPARTMENTS.map((d) => {
        const prog = State.getDeptProgress(d.id);
        return `
          <button class="dept-tab ${d.id === activeLabDept ? "active" : ""}" data-dept="${d.id}" type="button" style="--dept-accent:${d.accent}">
            <span>${d.icon}</span>
            <span>${d.shortName} (${prog.done}/${prog.total})</span>
          </button>
        `;
      }).join("");

      switcher.querySelectorAll(".dept-tab").forEach((btn) => {
        btn.addEventListener("click", () => renderLabHub(btn.dataset.dept));
      });

      const labRenderer = window.BComApp.Labs && window.BComApp.Labs[activeLabDept];
      if (labRenderer) {
        labRenderer(workspace, subTabId);
      }
    }

    // Header & Footer Navigation
    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        navigate(el.dataset.nav);
      });
    });

    mobileBtn.addEventListener("click", () => {
      const open = mobileNav.hidden;
      mobileNav.hidden = !open;
      mobileBtn.setAttribute("aria-expanded", String(open));
    });

    // Keep header XP & badge synced
    function syncHeaderStats() {
      const st = State.getState();
      const done = Object.keys(st.completedLabs).length;
      document.getElementById("header-xp-text").textContent = `${State.getXP()} XP`;
      document.getElementById("nav-saved-count").textContent = String(done + st.savedRoleIds.length);
      const summaryEl = document.getElementById("lab-completed-summary");
      if (summaryEl) summaryEl.textContent = `${done} / ${MODULES.length} Modules`;
      syncLabBadges();
    }

    State.subscribe(syncHeaderStats);

    // Initialize Modules
    renderHome();
    window.BComApp.initCareerFinder();
    window.BComApp.initExplorer();
    syncHeaderStats();
  });
})();
