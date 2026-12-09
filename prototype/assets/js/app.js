/* =========================================================
   CMMS — boot + global delegated actions
   ========================================================= */
(function () {
  "use strict";
  const CMMS = window.CMMS;

  /* Global navigation + prototype action handlers.
     Modules can use data-goto="module-id" or data-demo="message". */
  document.addEventListener("click", (e) => {
    const go = e.target.closest("[data-goto]");
    if (go) {
      CMMS.router.go(go.dataset.goto);
      return;
    }
    const demo = e.target.closest("[data-demo]");
    if (demo) {
      CMMS.ui.toast({
        title: "Prototype action",
        message: demo.dataset.demo || "This action will be wired up in a later module.",
        tone: "info",
        icon: "mouse-pointer-click"
      });
    }
  });

  CMMS.layout.mount();
  CMMS.ui.refresh();
  CMMS.router.start();
})();
