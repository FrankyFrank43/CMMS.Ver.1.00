/* =========================================================
   CMMS — application shell: sidebar, topbar, menus, palette
   ========================================================= */
(function () {
  "use strict";
  const CMMS = (window.CMMS = window.CMMS || {});
  const { icon, esc, refresh, avatar, fmt } = CMMS.ui;

  let paletteEl = null;
  let openDropdown = null;
  let scrim = null;

  /* ---------- nav markup ---------- */
  function navMarkup() {
    const groups = [];
    CMMS.data.modules.forEach((m) => {
      let g = groups.find((x) => x.name === m.group);
      if (!g) groups.push((g = { name: m.group, items: [] }));
      g.items.push(m);
    });

    return groups
      .map(
        (g) => `<div class="nav-group">
          <div class="nav-group__label">${esc(g.name)}</div>
          ${g.items
            .map(
              (m) => `<a class="nav-item" href="#/${m.id}" data-nav="${m.id}" title="${esc(m.label)}">
                ${icon(m.icon)}
                <span class="label">${esc(m.label)}</span>
                ${m.badge ? `<span class="nav-item__badge ${m.badgeTone === "danger" ? "danger" : ""}">${esc(m.badge)}</span>` : ""}
              </a>`
            )
            .join("")}
        </div>`
      )
      .join("");
  }

  const notifications = () =>
    CMMS.data.notifications
      .map(
        (n) => `<div class="notif__item">
          <span class="notif__ico alert-row__icon ${n.tone}">${icon(n.icon)}</span>
          <div class="notif__txt">${n.text}<small>${esc(n.time)}</small></div>
        </div>`
      )
      .join("");

  const userMenu = () => `<div class="dropdown">
      <div class="dropdown__label">${esc(CMMS.data.user.name)}</div>
      <div class="dropdown__meta">${esc(CMMS.data.user.role)} · ${esc(CMMS.data.org.plant)}</div>
      <div class="dropdown__sep"></div>
      <button class="dropdown__item" data-goto="administration">${icon("user-round")}Profile & account</button>
      <button class="dropdown__item" data-goto="settings">${icon("settings-2")}System settings</button>
      <button class="dropdown__item" data-goto="administration">${icon("shield-check")}Roles & access</button>
      <div class="dropdown__sep"></div>
      <button class="dropdown__item danger" data-signout>${icon("log-out")}Sign out</button>
    </div>`;

  const notificationsMenu = () => `<div class="dropdown notif">
      <div class="notif__head"><b>Notifications</b><span data-goto="dashboard">Mark all read</span></div>
      ${notifications()}
      <div class="dropdown__meta" style="text-align:center">You're all caught up · 4 total</div>
    </div>`;

  /* ---------- shell ---------- */
  function shell() {
    const org = CMMS.data.org;
    return `
    <aside class="sidebar" aria-label="Main navigation">
      <div class="sidebar__head">
        <div class="brand-mark">${icon("layers-3")}</div>
        <div class="brand-text">
          <b>Kossan CMMS</b>
          <span>Maintenance Ops</span>
        </div>
      </div>

      <button class="sidebar__plant" id="plant-switch" title="Switch plant">
        ${icon("factory", "ic--sm")}
        <span>${esc(org.plant)}</span>
        ${icon("chevrons-up-down", "ic--sm chev")}
      </button>

      <nav class="sidebar__scroll" id="nav-scroll">${navMarkup()}</nav>

      <div class="sidebar__foot">
        <div class="health-chip" role="status">
          <span class="dot dot--live"></span>
          <span><b>All systems normal</b> · v0.1</span>
          ${icon("activity", "ic--sm")}
        </div>
      </div>
    </aside>

    <div class="main">
      <header class="topbar">
        <button class="icon-btn menu-btn" id="nav-toggle" aria-label="Open navigation">${icon("menu")}</button>
        <button class="icon-btn collapse-btn" id="sidebar-toggle" aria-label="Collapse sidebar" title="Collapse sidebar">${icon("panel-left-close")}</button>

        <div class="crumbs">
          <span class="crumbs__group" data-crumb-group>Overview</span>
          <span class="crumbs__sep">/</span>
          <span class="crumbs__page" data-crumb-page>Dashboard</span>
        </div>

        <div class="topbar__spacer"></div>

        <button class="search-trigger" id="search-trigger" aria-label="Search (Ctrl K)">
          ${icon("search")}
          <span class="placeholder">Search assets, jobs…</span>
          <span class="kbd"><kbd>Ctrl</kbd><kbd>K</kbd></span>
        </button>

        <button class="icon-btn" id="theme-toggle" aria-label="Toggle theme" title="Toggle theme">${icon("moon")}</button>

        <div class="menu-wrap">
          <button class="icon-btn" id="notif-btn" aria-label="Notifications" title="Notifications">
            ${icon("bell")}<span class="icon-btn__dot"></span>
          </button>
        </div>

        <div class="menu-wrap">
          <button class="user-chip" id="user-btn" aria-label="Account menu">
            ${avatar(CMMS.data.user.avatar, CMMS.data.user.name)}
            <span class="user-chip__meta"><b>${esc(CMMS.data.user.name.split(" ").slice(0, 2).join(" "))}</b><span>${esc(CMMS.data.user.role)}</span></span>
            ${icon("chevron-down")}
          </button>
        </div>
      </header>

      <main class="page" id="page" tabindex="-1"></main>
    </div>`;
  }

  /* ---------- dropdowns ---------- */
  function closeDropdown() {
    if (openDropdown) {
      openDropdown.remove();
      openDropdown = null;
    }
  }

  function toggleDropdown(btn, markup) {
    const wrap = btn.closest(".menu-wrap");
    const existing = wrap.querySelector(".dropdown");
    if (existing) {
      existing.remove();
      openDropdown = null;
      return;
    }
    closeDropdown();
    const div = document.createElement("div");
    div.innerHTML = markup;
    const menu = div.firstElementChild;
    menu.classList.add("dropdown");
    wrap.appendChild(menu);
    openDropdown = menu;
    refresh();
    menu.querySelectorAll("[data-goto]").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        closeDropdown();
        CMMS.router.go(b.dataset.goto);
      });
    });
    const signout = menu.querySelector("[data-signout]");
    if (signout) {
      signout.addEventListener("click", () => {
        closeDropdown();
        CMMS.ui.toast({ title: "Sign out is disabled in the prototype", message: "Authentication will be wired up in Administration.", tone: "warning", icon: "lock" });
      });
    }
  }

  /* ---------- theme ---------- */
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("cmms-theme", theme);
    const btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.innerHTML = icon(theme === "dark" ? "sun" : "moon");
      refresh();
    }
  }

  /* ---------- sidebar ---------- */
  function setCollapsed(collapsed) {
    document.getElementById("app").classList.toggle("sidebar-collapsed", collapsed);
    localStorage.setItem("cmms-sidebar", collapsed ? "collapsed" : "expanded");
    const btn = document.getElementById("sidebar-toggle");
    if (btn) {
      btn.innerHTML = icon(collapsed ? "panel-left-open" : "panel-left-close");
      refresh();
    }
  }

  function openMobileNav(open) {
    const app = document.getElementById("app");
    app.classList.toggle("nav-open", open);
    if (open && !scrim) {
      scrim = document.createElement("div");
      scrim.className = "nav-scrim";
      scrim.addEventListener("click", () => openMobileNav(false));
      document.body.appendChild(scrim);
    }
    if (!open && scrim) {
      scrim.remove();
      scrim = null;
    }
  }

  /* ---------- command palette ---------- */
  function paletteItems() {
    const mods = CMMS.data.modules.map((m) => ({
      icon: m.icon,
      title: m.label,
      sub: m.group,
      id: m.id
    }));
    const actions = [
      { icon: "plus", title: "Create work order", sub: "Action", action: "wo" },
      { icon: "inbox", title: "Raise work request", sub: "Action", id: "work-request" },
      { icon: "gauge", title: "Log meter reading", sub: "Action", id: "meters" },
      { icon: "shield-check", title: "Request permit to work", sub: "Action", id: "ptw" }
    ];
    return { mods, actions };
  }

  function openPalette() {
    if (paletteEl) return;
    CMMS.ui.closeDrawer();
    const { mods, actions } = paletteItems();
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `<div class="palette" role="dialog" aria-modal="true" aria-label="Search">
      <div class="palette__input">
        ${icon("search")}
        <input id="palette-input" type="text" placeholder="Search modules, assets and actions…" autocomplete="off" spellcheck="false" />
        <span class="esc">ESC</span>
      </div>
      <div class="palette__body" id="palette-body"></div>
      <div class="palette__foot">
        <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
        <span><kbd>↵</kbd> open</span>
        <span style="margin-left:auto">Prototype search</span>
      </div>
    </div>`;

    document.getElementById("overlay-root").appendChild(overlay);
    paletteEl = { overlay, index: 0, results: [] };

    const input = overlay.querySelector("#palette-input");
    const body = overlay.querySelector("#palette-body");

    const paint = (q) => {
      q = (q || "").toLowerCase().trim();
      const match = (s) => !q || s.toLowerCase().includes(q);
      const m = mods.filter((x) => match(x.title) || match(x.sub));
      const a = actions.filter((x) => match(x.title));
      const results = [];
      let html = "";
      if (m.length) {
        html += `<div class="palette__label">Modules</div>`;
        m.forEach((x) => {
          const i = results.length;
          results.push(x);
          html += `<button class="palette__item" data-i="${i}">${icon(x.icon)}${esc(x.title)}<small>${esc(x.sub)}</small></button>`;
        });
      }
      if (a.length) {
        html += `<div class="palette__label">Quick actions</div>`;
        a.forEach((x) => {
          const i = results.length;
          results.push(x);
          html += `<button class="palette__item" data-i="${i}">${icon(x.icon)}${esc(x.title)}<small>${esc(x.sub)}</small></button>`;
        });
      }
      if (!results.length) html = `<div class="empty" style="padding:30px 16px">${icon("search-x", "ic--lg")}<b>No results</b><p>Try an asset tag, work order or module name.</p></div>`;
      body.innerHTML = html;
      paletteEl.results = results;
      paletteEl.index = 0;
      highlight();
      refresh();
    };

    const highlight = () => {
      body.querySelectorAll(".palette__item").forEach((el, i) => el.classList.toggle("is-sel", i === paletteEl.index));
    };

    const choose = (i) => {
      const item = paletteEl.results[i];
      if (!item) return;
      closePalette();
      if (item.action === "wo") {
        CMMS.ui.toast({ title: "Work order form is coming next", message: "The Work Order module is on the build queue.", tone: "brand", icon: "clipboard-list" });
      } else if (item.id) {
        CMMS.router.go(item.id);
      }
    };

    input.addEventListener("input", () => paint(input.value));
    body.addEventListener("click", (e) => {
      const btn = e.target.closest(".palette__item");
      if (btn) choose(Number(btn.dataset.i));
    });
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closePalette();
    });
    overlay.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        paletteEl.index = Math.min(paletteEl.index + 1, paletteEl.results.length - 1);
        highlight();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        paletteEl.index = Math.max(paletteEl.index - 1, 0);
        highlight();
      } else if (e.key === "Enter") {
        e.preventDefault();
        choose(paletteEl.index);
      } else if (e.key === "Escape") {
        closePalette();
      }
    });

    paint("");
    input.focus();
    refresh();
  }

  function closePalette() {
    if (!paletteEl) return;
    paletteEl.overlay.remove();
    paletteEl = null;
    document.removeEventListener("keydown", paletteKey);
  }

  function paletteKey(e) {
    if (e.key === "Escape") closePalette();
  }

  /* ---------- route sync ---------- */
  function syncRoute(route) {
    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.nav === route.id);
    });
    const groupEl = document.querySelector("[data-crumb-group]");
    const pageEl = document.querySelector("[data-crumb-page]");
    if (groupEl) groupEl.textContent = route.group || "";
    if (pageEl) pageEl.textContent = route.title || "";
    closeDropdown();
    closePalette();
    openMobileNav(false);
  }

  /* ---------- boot ---------- */
  function mount() {
    const app = document.getElementById("app");
    app.innerHTML = shell();

    // theme
    const stored = localStorage.getItem("cmms-theme");
    const prefers = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(stored || (prefers ? "dark" : "light"));

    // sidebar state (desktop only)
    if (localStorage.getItem("cmms-sidebar") === "collapsed" && window.innerWidth > 1024) {
      setCollapsed(true);
    }

    document.getElementById("sidebar-toggle").addEventListener("click", () => {
      setCollapsed(!app.classList.contains("sidebar-collapsed"));
    });
    document.getElementById("nav-toggle").addEventListener("click", () => openMobileNav(!app.classList.contains("nav-open")));
    document.getElementById("theme-toggle").addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
    });
    document.getElementById("notif-btn").addEventListener("click", (e) => toggleDropdown(e.currentTarget, notificationsMenu()));
    document.getElementById("user-btn").addEventListener("click", (e) => toggleDropdown(e.currentTarget, userMenu()));
    document.getElementById("search-trigger").addEventListener("click", openPalette);
    document.getElementById("plant-switch").addEventListener("click", () => {
      CMMS.ui.toast({ title: "Multi-plant switching", message: "Plant selector will be part of Settings & Admin Access.", tone: "info", icon: "factory" });
    });

    document.getElementById("nav-scroll").addEventListener("click", (e) => {
      const a = e.target.closest("[data-nav]");
      if (a) openMobileNav(false);
    });

    document.addEventListener("click", (e) => {
      if (openDropdown && !e.target.closest(".menu-wrap")) closeDropdown();
    });

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (paletteEl) closePalette();
        else openPalette();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 1024) openMobileNav(false);
    });

    window.addEventListener("cmms:route", (e) => syncRoute(e.detail));
  }

  CMMS.layout = { mount, openPalette, syncRoute };
})();
