/* =========================================================
   CMMS — hash router
   ========================================================= */
(function () {
  "use strict";
  const CMMS = (window.CMMS = window.CMMS || {});
  const routes = new Map();
  let current = null;
  let mounted = null;

  function register(id, route) {
    routes.set(id, Object.assign({ id, title: id }, route));
  }

  function resolve(id) {
    return routes.get(id) || routes.get("dashboard");
  }

  function render(id, opts) {
    const route = resolve(id);
    const page = document.getElementById("page");
    if (!page || !route) return;

    if (mounted && typeof mounted.unmount === "function") {
      try {
        mounted.unmount();
      } catch (err) {
        console.warn("unmount failed", err);
      }
    }

    current = route;
    document.title = `${route.title} · Kossan CMMS`;

    page.innerHTML =
      typeof route.render === "function" ? route.render() : route.render || "";

    // reset scroll, re-run icon pass, then let the module attach listeners
    window.scrollTo({ top: 0, behavior: opts && opts.instant ? "auto" : "smooth" });
    CMMS.ui.refresh();

    if (typeof route.mount === "function") {
      mounted = route.mount(page) || null;
    } else {
      mounted = null;
    }

    window.dispatchEvent(new CustomEvent("cmms:route", { detail: route }));
  }

  function go(id, opts) {
    const route = resolve(id);
    const target = "#/" + route.id;
    if (location.hash === target) {
      render(route.id, opts);
    } else {
      location.hash = target;
    }
  }

  function onHashChange() {
    const id = (location.hash || "").replace(/^#\/?/, "").split("?")[0] || "dashboard";
    render(id);
  }

  function start() {
    window.addEventListener("hashchange", onHashChange);
    onHashChange();
  }

  CMMS.router = {
    register,
    go,
    start,
    render,
    get current() {
      return current;
    },
    routes
  };
})();
