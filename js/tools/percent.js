/*! 데일리툴킷 — 퍼센트·할인·단가 비교 계산기 페이지 로직 */
(function () {
  "use strict";
  var DUK = window.DUK;
  var U = DUK.ui;
  var P = DUK.percent;

  var UNIT_LABEL = { g: "100g", ml: "100mL", ea: "1개", sheet: "1매", m: "1m", piece: "1조각" };

  function init() {
    var form = U.byId("percentForm");
    if (!form) return;

    function baseOf(unit) {
      return unit === "g" || unit === "ml" ? 100 : 1;
    }

    function perLabel(unit) {
      return UNIT_LABEL[unit] || "100g";
    }

    function val(id) {
      var el = U.byId(id);
      if (!el) return NaN;
      var v = Number(String(el.value).replace(/,/g, ""));
      return isFinite(v) ? v : NaN;
    }

    function set(id, text) {
      var el = U.byId(id);
      if (el) el.textContent = text;
    }

    function render() {
      // 1) 값의 몇 %
      var pv = val("pValue"), pr = val("pRate");
      if (isFinite(pv) && isFinite(pr)) {
        set("pResult", U.fmt(P.percentOf(pv, pr), 2));
        set("pCap", U.fmt(pv) + "의 " + U.fmt(pr, 2) + "% = " + U.fmt(P.percentOf(pv, pr), 2));
      } else {
        set("pResult", "-");
        set("pCap", "값과 퍼센트를 입력하세요.");
      }

      // 2) 비율
      var rp = val("rPart"), rw = val("rWhole");
      if (isFinite(rp) && isFinite(rw) && rw !== 0) {
        var ratio = P.ratioPercent(rp, rw);
        set("rResult", (Math.round(ratio * 100) / 100) + " %");
        set("rCap", U.fmt(rp) + " ÷ " + U.fmt(rw) + " × 100");
      } else {
        set("rResult", "-");
        set("rCap", "전체 값은 0이 될 수 없습니다.");
      }

      // 3) 증감률
      var cb = val("cBefore"), ca = val("cAfter");
      if (isFinite(cb) && isFinite(ca) && cb !== 0) {
        var rate = P.changeRate(cb, ca);
        set("cResult", (rate > 0 ? "+" : "") + (Math.round(rate * 100) / 100) + " %");
        set("cCap", rate > 0
          ? "이전보다 " + U.fmt(Math.abs(rate), 2) + "% 증가했습니다."
          : (rate < 0 ? "이전보다 " + U.fmt(Math.abs(rate), 2) + "% 감소했습니다." : "변화가 없습니다."));
      } else {
        set("cResult", "-");
        set("cCap", "이전 값은 0이 될 수 없습니다.");
      }

      // 4) 할인가
      var dp = val("dPrice"), dr = val("dRate");
      if (isFinite(dp) && isFinite(dr)) {
        var sale = P.discountPrice(dp, dr);
        set("dSale", U.won(sale));
        set("dSave", U.won(dp - sale));
      } else {
        set("dSale", "-");
        set("dSave", "-");
      }

      // 5) 할인율 역산
      var oo = val("oOriginal"), os = val("oSale");
      if (isFinite(oo) && isFinite(os) && oo !== 0) {
        var orate = P.discountRate(oo, os);
        set("oRate", (Math.round(orate * 100) / 100) + " %");
        set("oSave", U.won(oo - os));
        set("oCap", U.won(oo) + " → " + U.won(os));
      } else {
        set("oRate", "-");
        set("oSave", "-");
        set("oCap", "");
      }

      // 6) 부가세
      var va = val("vAmount");
      var vmode = U.byId("vMode") ? U.byId("vMode").value : "excluded";
      if (isFinite(va)) {
        if (vmode === "included") {
          var split = P.splitVat(va, 10);
          set("vNet", U.won(split.net));
          set("vVat", U.won(split.vat));
          set("vGross", U.won(va));
          set("vCap", "부가세 포함 금액에서 공급가와 세액을 나눈 결과입니다.");
        } else {
          set("vNet", U.won(va));
          set("vVat", U.won(P.withVat(va, 10) - va));
          set("vGross", U.won(P.withVat(va, 10)));
          set("vCap", "공급가에 부가세 10%를 더한 금액입니다.");
        }
      } else {
        set("vNet", "-");
        set("vVat", "-");
        set("vGross", "-");
        set("vCap", "");
      }

      renderCompare();
    }

    function renderCompare() {
      var a = { price: val("aPrice"), amount: val("aAmount"), unit: U.byId("aUnit").value };
      var b = { price: val("bPrice"), amount: val("bAmount"), unit: U.byId("bUnit").value };

      if (!isFinite(a.price) || !isFinite(a.amount) || !isFinite(b.price) || !isFinite(b.amount) ||
        a.amount <= 0 || b.amount <= 0) {
        set("cmpWinner", "-");
        set("cmpCap", "두 상품의 가격과 용량을 입력하세요.");
        set("cmpA", "-");
        set("cmpB", "-");
        set("cmpDiff", "-");
        return;
      }

      var base = baseOf(a.unit);
      var result = P.compareUnits(a, b, base);
      var label = perLabel(a.unit);

      if (a.unit !== b.unit) {
        set("cmpWinner", "단위 확인");
        set("cmpCap", "서로 다른 단위(" + label + " vs " + perLabel(b.unit) + ")는 같은 기준으로 비교할 수 없습니다. 단위를 맞춰 주세요.");
        set("cmpA", isFinite(result.a.per) ? U.fmt(result.a.per, 1) + "원" : "-");
        set("cmpB", isFinite(result.b.per) ? U.fmt(result.b.per, 1) + "원" : "-");
        set("cmpDiff", "-");
        return;
      }

      set("cmpA", U.fmt(result.a.per, 1) + "원 / " + label);
      set("cmpB", U.fmt(result.b.per, 1) + "원 / " + label);

      if (result.cheaper === "tie") {
        set("cmpWinner", "동일");
        set("cmpCap", "두 상품의 " + label + "당 가격이 같습니다.");
        set("cmpDiff", "0원");
      } else {
        var win = result.cheaper === "a" ? "A 상품" : "B 상품";
        var cheapPer = result.cheaper === "a" ? result.a.per : result.b.per;
        var expensivePer = result.cheaper === "a" ? result.b.per : result.a.per;
        set("cmpWinner", win);
        set("cmpCap", label + "당 " + U.fmt(cheapPer, 1) + "원으로, 비싼 쪽보다 " +
          (Math.round(result.diffPercent * 10) / 10) + "% 저렴합니다.");
        set("cmpDiff", U.fmt(expensivePer - cheapPer, 1) + "원 차이");
      }
    }

    U.live(form, render);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
