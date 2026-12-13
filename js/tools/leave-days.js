/*! 데일리툴킷 — 연차 발생일수 계산기 페이지 로직 */
(function () {
  "use strict";
  var DUK = window.DUK;
  var U = DUK.ui;
  var LV = DUK.leave;

  function init() {
    var hire = U.byId("hireDate");
    if (!hire) return;

    var ref = U.byId("refDate");
    var used = U.byId("usedDays");
    var wage = U.byId("hourlyWage");

    if (ref && !ref.value) ref.value = U.todayIso();
    if (hire && !hire.value) hire.value = "2023-03-02";

    function set(id, text) {
      var el = U.byId(id);
      if (el) el.textContent = text;
    }

    function render() {
      var r = LV.calculate(hire.value, ref.value || U.todayIso());
      if (!r.valid) {
        set("resTotal", "-");
        set("resService", "입사일이 기준일보다 늦습니다. 날짜를 확인하세요.");
        set("resFirst", "-");
        set("resCurrent", "-");
        set("resAccrued", "-");
        set("resRemain", "-");
        set("resAllowance", "-");
        set("resNext", "-");
        set("resNextDays", "-");
        return;
      }

      set("resTotal", U.fmt(r.currentYearDays) + "일");
      set("resService", r.serviceText + " (총 " + U.fmt(r.totalDays) + "일 재직)");
      set("resFirst", r.years === 0 ? U.fmt(r.firstYearDays) + "일" : "11일 (1년 미만 기간 발생분)");
      set("resCurrent", U.fmt(r.currentYearDays) + "일");
      set("resAccrued", U.fmt(r.accruedDays) + "일");
      set("resNext", r.nextDate ? r.nextDateLabel : "-");
      set("resNextDays", r.nextDays ? U.fmt(r.nextDays) + "일" : "-");
      set("resNote", r.note);

      var usedN = Number(used.value);
      var remain = LV.remaining(r.accruedDays, isFinite(usedN) ? usedN : 0);
      set("resRemain", U.fmt(remain) + "일");

      var w = Number(wage.value);
      if (isFinite(w) && w > 0) {
        set("resAllowance", U.won(LV.allowance(remain, w, 8)));
      } else {
        set("resAllowance", "시급을 입력하면 계산됩니다");
      }

      var over = U.byId("remainWarn");
      if (over) over.hidden = !(remain < 0);
    }

    U.live(U.byId("leaveForm") || hire, render);
    [hire, ref, used, wage].forEach(function (el) {
      if (el) el.addEventListener("change", render);
    });

    var btnToday = U.byId("btnToday");
    if (btnToday) {
      btnToday.addEventListener("click", function () {
        if (ref) ref.value = U.todayIso();
        render();
      });
    }

    var body = U.byId("leaveTableBody");
    if (body) {
      var rows = "";
      for (var y = 1; y <= 21; y++) {
        var days = LV.baseLeave(y);
        var range = y === 21 ? "21년 이상" : y + "년차";
        rows += "<tr><td>" + range + "</td><td class=\"num\">" + days + "일</td><td>" +
          (y >= 1 && y <= 2 ? "기본 15일" : (y === 21 ? "최대 25일" : "2년마다 1일 추가")) + "</td></tr>";
      }
      body.innerHTML = rows;
    }

    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
