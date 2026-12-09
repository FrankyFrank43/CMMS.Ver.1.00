/* =========================================================
   CMMS — UI primitives & helpers
   ========================================================= */
(function () {
  "use strict";
  const CMMS = (window.CMMS = window.CMMS || {});

  /* ---------- helpers ---------- */
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const icon = (name, cls) => `<i data-lucide="${name}" class="ic${cls ? " " + cls : ""}"></i>`;

  const refresh = () => {
    if (window.lucide && window.lucide.createIcons) {
      window.lucide.createIcons({ attrs: { "stroke-width": "1.8" } });
    }
  };

  const fmt = (n) => new Intl.NumberFormat("en-US").format(n);

  const initials = (name) =>
    String(name || "")
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase();

  const toneClass = (tone) =>
    ["success", "warning", "danger", "info", "brand", "neutral"].includes(tone) ? tone : "neutral";

  /* ---------- primitives ---------- */
  function pill(text, tone, plain) {
    return `<span class="pill pill--${toneClass(tone)}${plain ? " pill--plain" : ""}">${esc(text)}</span>`;
  }

  function tag(text, iconName) {
    return `<span class="tag">${iconName ? icon(iconName, "ic--sm") : ""}${esc(text)}</span>`;
  }

  function avatar(src, name, cls) {
    if (!src) {
      return `<span class="avatar ${cls || ""}" style="display:grid;place-items:center;font-size:10.5px;font-weight:700;color:var(--muted);background:var(--surface-3)">${initials(name)}</span>`;
    }
    return `<img class="avatar ${cls || ""}" src="${src}" alt="${esc(name || "")}" loading="lazy" />`;
  }

  function who(name, sub, src, cls) {
    return `<div class="who">
      ${avatar(src, name, cls)}
      <div class="who__meta"><b>${esc(name)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</div>
    </div>`;
  }

  function progress(value, tone) {
    return `<div class="progress ${tone ? "progress--" + tone : ""}"><i style="width:${Math.max(0, Math.min(100, value))}%"></i></div>`;
  }

  function card(opts) {
    const o = Object.assign({ title: "", sub: "", actions: "", body: "", flush: false, cls: "", id: "" }, opts || {});
    const head = o.title
      ? `<div class="card__head ${o.flush ? "card__head--bordered" : ""}">
          <div class="grow"><div class="card__title">${o.title}</div>${o.sub ? `<div class="card__sub">${o.sub}</div>` : ""}</div>
          ${o.actions ? `<div class="card__actions">${o.actions}</div>` : ""}
        </div>`
      : "";
    return `<section class="card ${o.cls}" ${o.id ? `id="${o.id}"` : ""}>
      ${head}
      <div class="card__body ${o.flush ? "card__body--flush" : ""}">${o.body}</div>
    </section>`;
  }

  function kpiCard(k) {
    const color = k.deltaTone === "success" ? "#10b981" : "#ef4444";
    const arrow = k.deltaDir === "up" ? "arrow-up-right" : k.deltaDir === "down" ? "arrow-down-right" : "minus";
    const good = k.deltaTone === "success";
    return `<article class="card kpi">
      <div class="kpi__top">
        <span class="kpi__icon">${icon(k.icon)}</span>
        <span class="kpi__label">${esc(k.label)}</span>
        <span class="kpi__delta ${good ? "up" : "down"}">${icon(arrow)}${esc(k.delta)}</span>
      </div>
      <div class="kpi__value"><b>${typeof k.value === "number" ? fmt(k.value) : esc(k.value)}</b>${k.unit ? `<span>${esc(k.unit)}</span>` : ""}</div>
      <div class="kpi__foot">
        <span class="kpi__hint">${esc(k.hint)}</span>
        ${CMMS.charts.sparkline(k.spark, { color, width: 104, height: 32 })}
      </div>
    </article>`;
  }

  function emptyState(iconName, title, text, action) {
    return `<div class="empty">
      <span class="empty__ico">${icon(iconName, "ic--lg")}</span>
      <b>${esc(title)}</b>
      <p>${esc(text)}</p>
      ${action || ""}
    </div>`;
  }

  function pageHead(opts) {
    return `<header class="page-head">
      <div>
        <div class="eyebrow">${opts.eyebrow || ""}</div>
        <h1 class="page-title">${opts.title}</h1>
        ${opts.sub ? `<p class="page-sub">${opts.sub}</p>` : ""}
      </div>
      ${opts.actions ? `<div class="page-head__actions">${opts.actions}</div>` : ""}
    </header>`;
  }

  /* ---------- toast ---------- */
  function toast(opts) {
    const o = typeof opts === "string" ? { title: opts } : opts || {};
    const root = document.getElementById("toast-root");
    if (!root) return;
    const el = document.createElement("div");
    el.className = "toast";
    const ico = o.tone ? o.tone : "brand";
    el.innerHTML = `<span class="toast__ico ${ico === "brand" ? "" : ico}">${icon(o.icon || "info")}</span>
      <div><b>${esc(o.title || "")}</b>${o.message ? `<p>${esc(o.message)}</p>` : ""}</div>`;
    root.appendChild(el);
    refresh();
    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 260);
    }, o.duration || 3800);
  }

  /* ---------- drawer ---------- */
  let drawerEls = null;

  function closeDrawer() {
    if (!drawerEls) return;
    const { backdrop, drawer } = drawerEls;
    drawerEls = null;
    backdrop.classList.remove("is-open");
    drawer.classList.remove("is-open");
    setTimeout(() => {
      backdrop.remove();
      drawer.remove();
    }, 320);
    document.body.style.overflow = "";
  }

  function openDrawer(opts) {
    closeDrawer();
    const root = document.getElementById("overlay-root");
    const backdrop = document.createElement("div");
    backdrop.className = "drawer-backdrop";
    backdrop.addEventListener("click", closeDrawer);

    const drawer = document.createElement("aside");
    drawer.className = "drawer";
    drawer.setAttribute("role", "dialog");
    drawer.setAttribute("aria-modal", "true");
    drawer.innerHTML = `
      <div class="drawer__head">
        <div class="grow">
          <div class="eyebrow">${opts.eyebrow || "Details"}</div>
          <div class="drawer__title">${opts.title || ""}</div>
          ${opts.sub ? `<div class="drawer__sub">${opts.sub}</div>` : ""}
        </div>
        <button class="icon-btn" data-close aria-label="Close panel">${icon("x")}</button>
      </div>
      <div class="drawer__body">${opts.body || ""}</div>
      ${opts.footer ? `<div class="drawer__foot">${opts.footer}</div>` : ""}`;

    drawer.querySelector("[data-close]").addEventListener("click", closeDrawer);

    root.appendChild(backdrop);
    root.appendChild(drawer);
    document.body.style.overflow = "hidden";
    drawerEls = { backdrop, drawer };

    requestAnimationFrame(() => {
      backdrop.classList.add("is-open");
      drawer.classList.add("is-open");
    });
    refresh();
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawerEls) closeDrawer();
  });

  CMMS.ui = {
    esc,
    icon,
    refresh,
    fmt,
    initials,
    pill,
    tag,
    avatar,
    who,
    progress,
    card,
    kpiCard,
    emptyState,
    pageHead,
    toast,
    openDrawer,
    closeDrawer
  };
})();
