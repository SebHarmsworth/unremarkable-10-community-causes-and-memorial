/* Unremarkable framework: behaviour for Bulma's interactive parts. No dependencies.
   Include once: a deferred script tag pointing at dist/unremarkable.js.
   Navbar burger:  .navbar-burger[data-target="menu-id"]
   Dropdown:       .dropdown > .dropdown-trigger > button  +  .dropdown-menu > .dropdown-content > .dropdown-item
   Modal:          any [data-open-modal="modal-id"] opens .modal#modal-id; .modal-background, .modal-close,
                   .delete in the card head and [data-close-modal] close it; so does Escape.
   Tabs:           .tabs[data-tabs] > ul > li > a[href="#panel-id"]; panels are shown and hidden.
   Notifications:  .notification > .delete dismisses the notification.
   Toast:          Unremarkable.toast("Saved"), or a [data-toast="Saved"] button. */
(function () {
  "use strict";
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function initBurger(burger) {
    var menu = document.getElementById(burger.getAttribute("data-target"));
    if (!menu) return;
    if (burger.tagName !== "BUTTON") { burger.setAttribute("role", "button"); burger.tabIndex = 0; }
    burger.setAttribute("aria-controls", menu.id);
    burger.setAttribute("aria-expanded", "false");
    if (!burger.getAttribute("aria-label")) burger.setAttribute("aria-label", "Menu");
    function toggle() {
      var open = !burger.classList.contains("is-active");
      burger.classList.toggle("is-active", open);
      menu.classList.toggle("is-active", open);
      burger.setAttribute("aria-expanded", String(open));
    }
    burger.addEventListener("click", toggle);
    burger.addEventListener("keydown", function (e) { if (burger.tagName !== "BUTTON" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toggle(); } });
  }

  function initDropdown(root) {
    if (root.classList.contains("is-hoverable")) return;
    var btn = root.querySelector(".dropdown-trigger button, .dropdown-trigger .button");
    var menu = root.querySelector(".dropdown-menu");
    if (!btn || !menu) return;
    if (!menu.id) menu.id = "dropdown-" + Math.random().toString(36).slice(2, 8);
    btn.setAttribute("aria-haspopup", "menu");
    btn.setAttribute("aria-controls", menu.id);
    btn.setAttribute("aria-expanded", String(root.classList.contains("is-active")));
    menu.setAttribute("role", "menu");
    var items = function () { return $$(".dropdown-item", menu).filter(function (i) { return (i.tagName === "A" || i.tagName === "BUTTON") && !i.classList.contains("is-disabled"); }); };
    items().forEach(function (i) { i.setAttribute("role", "menuitem"); });
    function set(open, focus) {
      root.classList.toggle("is-active", open);
      btn.setAttribute("aria-expanded", String(open));
      if (open && focus && items()[0]) items()[0].focus();
      if (!open && focus) btn.focus();
    }
    btn.addEventListener("click", function () { set(!root.classList.contains("is-active"), false); });
    btn.addEventListener("keydown", function (e) { if (e.key === "ArrowDown") { e.preventDefault(); set(true, true); } });
    menu.addEventListener("keydown", function (e) {
      var list = items(), i = list.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); list[(i + 1) % list.length].focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
      if (e.key === "Escape") { e.preventDefault(); set(false, true); }
      if (e.key === "Tab") set(false, false);
    });
    menu.addEventListener("click", function (e) { if (e.target.closest(".dropdown-item")) set(false, true); });
    document.addEventListener("click", function (e) { if (!root.contains(e.target)) set(false, false); });
  }

  var lastOpener = null;
  function openModal(modal, opener) {
    lastOpener = opener || document.activeElement;
    modal.classList.add("is-active");
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    document.documentElement.classList.add("is-clipped");
    var all = $$(FOCUSABLE, modal);
    var first = all.filter(function (el) { return !el.classList.contains("delete") && !el.classList.contains("modal-close"); })[0] || all[0];
    if (first) first.focus();
  }
  function closeModal(modal) {
    modal.classList.toggle("is-active", false);
    if (!$$(".modal.is-active").length) document.documentElement.classList.toggle("is-clipped", false);
    if (lastOpener && lastOpener.focus) lastOpener.focus();
  }
  function initModals() {
    document.addEventListener("click", function (e) {
      var opener = e.target.closest("[data-open-modal]");
      if (opener) {
        var m = document.getElementById(opener.getAttribute("data-open-modal"));
        if (m) { e.preventDefault(); openModal(m, opener); }
        return;
      }
      var closer = e.target.closest(".modal-background, .modal-close, .modal-card-head .delete, [data-close-modal]");
      if (closer) { var modal = closer.closest(".modal"); if (modal) closeModal(modal); }
    });
    document.addEventListener("keydown", function (e) {
      var open = $$(".modal.is-active");
      if (!open.length) return;
      var top = open[open.length - 1];
      if (e.key === "Escape") { closeModal(top); return; }
      if (e.key !== "Tab") return;
      var f = $$(FOCUSABLE, top);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
  }

  function initTabs(tabs) {
    var links = $$("li > a[href^='#']", tabs);
    var ul = tabs.querySelector("ul");
    if (ul) ul.setAttribute("role", "tablist");
    function select(a, focus) {
      links.forEach(function (l) {
        var on = l === a, panel = document.querySelector(l.getAttribute("href"));
        l.parentElement.classList.toggle("is-active", on);
        l.setAttribute("aria-selected", String(on));
        l.tabIndex = on ? 0 : -1;
        if (panel) { panel.hidden = !on; panel.setAttribute("role", "tabpanel"); }
      });
      if (focus) a.focus();
    }
    links.forEach(function (l, i) {
      l.setAttribute("role", "tab");
      var panel = document.querySelector(l.getAttribute("href"));
      if (panel) { l.setAttribute("aria-controls", panel.id); if (!l.id) l.id = "tab-" + panel.id; panel.setAttribute("aria-labelledby", l.id); }
      l.addEventListener("click", function (e) { e.preventDefault(); select(l, false); });
      l.addEventListener("keydown", function (e) {
        var n = null;
        if (e.key === "ArrowRight") n = links[(i + 1) % links.length];
        if (e.key === "ArrowLeft") n = links[(i - 1 + links.length) % links.length];
        if (e.key === "Home") n = links[0];
        if (e.key === "End") n = links[links.length - 1];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
    var active = links.filter(function (l) { return l.parentElement.classList.contains("is-active"); })[0] || links[0];
    if (active) select(active, false);
  }

  var toastTimer;
  function toast(message) {
    var el = document.querySelector(".toast");
    if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.toggle("show", false); }, 1400);
  }

  function init() {
    $$(".navbar-burger[data-target]").forEach(initBurger);
    $$(".dropdown").forEach(initDropdown);
    $$(".tabs[data-tabs]").forEach(initTabs);
    initModals();
    $$(".notification > .delete").forEach(function (d) {
      if (!d.getAttribute("aria-label")) d.setAttribute("aria-label", "Dismiss");
      d.addEventListener("click", function () { d.parentElement.hidden = true; });
    });
    $$("[data-toast]").forEach(function (b) { b.addEventListener("click", function () { toast(b.getAttribute("data-toast")); }); });
  }

  window.Unremarkable = { toast: toast, openModal: openModal, closeModal: closeModal, init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
