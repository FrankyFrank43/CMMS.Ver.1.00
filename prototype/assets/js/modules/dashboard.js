/* =========================================================
   Module: Dashboard
   ========================================================= */
(function () {
  "use strict";
  const CMMS = (window.CMMS = window.CMMS || {});
  const { icon, esc, fmt, card, kpiCard, pill, avatar, who, progress, pageHead, toast } = CMMS.ui;
  const { donut, bars, stacked } = CMMS.charts;

  const RANGES = {
    week: { factor: 0.29, label: "past 7 days", compliance: 92.6, mttr: 3.1, down: 4, open: 37 },
    month: { factor: 1, label: "past 30 days", compliance: 94.2, mttr: 3.4, down: 6, open: 128 },
    quarter: { factor: 2.86, label: "past 90 days", compliance: 93.4, mttr: 3.7, down: 9, open: 366 }
  };

  function kpiGrid(rangeKey) {
    const r = RANGES[rangeKey] || RANGES.month;
    const list = CMMS.data.kpis.map((k) => {
      const copy = Object.assign({}, k);
      if (k.label === "Open work orders") {
        copy.value = r.open;
        copy.hint = rangeKey === "week" ? "8 due today · 2 overdue" : rangeKey === "quarter" ? "112 closed · 366 raised" : k.hint;
      }
      if (k.label === "PM compliance") {
        copy.value = r.compliance;
        copy.hint = rangeKey === "week" ? "Target 95% · 6 tasks due" : k.hint;
      }
      if (k.label === "Mean time to repair") {
        copy.value = r.mttr;
        copy.hint = rangeKey === "quarter" ? "Trend improving since Sep" : k.hint;
      }
      if (k.label === "Assets down") {
        copy.value = r.down;
        copy.hint = rangeKey === "week" ? "0 critical · 1 awaiting parts" : k.hint;
      }
      return copy;
    });
    return `<div class="grid grid--12" id="kpi-grid">${list.map((k) => `<div class="col-3">${kpiCard(k)}</div>`).join("")}</div>`;
  }

  function statusCard() {
    const items = CMMS.data.woStatus;
    const total = items.reduce((s, i) => s + i.value, 0);
    return card({
      title: "Work order status",
      sub: "All open and recently closed jobs",
      actions: `<button class="card__link" data-goto="work-order">View all ${icon("arrow-up-right")}</button>`,
      body: `<div class="flex center gap-3" style="flex-wrap:wrap">
          <div class="donut-wrap">
            ${donut(items, { size: 156, stroke: 16 })}
            <div class="donut-center"><b>${total}</b><span>Total</span></div>
          </div>
          <div class="legend grow">
            ${items
              .map(
                (i) => `<div class="legend__item">
                  <span class="legend__swatch" style="background:${i.color}"></span>
                  <span class="legend__label">${esc(i.label)}</span>
                  <span class="legend__value">${i.value}<small>${Math.round((i.value / total) * 100)}%</small></span>
                </div>`
              )
              .join("")}
          </div>
        </div>`
    });
  }

  function complianceCard() {
    return card({
      title: "Preventive maintenance compliance",
      sub: "On-time completion by month",
      actions: `<span class="tag">${icon("target")}Target 95%</span>`,
      body: `${bars(CMMS.data.compliance, { min: 80, max: 100, unit: "%" })}
        <div class="compliance-line">${icon("trending-up")}94.2% month to date · <b style="color:var(--success)">+2.1 pts</b> vs November</div>`
    });
  }

  function alertsCard() {
    return card({
      title: "Attention needed",
      sub: "Escalations across the plant",
      actions: `<button class="icon-btn" style="width:30px;height:30px" data-demo="Alert rules will live in Settings." aria-label="Alert settings">${icon("sliders-horizontal", "ic--sm")}</button>`,
      body: `<div style="display:flex;flex-direction:column;gap:2px">
        ${CMMS.data.alerts
          .map(
            (a) => `<div class="alert-row" data-goto="${a.count === 8 ? "spareparts" : a.icon === "gauge" ? "meters" : a.icon === "shield-alert" ? "ptw" : "preventive-maintenance"}">
              <span class="alert-row__icon ${a.tone}">${icon(a.icon)}</span>
              <div class="alert-row__body"><b>${esc(a.title)}</b><span>${esc(a.meta)}</span></div>
              <span class="alert-row__count ${a.tone}">${a.count}</span>
            </div>`
          )
          .join("")}
      </div>`
    });
  }

  function upcomingCard() {
    return card({
      title: "Upcoming preventive maintenance",
      sub: "Next 7 days · 6 tasks scheduled",
      actions: `<button class="card__link" data-goto="calendar">Calendar ${icon("arrow-up-right")}</button>`,
      flush: true,
      body: `<div class="list">
        ${CMMS.data.upcomingPM
          .map(
            (p) => `<div class="list__row" data-pm="${esc(p.title)}">
              <div class="date-chip ${p.today ? "today" : ""}"><b>${p.day}</b><span>${p.month}</span></div>
              <div class="li-main">
                <b>${esc(p.title)}</b>
                <span>${icon("box")}${esc(p.asset)} · ${esc(p.due)}</span>
              </div>
              ${p.today ? pill("Due today", "danger") : `<span class="tag">${esc(p.frequency)}</span>`}
              ${avatar(p.avatar, p.owner, "avatar--sm")}
            </div>`
          )
          .join("")}
      </div>`
    });
  }

  function assetCard() {
    return card({
      title: "Asset health",
      sub: "Critical equipment · live condition",
      actions: `<button class="card__link" data-goto="assets">All assets ${icon("arrow-up-right")}</button>`,
      body: `<div class="asset-grid">
        ${CMMS.data.assets
          .map(
            (a) => `<div class="asset-mini" data-goto="assets" title="${esc(a.name)} · ${esc(a.tag)}">
              <img class="asset-mini__img" src="${a.image}" alt="${esc(a.name)}" loading="lazy" />
              <div class="asset-mini__body">
                <div class="asset-mini__top"><b>${esc(a.name)}</b>${pill(a.status, a.tone)}</div>
                <div class="asset-mini__meta">${esc(a.tag)} · ${esc(a.location)}</div>
                <div class="asset-mini__health">
                  ${progress(a.health, a.health < 50 ? "danger" : a.health < 75 ? "warning" : "success")}
                  <span>${a.health}%</span>
                </div>
              </div>
            </div>`
          )
          .join("")}
      </div>`
    });
  }

  function workOrdersCard() {
    const rows = CMMS.data.workOrders
      .map(
        (w) => `<tr data-wo="${w.id}">
          <td class="nowrap"><span class="wo-id">${w.id}</span></td>
          <td><div class="cell-title">${esc(w.title)}</div><div class="cell-sub">${esc(w.type)} · ${esc(w.asset)}</div></td>
          <td class="nowrap">${pill(w.priority, w.priorityTone)}</td>
          <td class="nowrap">${pill(w.status, w.statusTone)}</td>
          <td class="nowrap">${who(w.owner, "", w.avatar, "avatar--sm")}</td>
          <td class="nowrap"><div class="cell-title">${esc(w.due)}</div><div class="cell-sub" style="color:var(--${w.slaTone === "neutral" ? "faint" : w.slaTone})">${esc(w.sla)}</div></td>
          <td class="right">${icon("chevron-right", "row-arrow")}</td>
        </tr>`
      )
      .join("");

    return card({
      title: "Recent work orders",
      sub: "Live queue · Shift A",
      actions: `<button class="btn btn--sm" data-goto="work-order">Open module ${icon("arrow-right", "ic--sm")}</button>`,
      flush: true,
      body: `<div class="table-wrap">
        <table class="table table--wide">
          <thead><tr>
            <th>WO</th><th>Job</th><th>Priority</th><th>Status</th><th>Assigned</th><th>Due</th><th></th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`
    });
  }

  function workloadCard() {
    return card({
      title: "Technician workload",
      sub: "Open jobs vs capacity · today",
      actions: `<button class="icon-btn" style="width:30px;height:30px" data-goto="administration" aria-label="Team">${icon("users", "ic--sm")}</button>`,
      body: `<div class="workload">
        ${CMMS.data.technicians
          .map(
            (t) => `<div class="workload__row">
              ${avatar(t.avatar, t.name)}
              <div class="workload__meta">
                <div class="workload__top"><b>${esc(t.name)}</b><span><b>${t.open}</b> open</span></div>
                ${progress(t.load, t.load > 80 ? "danger" : t.load > 65 ? "warning" : "success")}
              </div>
            </div>`
          )
          .join("")}
      </div>
      <div class="divider"></div>
      <div class="row-between">
        <div class="flex center gap-2 text-xs muted">${icon("users", "ic--sm")}18 technicians on shift</div>
        <span class="pill pill--success pill--plain">78% utilised</span>
      </div>`
    });
  }

  function hero() {
    const org = CMMS.data.org;
    return `<section class="hero">
      <img class="hero__img" src="${CMMS.data.heroImage}" alt="Production plant floor" />
      <span class="hero__img--grad"></span>
      <div class="hero__body">
        <span class="hero__live"><span class="dot"></span>Live · ${esc(org.shift)}</span>
        <h2>Plant 1 is running at 94% availability</h2>
        <p>Five of six lines are producing. Packing PK-07 is down and covered by WO-2481 — the critical belt replacement is already in progress.</p>
        <div class="hero__stats">
          <div class="hero__stat"><b class="ok">${org.linesRunning}/${org.linesTotal}</b><span>Lines running</span></div>
          <div class="hero__stat"><b>128</b><span>Open work orders</span></div>
          <div class="hero__stat"><b>18</b><span>Techs on shift</span></div>
          <div class="hero__stat"><b class="bad">6</b><span>Assets down</span></div>
        </div>
      </div>
    </section>`;
  }

  /* ---------- drawers ---------- */
  function openWorkOrder(id) {
    const w = CMMS.data.workOrders.find((x) => x.id === id);
    if (!w) return;
    const steps = w.steps
      .map((s) => `<div class="tl-item ${esc(s[2])}"><b>${esc(s[0])}</b><span>${esc(s[1])}</span></div>`)
      .join("");

    CMMS.ui.openDrawer({
      eyebrow: `Work order · ${w.id}`,
      title: esc(w.title),
      sub: `${esc(w.type)} maintenance · ${esc(w.location)}`,
      body: `
        <div class="flex wrap gap-2 mb-4">${pill(w.priority + " priority", w.priorityTone)}${pill(w.status, w.statusTone)}<span class="tag">${icon("clock")}${esc(w.age)} open</span></div>
        <div class="kv">
          <div class="kv__item"><span>Asset</span><b>${esc(w.asset)}</b></div>
          <div class="kv__item"><span>Assigned to</span><b>${esc(w.owner)}</b></div>
          <div class="kv__item"><span>Due</span><b>${esc(w.due)}</b></div>
          <div class="kv__item"><span>SLA</span><b>${esc(w.sla)}</b></div>
        </div>
        <div class="divider"></div>
        <div class="text-xs strong mb-2" style="letter-spacing:.06em;text-transform:uppercase;color:var(--faint)">Description</div>
        <p class="text-sm" style="color:var(--text-2);line-height:1.6">${esc(w.description)}</p>
        <div class="divider"></div>
        <div class="text-xs strong mb-3" style="letter-spacing:.06em;text-transform:uppercase;color:var(--faint)">Activity</div>
        <div class="timeline">${steps}</div>`,
      footer: `<button class="btn" data-demo="Reassignment will be part of the Work Order module.">${icon("user-round-check")}Reassign</button>
        <button class="btn btn--primary" data-demo="Full work order execution is the next module to build.">${icon("arrow-up-right")}Open work order</button>`
    });
  }

  function openPM(title) {
    const p = CMMS.data.upcomingPM.find((x) => x.title === title);
    if (!p) return;
    CMMS.ui.openDrawer({
      eyebrow: "Preventive maintenance",
      title: esc(p.title),
      sub: `${esc(p.asset)} · ${esc(p.frequency)}`,
      body: `
        <div class="flex wrap gap-2 mb-4">${pill(p.today ? "Due today" : "Scheduled", p.today ? "danger" : "info")}<span class="tag">${icon("repeat")}${esc(p.frequency)}</span></div>
        <div class="kv">
          <div class="kv__item"><span>Asset</span><b>${esc(p.asset)}</b></div>
          <div class="kv__item"><span>Due</span><b>${esc(p.due)}</b></div>
          <div class="kv__item"><span>Assigned</span><b>${esc(p.owner)}</b></div>
          <div class="kv__item"><span>Checklist</span><b>8 tasks · 45 min</b></div>
        </div>
        <div class="divider"></div>
        <div class="text-xs strong mb-2" style="letter-spacing:.06em;text-transform:uppercase;color:var(--faint)">Checklist preview</div>
        <div class="check-list">
          <div class="check-list__item">${icon("circle-check")}<span><b>Isolate and lock out equipment</b><small>LOTO point L-02 · verify zero energy</small></span></div>
          <div class="check-list__item">${icon("circle-check")}<span><b>Inspect for leaks and abnormal noise</b><small>Record findings and photos</small></span></div>
          <div class="check-list__item">${icon("circle-check")}<span><b>Lubricate drive and bearings</b><small>Grease type G-220 · 6 points</small></span></div>
          <div class="check-list__item">${icon("circle-check")}<span><b>Log readings and close task</b><small>Vibration, temperature, pressure</small></span></div>
        </div>`,
      footer: `<button class="btn" data-demo="Scheduling controls arrive with the PM module.">${icon("calendar")}Reschedule</button>
        <button class="btn btn--primary" data-demo="PM execution will be built in the Preventive Maintenance module.">${icon("play")}Start task</button>`
    });
  }

  /* ---------- module ---------- */
  CMMS.router.register("dashboard", {
    title: "Dashboard",
    group: "Overview",
    render() {
      const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
      const hour = new Date().getHours();
      const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
      const first = CMMS.data.user.name.split(" ")[1] || "Fariz";

      return `
        ${pageHead({
          eyebrow: `Plant 1 · Klang · ${today}`,
          title: `${greet}, ${first}`,
          sub: "Here is what needs your attention across the plant today. Shift A is on duty and five of six lines are running.",
          actions: `
            <div class="segmented" id="range-filter">
              <button data-range="week">7 days</button>
              <button data-range="month" class="is-active">30 days</button>
              <button data-range="quarter">Quarter</button>
            </div>
            <button class="btn" data-demo="Report export will be added to the Dashboard module.">${icon("download")}Export</button>
            <button class="btn btn--primary" data-demo="The Work Order module is next on the build list.">${icon("plus")}New work order</button>
          `
        })}
        <div class="stack">
          ${hero()}
          ${kpiGrid("month")}
          <div class="grid grid--12">
            <div class="col-4">${statusCard()}</div>
            <div class="col-5">${complianceCard()}</div>
            <div class="col-3">${alertsCard()}</div>
          </div>
          <div class="grid grid--12">
            <div class="col-7">${upcomingCard()}</div>
            <div class="col-5">${assetCard()}</div>
          </div>
          <div class="grid grid--12">
            <div class="col-9">${workOrdersCard()}</div>
            <div class="col-3">${workloadCard()}</div>
          </div>
          <div class="flex center gap-2 text-xs faint" style="justify-content:flex-end;padding-top:2px">
            ${icon("refresh-cw", "ic--sm")}Live demo data · prototype build 0.1
          </div>
        </div>`;
    },

    mount(page) {
      const range = page.querySelector("#range-filter");
      range.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-range]");
        if (!btn || btn.classList.contains("is-active")) return;
        range.querySelectorAll("button").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        const key = btn.dataset.range;
        const holder = page.querySelector("#kpi-grid");
        holder.outerHTML = kpiGrid(key);
        CMMS.ui.refresh();
        toast({ title: `Showing ${RANGES[key].label}`, message: "KPI figures recalculated for the selected period.", tone: "brand", icon: "calendar-range" });
      });

      page.addEventListener("click", (e) => {
        const wo = e.target.closest("[data-wo]");
        if (wo) {
          openWorkOrder(wo.dataset.wo);
          return;
        }
        const pm = e.target.closest("[data-pm]");
        if (pm) openPM(pm.dataset.pm);
      });
    }
  });
})();
