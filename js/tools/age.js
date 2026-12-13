/*! 데일리툴킷 — 만 나이·띠·별자리 계산기 페이지 로직 */
(function () {
  "use strict";
  var DUK = window.DUK;
  var U = DUK.ui;
  var D = DUK.dates;
  var L = DUK.lunar;

  function init() {
    var birth = U.byId("birthDate");
    if (!birth) return;

    var ref = U.byId("refDate");
    var isLunar = U.byId("isLunar");
    var lunarLeap = U.byId("lunarLeap");

    if (!birth.value) birth.value = "1990-05-15";
    if (ref && !ref.value) ref.value = U.todayIso();

    function set(id, text) {
      var el = U.byId(id);
      if (el) el.textContent = text;
    }

    function render() {
      var refIso = (ref.value || U.todayIso());
      var bp = D.parts(birth.value);
      if (!bp) {
        set("resMan", "-");
        return;
      }

      var solarIso = birth.value;
      var note = "양력 생일 기준으로 계산했습니다.";
      var zodiacYear = bp.y;
      var nextText = "", daysText = "";

      if (isLunar && isLunar.checked) {
        var conv = L.lunarToSolar(bp.y, bp.m, bp.d, !!(lunarLeap && lunarLeap.checked));
        if (!conv) {
          set("resMan", "-");
          set("ageNote", "음력 날짜를 양력으로 바꿀 수 없습니다. 날짜와 윤달 여부를 확인하세요.");
          return;
        }
        solarIso = conv.iso;
        zodiacYear = bp.y;
        note = "음력 " + bp.y + "년 " + (lunarLeap && lunarLeap.checked ? "윤" : "") + bp.m + "월 " + bp.d +
          "일 → 양력 " + D.formatKo(conv.iso) + " 기준으로 계산했습니다.";

        var upcoming = L.upcomingLunarBirthdays(bp.m, bp.d, refIso, !!(lunarLeap && lunarLeap.checked));
        var next = upcoming.filter(function (u) { return D.daysBetween(refIso, u.iso) >= 0; })[0] || upcoming[0];
        if (next) {
          nextText = D.formatKo(next.iso);
          daysText = D.daysBetween(refIso, next.iso) + "일 전";
        }
      }

      var p = D.profile(solarIso, refIso);
      if (!p) return;

      set("resMan", p.man + "세");
      set("resKorean", p.korean + "세");
      set("resYear", p.year + "세");
      set("resSolarBirth", D.formatKo(solarIso));

      var z = D.zodiac(zodiacYear);
      set("resZodiac", z ? z.label + " (" + z.en + ")" : "-");

      var sp = D.parts(solarIso);
      var sign = D.starSign(sp.m, sp.d);
      set("resStar", sign ? sign.name + " (" + sign.en + ")" : "-");

      if (!nextText) {
        nextText = p.nextBirthdayText;
        daysText = (p.daysToBirthday === 0 ? "오늘" : p.daysToBirthday + "일 전");
      }
      set("resNext", nextText);
      set("resDays", daysText);
      set("ageNote", note);
    }

    [birth, ref, isLunar, lunarLeap].forEach(function (el) {
      if (!el) return;
      el.addEventListener("input", render);
      el.addEventListener("change", render);
    });

    var btnToday = U.byId("btnToday");
    if (btnToday) {
      btnToday.addEventListener("click", function () {
        if (ref) ref.value = U.todayIso();
        render();
      });
    }

    var leapRow = U.byId("leapRow");
    function toggleLeap() {
      if (leapRow) leapRow.hidden = !(isLunar && isLunar.checked);
      if (lunarLeap) lunarLeap.disabled = !(isLunar && isLunar.checked);
    }

    if (isLunar) isLunar.addEventListener("change", toggleLeap);
    toggleLeap();
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
