/*! 데일리툴킷 — 음력·양력 변환 로직 (한국천문연구원 기준 표, MIT) */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("../vendor/korean-lunar-calendar.min.js"));
  } else {
    root.DUK = root.DUK || {};
    root.DUK.lunar = factory(root.KoreanLunarCalendar);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (KoreanLunarCalendar) {
  "use strict";

  function Converter() {
    return new KoreanLunarCalendar();
  }

  function available() {
    return typeof KoreanLunarCalendar === "function";
  }

  /** 양력 → 음력 */
  function solarToLunar(y, m, d) {
    if (!available()) return null;
    var c = Converter();
    if (!c.setSolarDate(Number(y), Number(m), Number(d))) return null;
    var r = c.getLunarCalendar();
    return {
      year: r.year,
      month: r.month,
      day: r.day,
      leap: !!r.intercalation,
      gapja: c.getKoreanGapja()
    };
  }

  /** 음력 → 양력 */
  function lunarToSolar(y, m, d, leap) {
    if (!available()) return null;
    var c = Converter();
    if (!c.setLunarDate(Number(y), Number(m), Number(d), !!leap)) return null;
    var r = c.getSolarCalendar();
    return {
      year: r.year,
      month: r.month,
      day: r.day,
      iso: r.year + "-" + (r.month < 10 ? "0" : "") + r.month + "-" + (r.day < 10 ? "0" : "") + r.day
    };
  }

  /** 그 해·그 달에 윤달이 있는지 */
  function hasLeapMonth(year, month) {
    if (!available()) return false;
    var c = Converter();
    return c.setLunarDate(Number(year), Number(month), 1, true) === true;
  }

  /** 음력 생일의 특정 연干支 양력 날짜 (없는 날짜는 그 달 마지막 날로 보정) */
  function lunarDateInYear(year, month, day, leap) {
    var out = lunarToSolar(year, month, day, leap);
    if (out) return out;
    if (Number(day) > 29) return lunarToSolar(year, month, 29, leap);
    return null;
  }

  /**
   * 음력 생일의 올해·내년 양력 날짜.
   * refIso: 기준일(YYYY-MM-DD)
   */
  function upcomingLunarBirthdays(month, day, refIso, leap) {
    var refYear = Number(String(refIso).slice(0, 4));
    var list = [];
    for (var i = 0; i < 3; i++) {
      var y = refYear + i;
      var conv = lunarDateInYear(y, month, day, leap);
      if (!conv) continue;
      list.push({
        lunarYear: y,
        iso: conv.iso,
        solar: conv,
        text: conv.year + "년 " + conv.month + "월 " + conv.day + "일"
      });
    }
    return list;
  }

  /** 음력 날짜의 간지 */
  function gapjaForLunar(y, m, d, leap) {
    if (!available()) return null;
    var c = Converter();
    if (!c.setLunarDate(Number(y), Number(m), Number(d), !!leap)) return null;
    return c.getKoreanGapja();
  }

  return {
    available: available,
    solarToLunar: solarToLunar,
    lunarToSolar: lunarToSolar,
    hasLeapMonth: hasLeapMonth,
    lunarDateInYear: lunarDateInYear,
    upcomingLunarBirthdays: upcomingLunarBirthdays,
    gapjaForLunar: gapjaForLunar
  };
});
