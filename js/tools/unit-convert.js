/*! 데일리툴킷 — 단위 변환기 페이지 로직 */
(function () {
  "use strict";
  var DUK = window.DUK;
  var U = DUK.ui;
  var UN = DUK.units;

  var CATS = [
    { id: "length", label: "길이", from: "cm", to: "m" },
    { id: "weight", label: "무게", from: "g", to: "kg" },
    { id: "volume", label: "부피", from: "ml", to: "l" },
    { id: "area", label: "넓이·평수", from: "sqm", to: "pyeong" },
    { id: "temp", label: "온도", from: "c", to: "f" }
  ];

  function fmtSmart(n) {
    if (!isFinite(n)) return "-";
    var abs = Math.abs(n);
    var digits = abs >= 1000 ? 2 : (abs >= 1 ? 4 : 8);
    return n.toLocaleString("ko-KR", { maximumFractionDigits: digits });
  }

  function init() {
    var chips = U.byId("catChips");
    if (!chips) return;

    var fromSel = U.byId("fromUnit");
    var toSel = U.byId("toUnit");
    var valueInput = U.byId("unitValue");
    var current = "length";

    chips.innerHTML = CATS.map(function (c) {
      return "<button type=\"button\" class=\"chip\" data-cat=\"" + c.id + "\" aria-pressed=\"" +
        (c.id === current ? "true" : "false") + "\">" + c.label + "</button>";
    }).join("");

    function fillUnits(cat) {
      var list = cat === "temp"
        ? [{ id: "c", label: "섭씨", symbol: "℃" }, { id: "f", label: "화씨", symbol: "℉" }, { id: "k", label: "켈빈", symbol: "K" }]
        : UN.unitsOf(cat);
      fromSel.innerHTML = list.map(function (u) {
        return "<option value=\"" + u.id + "\">" + u.label + " (" + u.symbol + ")</option>";
      }).join("");
      toSel.innerHTML = fromSel.innerHTML;
      var preset = CATS.filter(function (c) { return c.id === cat; })[0];
      fromSel.value = preset.from;
      toSel.value = preset.to;
    }

    function setCat(cat) {
      current = cat;
      U.$$("[data-cat]", chips).forEach(function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-cat") === cat ? "true" : "false");
      });
      fillUnits(cat);
      render();
    }

    function render() {
      var v = Number(valueInput.value);
      var from = fromSel.value, to = toSel.value;
      var out = UN.convert(v, from, to);
      var fm = UN.meta(from), tm = UN.meta(to);
      var fromSym = from === "c" ? "℃" : (from === "f" ? "℉" : (from === "k" ? "K" : fm.symbol));
      var toSym = to === "c" ? "℃" : (to === "f" ? "℉" : (to === "k" ? "K" : tm.symbol));

      U.byId("unitResult").textContent = out == null ? "-" : fmtSmart(out);
      U.byId("unitResultUnit").textContent = toSym;
      U.byId("unitEquation").textContent = out == null
        ? "값을 입력하세요."
        : fmtSmart(v) + " " + fromSym + " = " + fmtSmart(out) + " " + toSym;

      var body = U.byId("allUnitsBody");
      var rows = UN.convertAll(v, from);
      body.innerHTML = rows.map(function (r) {
        var sym = r.id === "c" ? "℃" : (r.id === "f" ? "℉" : (r.id === "k" ? "K" : r.symbol));
        var strong = r.id === to ? " style=\"color:#4338ca;font-weight:700\"" : "";
        return "<tr><td>" + r.label + "</td><td>" + sym + "</td><td class=\"num\"" + strong + ">" +
          (r.value == null ? "-" : fmtSmart(r.value)) + "</td></tr>";
      }).join("");
    }

    chips.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-cat]");
      if (btn) setCat(btn.getAttribute("data-cat"));
    });

    [fromSel, toSel, valueInput].forEach(function (el) {
      el.addEventListener("input", render);
      el.addEventListener("change", render);
    });

    var swap = U.byId("swapBtn");
    if (swap) {
      swap.addEventListener("click", function () {
        var f = fromSel.value;
        fromSel.value = toSel.value;
        toSel.value = f;
        render();
      });
    }

    // 평 ↔ ㎡ 양방향
    var sqmInput = U.byId("sqmInput");
    var pyeongInput = U.byId("pyeongInput");
    var areaBig = U.byId("areaBig");
    var areaCap = U.byId("areaCap");

    function syncFromSqm() {
      var v = Number(sqmInput.value);
      if (!isFinite(v) || v < 0) {
        areaBig.textContent = "-";
        areaCap.textContent = "면적을 입력하세요.";
        return;
      }
      var p = UN.sqmToPyeong(v);
      pyeongInput.value = Math.round(p * 100) / 100;
      areaBig.textContent = (Math.round(p * 10) / 10).toLocaleString("ko-KR") + "평";
      areaCap.textContent = fmtSmart(v) + "㎡ ÷ 3.3058 = " + (Math.round(p * 100) / 100) + "평 (1평 = 3.305785㎡)";
    }

    function syncFromPyeong() {
      var v = Number(pyeongInput.value);
      if (!isFinite(v) || v < 0) return;
      var m = UN.pyeongToSqm(v);
      sqmInput.value = Math.round(m * 100) / 100;
      areaBig.textContent = (Math.round((v) * 10) / 10).toLocaleString("ko-KR") + "평";
      areaCap.textContent = fmtSmart(v) + "평 × 3.3058 = " + (Math.round(m * 100) / 100) + "㎡ (1평 = 3.305785㎡)";
    }

    if (sqmInput && pyeongInput) {
      sqmInput.addEventListener("input", syncFromSqm);
      pyeongInput.addEventListener("input", syncFromPyeong);
      sqmInput.value = "84";
      syncFromSqm();
    }

    setCat("length");
    valueInput.value = "100";
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
