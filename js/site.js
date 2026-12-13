/*! 데일리툴킷 — 공통 UI (메뉴·검색·복사·포맷) */
(function () {
  "use strict";

  var DUK = (window.DUK = window.DUK || {});

  function byId(id) { return document.getElementById(id); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function fmt(value, digits) {
    var n = Number(value);
    if (!isFinite(n)) return "-";
    var d = digits == null ? 0 : digits;
    return n.toLocaleString("ko-KR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: d
    });
  }

  function comma(value) {
    var n = Number(value);
    if (!isFinite(n)) return "-";
    return n.toLocaleString("ko-KR", { maximumFractionDigits: 2 });
  }

  function won(value) {
    var n = Number(value);
    if (!isFinite(n)) return "-";
    return Math.round(n).toLocaleString("ko-KR") + "원";
  }

  var toastTimer = null;
  function toast(message) {
    var el = byId("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 1900);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () {
        return legacyCopy(text);
      });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "readonly");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      return true;
    } catch (e) {
      return false;
    }
  }

  function todayIso() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  /** 폼의 input·change 이벤트에 렌더 함수를 연결하고 즉시 한 번 실행 */
  function live(form, render) {
    if (!form) return;
    form.addEventListener("input", render);
    form.addEventListener("change", render);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      render();
    });
    render();
  }

  function initNav() {
    var btn = $("[data-nav-toggle]");
    var nav = byId("site-nav");
    if (!btn || !nav) return;
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$("a", nav).forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
      });
    });
  }

  function initYear() {
    $$("[data-year]").forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  function initCopy() {
    $$("[data-copy-target]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = byId(String(btn.getAttribute("data-copy-target")).replace(/^#/, ""));
        if (!target) return;
        copyText(target.textContent.trim()).then(function (ok) {
          toast(ok ? "복사했습니다." : "복사에 실패했습니다.");
        });
      });
    });
  }

  function initFilter() {
    var cards = $$("[data-tool-item]");
    if (!cards.length) return;

    var input = byId("quickFind");
    var chips = $$("[data-filter]");
    var empty = byId("toolEmpty");
    var activeCat = "all";

    function matches(card, q) {
      if (activeCat !== "all" && card.getAttribute("data-cat") !== activeCat) return false;
      if (!q) return true;
      var hay = (card.getAttribute("data-keywords") || "") + " " + card.textContent;
      return hay.toLowerCase().indexOf(q) >= 0;
    }

    function apply() {
      var q = input ? input.value.trim().toLowerCase() : "";
      var shown = 0;
      cards.forEach(function (card) {
        var ok = matches(card, q);
        card.hidden = !ok;
        if (ok) shown++;
      });
      if (empty) empty.hidden = shown !== 0;

      $$("[data-quick]").forEach(function (link) {
        var card = byId(link.getAttribute("data-quick"));
        var ok = card ? !card.hidden : true;
        link.hidden = !ok;
      });
    }

    if (input) {
      input.addEventListener("input", apply);
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          var first = $$("[data-quick]").filter(function (a) { return !a.hidden; })[0];
          if (first) window.location.href = first.getAttribute("href");
        }
        if (e.key === "Escape") {
          input.value = "";
          apply();
          input.blur();
        }
      });
    }

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        activeCat = chip.getAttribute("data-filter");
        chips.forEach(function (c) {
          c.setAttribute("aria-pressed", c === chip ? "true" : "false");
        });
        apply();
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      var t = document.activeElement;
      var tag = t && t.tagName ? t.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (!input) return;
      e.preventDefault();
      input.focus();
      input.select();
    });

    apply();
  }

  function init() {
    initNav();
    initYear();
    initCopy();
    initFilter();
  }

  DUK.ui = {
    byId: byId,
    $: $,
    $$: $$,
    fmt: fmt,
    comma: comma,
    won: won,
    toast: toast,
    copyText: copyText,
    todayIso: todayIso,
    live: live
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
