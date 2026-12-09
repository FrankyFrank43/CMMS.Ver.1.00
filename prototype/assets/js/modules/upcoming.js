/* =========================================================
   Module: Upcoming modules (requirement-gathering pages)
   Registers every module except Dashboard until it is built.
   ========================================================= */
(function () {
  "use strict";
  const CMMS = (window.CMMS = window.CMMS || {});
  const { icon, esc, card, pageHead, toast } = CMMS.ui;

  function plannedCard(mod) {
    const items =
      mod.planned && mod.planned.length
        ? mod.planned
            .map(
              (p) => `<div class="check-list__item">
                ${icon("circle-dashed")}
                <span><b>${esc(p.title)}</b><small>${esc(p.desc)}</small></span>
              </div>`
            )
            .join("")
        : "";

    return card({
      title: "Planned capabilities",
      sub: "Based on typical CMMS scope — to be confirmed with you",
      actions: `<span class="tag">${icon("list-checks")}${mod.planned.length} areas</span>`,
      body: `<div class="check-list">${items}</div>`
    });
  }

  function briefCard(mod) {
    return card({
      flush: true,
      body: `<img src="${mod.image}" alt="${esc(mod.label)}" style="width:100%;height:168px;object-fit:cover" loading="lazy" />
        <div style="padding:18px 19px 20px">
          <div class="eyebrow muted">How we build it</div>
          <div class="text-sm strong" style="margin-bottom:6px">Tell me the fields, rules and workflow</div>
          <p class="text-sm muted" style="line-height:1.6">
            Describe what this module must capture — screens, data fields, approvals, notifications and reports.
            I will build it directly into this prototype, matching the existing design system.
          </p>
          <div class="flex wrap gap-2 mt-3">
            <span class="tag">${icon("form-input")}Forms & fields</span>
            <span class="tag">${icon("workflow")}Approvals</span>
            <span class="tag">${icon("chart-column")}Reports</span>
          </div>
          <div class="divider"></div>
          <button class="btn btn--primary" style="width:100%" data-demo="Send the ${esc(mod.label)} requirements in chat and this page becomes the real module.">
            ${icon("message-square-text")}Share ${esc(mod.label)} requirements
          </button>
        </div>`
    });
  }

  CMMS.data.modules
    .filter((m) => m.id !== "dashboard")
    .forEach((mod) => {
      CMMS.router.register(mod.id, {
        title: mod.label,
        group: mod.group,
        render() {
          return `
            ${pageHead({
              eyebrow: mod.group,
              title: mod.label,
              sub: "This module is queued for its build session. The shell, navigation and design system are ready for it.",
              actions: `
                <button class="btn" data-goto="dashboard">${icon("layout-dashboard")}Dashboard</button>
                <button class="btn btn--soft" data-demo="Module specifications are collected in chat, one module at a time.">${icon("clipboard-pen-line")}Module brief</button>
              `
            })}
            <div class="stack">
              <section class="module-hero">
                <div class="module-hero__icon">${icon(mod.icon)}</div>
                <div class="grow">
                  <div class="eyebrow muted">Module preview</div>
                  <h2>What ${esc(mod.label)} will cover</h2>
                  <p>${esc(mod.description || "")}</p>
                </div>
                <span class="status-chip"><span class="dot"></span>Awaiting requirements</span>
              </section>

              <div class="grid grid--12">
                <div class="col-7">${plannedCard(mod)}</div>
                <div class="col-5">${briefCard(mod)}</div>
              </div>

              <div class="flex center gap-2 text-xs faint" style="justify-content:flex-end">
                ${icon("info", "ic--sm")}Module ${CMMS.data.modules.findIndex((m) => m.id === mod.id) + 1} of ${CMMS.data.modules.length} · prototype build 0.1
              </div>
            </div>`;
        }
      });
    });
})();
