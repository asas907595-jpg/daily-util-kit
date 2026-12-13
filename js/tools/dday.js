/*! 데일리툴킷 — 날짜·D-day·음력·기념일 계산기 페이지 로직 */
(function () {
  "use strict";
  var DUK = window.DUK;
  var U = DUK.ui;
  var D = DUK.dates;
  var L = DUK.lunar;

  function init() {
    var base = U.byId("baseDate");
    if (!base) return;

    var today = U.todayIso();
    base.value = today;
    setValue("todayDate", today);
    setValue("rangeStart", today);
    setValue("rangeEnd", D.iso(D.addDays(today, 30)));
    setValue("nthBase", today);

    var inclusiveBox = U.byId("inclusiveBox");
    var todayDate = U.byId("todayDate");

    function inclusive() {
      return !inclusiveBox || inclusiveBox.checked;
    }

    function renderDday() {
      var target = base.value;
      var ref = (todayDate && todayDate.value) || U.todayIso();
      if (!target) return;
      var info = D.ddayInfo(target, ref);
      if (!info) return;

      set("ddayBig", info.label);
      set("ddayCap", info.isToday
        ? "오늘이 바로 그 날입니다."
        : (info.passed ? "기준일로부터 " + U.fmt(info.abs) + "일 지났습니다." : U.fmt(info.abs) + "일 남았습니다."));
      set("ddayTarget", D.formatKo(target));
      set("ddayRef", D.formatKo(ref));
      set("ddayWeekday", info.weekday + "요일");
      set("ddayDiff", (info.diff > 0 ? "+" : "") + U.fmt(info.diff) + "일");
      set("ddayWeeks", U.fmt(Math.floor(info.abs / 7)) + "주 " + U.fmt(info.abs % 7) + "일");

      renderAnniversaries(target, ref);
    }

    function renderAnniversaries(target, ref) {
      var body = U.byId("annivBody");
      if (!body) return;
      var rows = D.anniversaryList(target, ref, inclusive());
      body.innerHTML = rows.map(function (a) {
        var state = a.diff === 0 ? "오늘" : (a.diff > 0 ? "D-" + a.diff : "D+" + Math.abs(a.diff));
        return "<tr><td>" + a.label + "</td><td>" + D.formatKo(a.iso) + "</td><td class=\"num\">" + state + "</td></tr>";
      }).join("");
    }

    function renderRange() {
      var start = U.byId("rangeStart");
      var end = U.byId("rangeEnd");
      if (!start || !end || !start.value || !end.value) return;
      var diff = D.daysBetween(start.value, end.value);
      if (diff == null) return;
      var abs = Math.abs(diff);
      set("rangeDays", U.fmt(abs) + "일");
      set("rangeWeeks", U.fmt(Math.floor(abs / 7)) + "주 " + U.fmt(abs % 7) + "일");
      set("rangeMonths", (Math.round((abs / 30.436875) * 10) / 10) + "개월");

      var a = D.dayNumber(start.value), b = D.dayNumber(end.value);
      var lo = Math.min(a, b), hi = Math.max(a, b);
      var work = 0;
      for (var n = lo; n <= hi; n++) {
        var wd = (n + 4) % 7; // 1970-01-01은 목요일
        if (wd >= 1 && wd <= 5) work++;
      }
      set("rangeWorkdays", U.fmt(work) + "일");
      set("rangeNote", diff >= 0
        ? "시작일과 종료일을 모두 포함해 세었습니다. 공휴일은 빼지 않았습니다."
        : "종료일이 시작일보다 빠르므로 두 날짜를 바꾸어 계산했습니다.");
    }

    function renderNth() {
      var nthBase = U.byId("nthBase");
      var nthN = U.byId("nthN");
      if (!nthBase || !nthN || !nthBase.value) return;
      var n = Number(nthN.value);
      if (!isFinite(n) || n <= 0) {
        set("nthDate", "-");
        set("nthWeekday", "");
        return;
      }
      var date = D.dayNth(nthBase.value, n, inclusive());
      set("nthDate", D.formatKo(date));
      set("nthWeekday", D.ddayLabel(date, U.todayIso()) + " · " + D.weekdayName(date) + "요일");
    }

    function renderLunar() {
      var lm = U.byId("lunarMonth");
      var ld = U.byId("lunarDay");
      var body = U.byId("lunarBody");
      if (!lm || !ld || !body) return;
      var month = Number(lm.value), day = Number(ld.value);
      if (!month || !day) return;
      var leap = U.byId("lunarLeap") && U.byId("lunarLeap").checked;
      var rows = L.upcomingLunarBirthdays(month, day, U.todayIso(), leap);
      if (!rows.length) {
        body.innerHTML = "<tr><td colspan=\"3\">변환 범위(1900~2050년)를 벗어났거나 없는 날짜입니다.</td></tr>";
        set("lunarCaption", "");
        return;
      }
      body.innerHTML = rows.map(function (r) {
        var diff = D.daysBetween(U.todayIso(), r.iso);
        var state = diff === 0 ? "오늘" : (diff > 0 ? "D-" + diff : "지남");
        return "<tr><td>음력 " + (leap ? "윤" : "") + month + "월 " + day + "일 (" + r.lunarYear + "년)</td>" +
          "<td>" + D.formatKo(r.iso) + "</td><td class=\"num\">" + state + "</td></tr>";
      }).join("");
      set("lunarCaption", "음력 " + (leap ? "윤" : "") + month + "월 " + day + "일을 양력으로 바꾼 결과입니다.");
    }

    function set(id, text) {
      var el = U.byId(id);
      if (el) el.textContent = text;
    }

    function setValue(id, value) {
      var el = U.byId(id);
      if (el && !el.value) el.value = value;
    }

    [base, todayDate, inclusiveBox, U.byId("rangeStart"), U.byId("rangeEnd"),
      U.byId("nthBase"), U.byId("nthN"), U.byId("lunarMonth"), U.byId("lunarDay"),
      U.byId("lunarLeap")].forEach(function (el) {
      if (!el) return;
      el.addEventListener("input", renderAll);
      el.addEventListener("change", renderAll);
    });

    var btnToday = U.byId("btnToday");
    if (btnToday) {
      btnToday.addEventListener("click", function () {
        base.value = U.todayIso();
        if (todayDate) todayDate.value = U.todayIso();
        renderAll();
      });
    }

    function renderAll() {
      renderDday();
      renderRange();
      renderNth();
      renderLunar();
    }

    renderAll();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
