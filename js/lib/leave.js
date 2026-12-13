/*! 데일리툴킷 — 연차 유급휴가 계산 로직 (근로기준법 제60조, MIT) */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else {
    root.DUK = root.DUK || {};
    root.DUK.leave = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var dates = (typeof module === "object" && module.exports)
    ? require("./dates.js")
    : (typeof globalThis !== "undefined" && globalThis.DUK ? globalThis.DUK.dates : null);

  var MAX_BASE = 25;

  /** 입사일부터 기준일까지 개근한 개월 수 (1년 미만 기간의 월 단위) */
  function completedMonths(hire, ref) {
    var p = dates.servicePeriod(hire, ref);
    return p ? p.months : 0;
  }

  /** 1년 이상 근속자의 연차일수: 15일 + 2년마다 1일 (최대 25일) */
  function baseLeave(years) {
    var y = Math.floor(Number(years));
    if (!Number.isFinite(y) || y < 1) return 0;
    return Math.min(MAX_BASE, 15 + Math.floor((y - 1) / 2));
  }

  /** 1년 미만 기간의 월 개근 연차 (최대 11일) */
  function firstYearLeave(hire, ref, assumeFullAttendance) {
    var months = completedMonths(hire, ref);
    if (assumeFullAttendance === false) return Math.min(months, 11);
    return Math.min(months, 11);
  }

  /**
   * 연차 종합 계산.
   * hire: 입사일, ref: 기준일
   * 반환: 근속, 1년 미만 발생분, 이번 근속연도 연차, 누적 발생, 다음 발생일, 다음 연차일수
   */
  function calculate(hire, ref) {
    var period = dates.servicePeriod(hire, ref);
    if (!period) return { valid: false };

    var years = period.years;
    var months = period.months;
    var firstYear = years === 0 ? Math.min(months, 11) : 11;
    var current = years === 0 ? firstYear : baseLeave(years);
    var accrued = years === 0 ? firstYear : 11 + baseLeave(years);
    var next = dates.addMonths(hire, (years + 1) * 12);
    var nextDays = baseLeave(years + 1);

    return {
      valid: true,
      years: years,
      months: months,
      serviceText: period.text,
      totalDays: period.totalDays,
      firstYearDays: firstYear,
      currentYearDays: current,
      accruedDays: accrued,
      nextDate: next,
      nextDateIso: dates.iso(next),
      nextDateLabel: dates.formatKo(next),
      nextDays: nextDays,
      note: years === 0
        ? "입사 1년 미만은 1개월을 개근할 때마다 1일씩 발생합니다(최대 11일)."
        : "1년 이상 근속자는 15일이 발생하고, 3년 이상부터는 2년마다 1일씩 늘어 최대 25일입니다."
    };
  }

  /** 잔여 연차 */
  function remaining(accruedDays, usedDays) {
    var a = Number(accruedDays), u = Number(usedDays);
    if (!Number.isFinite(a)) return null;
    return a - (Number.isFinite(u) ? u : 0);
  }

  /** 미사용 연차수당 (통상시급 × 1일 8시간 × 잔여일수) */
  function allowance(remainingDays, hourlyWage, hoursPerDay) {
    var d = Number(remainingDays), w = Number(hourlyWage);
    var h = Number.isFinite(Number(hoursPerDay)) && Number(hoursPerDay) > 0 ? Number(hoursPerDay) : 8;
    if (!Number.isFinite(d) || !Number.isFinite(w)) return null;
    if (d <= 0 || w <= 0) return 0;
    return d * h * w;
  }

  /** 월 소정근로시간 기준 시급 환산 (주 40시간 = 월 209시간) */
  function hourlyFromMonthly(monthlyWage, monthlyHours) {
    var m = Number(monthlyWage), h = Number(monthlyHours);
    if (!Number.isFinite(m) || !Number.isFinite(h) || h <= 0) return null;
    return m / h;
  }

  return {
    MAX_BASE: MAX_BASE,
    completedMonths: completedMonths,
    baseLeave: baseLeave,
    firstYearLeave: firstYearLeave,
    calculate: calculate,
    remaining: remaining,
    allowance: allowance,
    hourlyFromMonthly: hourlyFromMonthly
  };
});
