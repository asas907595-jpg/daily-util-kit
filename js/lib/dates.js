/*! 데일리툴킷 — 날짜·D-day·나이·띠·별자리 로직 (MIT) */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else {
    root.DUK = root.DUK || {};
    root.DUK.dates = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var DAY_MS = 86400000;
  var WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  /** "YYYY-MM-DD" 또는 Date → 해당 날짜의 연/월/일 */
  function parts(value) {
    if (value instanceof Date && !isNaN(value.getTime())) {
      return { y: value.getFullYear(), m: value.getMonth() + 1, d: value.getDate() };
    }
    if (typeof value === "string") {
      var m = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
      if (m) {
        var y = Number(m[1]), mo = Number(m[2]), da = Number(m[3]);
        if (mo >= 1 && mo <= 12 && da >= 1 && da <= 31) return { y: y, m: mo, d: da };
      }
    }
    return null;
  }

  /** 로컬 자정 기준 Date */
  function makeDate(y, m, d) {
    return new Date(y, m - 1, d, 0, 0, 0, 0);
  }

  function fromParts(p) { return makeDate(p.y, p.m, p.d); }

  /** 날짜를 일 수로 (UTC 기준, 서머타임 영향 없음) */
  function dayNumber(value) {
    var p = value instanceof Date ? parts(value) : parts(value);
    if (!p) return NaN;
    return Math.floor(Date.UTC(p.y, p.m - 1, p.d) / DAY_MS);
  }

  function iso(value) {
    var p = parts(value);
    if (!p) return "";
    return p.y + "-" + pad(p.m) + "-" + pad(p.d);
  }

  function daysInMonth(y, m) {
    return new Date(y, m, 0).getDate();
  }

  function addDays(value, n) {
    var p = parts(value);
    if (!p) return null;
    var dt = makeDate(p.y, p.m, p.d + Number(n));
    return dt;
  }

  function addMonths(value, n) {
    var p = parts(value);
    if (!p) return null;
    var total = (p.y * 12 + (p.m - 1)) + Number(n);
    var y = Math.floor(total / 12);
    var m = (total % 12 + 12) % 12 + 1;
    var d = Math.min(p.d, daysInMonth(y, m));
    return makeDate(y, m, d);
  }

  /** b - a (일) */
  function daysBetween(a, b) {
    var na = dayNumber(a), nb = dayNumber(b);
    if (!Number.isFinite(na) || !Number.isFinite(nb)) return null;
    return nb - na;
  }

  /** 시작일을 1일째로 세는 N일째 날짜 */
  function dayNth(base, n, inclusive) {
    var offset = inclusive === false ? Number(n) : Number(n) - 1;
    return addDays(base, offset);
  }

  function weekdayOf(value) {
    var p = parts(value);
    if (!p) return null;
    return makeDate(p.y, p.m, p.d).getDay();
  }

  function weekdayName(value) {
    var w = weekdayOf(value);
    return w == null ? "" : WEEKDAYS[w];
  }

  function formatKo(value) {
    var p = parts(value);
    if (!p) return "";
    return p.y + "년 " + p.m + "월 " + p.d + "일 (" + weekdayName(value) + ")";
  }

  function formatShort(value) {
    var p = parts(value);
    if (!p) return "";
    return p.m + "월 " + p.d + "일 (" + weekdayName(value) + ")";
  }

  /** D-day 라벨: D-Day / D-12 / D+5 */
  function ddayLabel(target, today) {
    var diff = daysBetween(today, target);
    if (diff == null) return "";
    if (diff === 0) return "D-Day";
    return diff > 0 ? "D-" + diff : "D+" + Math.abs(diff);
  }

  function ddayInfo(target, today) {
    var diff = daysBetween(today, target);
    if (diff == null) return null;
    return {
      diff: diff,
      label: ddayLabel(target, today),
      abs: Math.abs(diff),
      passed: diff < 0,
      isToday: diff === 0,
      weekday: weekdayName(target)
    };
  }

  /** 기념일 목록 (100일·1000일·주년) */
  var ANNIVERSARY_DEFS = [
    { n: 100, type: "day" },
    { n: 200, type: "day" },
    { n: 300, type: "day" },
    { n: 365, type: "year", years: 1 },
    { n: 500, type: "day" },
    { n: 730, type: "year", years: 2 },
    { n: 1000, type: "day" },
    { n: 1095, type: "year", years: 3 },
    { n: 1460, type: "year", years: 4 },
    { n: 1825, type: "year", years: 5 },
    { n: 2000, type: "day" },
    { n: 3650, type: "year", years: 10 }
  ];

  function anniversaryLabel(def) {
    if (def.type === "day") return def.n.toLocaleString("ko-KR") + "일";
    return def.years + "주년";
  }

  function anniversaryList(base, today, inclusive) {
    var inc = inclusive !== false;
    return ANNIVERSARY_DEFS.map(function (def) {
      var date;
      var label = anniversaryLabel(def);
      if (def.type === "year") {
        date = addMonths(base, def.years * 12);
      } else {
        date = dayNth(base, def.n, inc);
      }
      var info = ddayInfo(date, today);
      return {
        label: label,
        date: date,
        iso: iso(date),
        weekday: weekdayName(date),
        diff: info.diff,
        dday: info.label,
        passed: info.passed
      };
    });
  }

  /** 다음 기념일 (오늘 이후 가장 가까운 것) */
  function nextAnniversary(base, today, inclusive) {
    var list = anniversaryList(base, today, inclusive).filter(function (a) {
      return a.diff >= 0;
    });
    return list.length ? list[0] : null;
  }

  /** 생일이 올해 지났는지 (2월 29일생은 평년에 3월 1일로 본다) */
  function birthdayPassed(birth, ref, treatFeb29AsMar1) {
    var b = parts(birth), r = parts(ref);
    if (!b || !r) return null;
    var bm = b.m, bd = b.d;
    if (bm === 2 && bd === 29 && treatFeb29AsMar1 !== false) {
      if (daysInMonth(r.y, 2) < 29) { bm = 3; bd = 1; }
    }
    if (r.m > bm) return true;
    if (r.m < bm) return false;
    return r.d >= bd;
  }

  /** 만 나이 */
  function manAge(birth, ref) {
    var b = parts(birth), r = parts(ref);
    if (!b || !r) return null;
    var age = r.y - b.y;
    if (!birthdayPassed(birth, ref)) age -= 1;
    return age;
  }

  /** 한국식 세는 나이 */
  function koreanAge(birth, ref) {
    var b = parts(birth), r = parts(ref);
    if (!b || !r) return null;
    return r.y - b.y + 1;
  }

  /** 연 나이 (법령상 연도 기준) */
  function yearAge(birth, ref) {
    var b = parts(birth), r = parts(ref);
    if (!b || !r) return null;
    return r.y - b.y;
  }

  var ZODIAC = ["쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"];
  var ZODIAC_EN = ["Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake", "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"];

  function zodiac(year) {
    var y = Number(year);
    if (!Number.isFinite(y)) return null;
    var idx = (((y - 4) % 12) + 12) % 12;
    return { name: ZODIAC[idx], en: ZODIAC_EN[idx], index: idx, label: ZODIAC[idx] + "띠" };
  }

  /** 띠 (음력 설 이전 출생은 전년도 띠) */
  function zodiacByLunarYear(lunarYear) {
    return zodiac(lunarYear);
  }

  var SIGNS = [
    { name: "염소자리", en: "Capricorn", from: [12, 22], to: [1, 19] },
    { name: "물병자리", en: "Aquarius", from: [1, 20], to: [2, 18] },
    { name: "물고기자리", en: "Pisces", from: [2, 19], to: [3, 20] },
    { name: "양자리", en: "Aries", from: [3, 21], to: [4, 19] },
    { name: "황소자리", en: "Taurus", from: [4, 20], to: [5, 20] },
    { name: "쌍둥이자리", en: "Gemini", from: [5, 21], to: [6, 21] },
    { name: "게자리", en: "Cancer", from: [6, 22], to: [7, 22] },
    { name: "사자자리", en: "Leo", from: [7, 23], to: [8, 22] },
    { name: "처녀자리", en: "Virgo", from: [8, 23], to: [9, 22] },
    { name: "천칭자리", en: "Libra", from: [9, 23], to: [10, 22] },
    { name: "전갈자리", en: "Scorpio", from: [10, 23], to: [11, 22] },
    { name: "사수자리", en: "Sagittarius", from: [11, 23], to: [12, 21] }
  ];

  function starSign(month, day) {
    var m = Number(month), d = Number(day);
    if (!(m >= 1 && m <= 12) || !(d >= 1 && d <= 31)) return null;
    for (var i = 0; i < SIGNS.length; i++) {
      var s = SIGNS[i];
      var f = s.from, t = s.to;
      if (f[0] <= t[0]) {
        if ((m === f[0] && d >= f[1]) || (m === t[0] && d <= t[1])) return s;
      } else {
        if ((m === f[0] && d >= f[1]) || (m === t[0] && d <= t[1])) return s;
      }
    }
    return null;
  }

  /** 다음 생일(양력) */
  function nextBirthday(birth, ref) {
    var b = parts(birth), r = parts(ref);
    if (!b || !r) return null;
    var y = r.y;
    var candidate = makeDate(y, b.m, Math.min(b.d, daysInMonth(y, b.m)));
    if (daysBetween(ref, candidate) < 0) {
      y += 1;
      candidate = makeDate(y, b.m, Math.min(b.d, daysInMonth(y, b.m)));
    }
    return candidate;
  }

  function daysUntilBirthday(birth, ref) {
    var nb = nextBirthday(birth, ref);
    return nb ? daysBetween(ref, nb) : null;
  }

  /** 나이·띠·별자리 종합 */
  function profile(birth, ref) {
    var b = parts(birth);
    if (!b) return null;
    var next = nextBirthday(birth, ref);
    return {
      man: manAge(birth, ref),
      korean: koreanAge(birth, ref),
      year: yearAge(birth, ref),
      zodiac: zodiac(b.y),
      star: starSign(b.m, b.d),
      nextBirthday: next,
      nextBirthdayText: next ? formatShort(next) : "",
      daysToBirthday: daysUntilBirthday(birth, ref),
      birthdayPassed: birthdayPassed(birth, ref)
    };
  }

  /** 근속 기간 (연/월/일) */
  function servicePeriod(start, ref) {
    var s = parts(start), r = parts(ref);
    if (!s || !r) return null;
    var totalDays = daysBetween(start, ref);
    if (totalDays < 0) return null;
    var months = (r.y - s.y) * 12 + (r.m - s.m);
    if (r.d < s.d) months -= 1;
    var years = Math.floor(months / 12);
    var remMonths = months % 12;
    var anchor = addMonths(start, months);
    var days = daysBetween(anchor, ref);
    return {
      totalDays: totalDays,
      months: months,
      years: years,
      remMonths: remMonths,
      days: days,
      text: years + "년 " + remMonths + "개월 " + days + "일"
    };
  }

  return {
    WEEKDAYS: WEEKDAYS,
    parts: parts,
    makeDate: makeDate,
    fromParts: fromParts,
    dayNumber: dayNumber,
    iso: iso,
    daysInMonth: daysInMonth,
    addDays: addDays,
    addMonths: addMonths,
    daysBetween: daysBetween,
    dayNth: dayNth,
    weekdayOf: weekdayOf,
    weekdayName: weekdayName,
    formatKo: formatKo,
    formatShort: formatShort,
    ddayLabel: ddayLabel,
    ddayInfo: ddayInfo,
    anniversaryList: anniversaryList,
    nextAnniversary: nextAnniversary,
    birthdayPassed: birthdayPassed,
    manAge: manAge,
    koreanAge: koreanAge,
    yearAge: yearAge,
    zodiac: zodiac,
    zodiacByLunarYear: zodiacByLunarYear,
    starSign: starSign,
    nextBirthday: nextBirthday,
    daysUntilBirthday: daysUntilBirthday,
    profile: profile,
    servicePeriod: servicePeriod
  };
});
