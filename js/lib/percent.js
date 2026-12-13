/*! 데일리툴킷 — 퍼센트·할인·단가 비교 로직 (MIT) */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else {
    root.DUK = root.DUK || {};
    root.DUK.percent = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function num(v) {
    var n = typeof v === "string" ? Number(v.replace(/,/g, "").trim()) : Number(v);
    return Number.isFinite(n) ? n : NaN;
  }

  function roundTo(value, digits) {
    var d = digits == null ? 2 : digits;
    var f = Math.pow(10, d);
    return Math.round((Number(value) + Number.EPSILON) * f) / f;
  }

  /** 값의 몇 퍼센트 */
  function percentOf(value, pct) {
    var v = num(value), p = num(pct);
    if (!Number.isFinite(v) || !Number.isFinite(p)) return null;
    return (v * p) / 100;
  }

  /** 부분이 전체의 몇 퍼센트인지 */
  function ratioPercent(part, whole) {
    var a = num(part), b = num(whole);
    if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return null;
    return (a / b) * 100;
  }

  /** 증감률(%) — 이전값 대비 */
  function changeRate(before, after) {
    var a = num(before), b = num(after);
    if (!Number.isFinite(a) || !Number.isFinite(b) || a === 0) return null;
    return ((b - a) / Math.abs(a)) * 100;
  }

  /** 값에 퍼센트를 더하거나 빼기 (pct가 음수면 감소) */
  function applyRate(value, pct) {
    var v = num(value), p = num(pct);
    if (!Number.isFinite(v) || !Number.isFinite(p)) return null;
    return v * (1 + p / 100);
  }

  /** 정가에서 할인율을 적용한 판매가 */
  function discountPrice(price, rate) {
    var p = num(price), r = num(rate);
    if (!Number.isFinite(p) || !Number.isFinite(r)) return null;
    return p * (1 - r / 100);
  }

  /** 판매가와 할인율로 정가 역산 */
  function originalPrice(salePrice, rate) {
    var s = num(salePrice), r = num(rate);
    if (!Number.isFinite(s) || !Number.isFinite(r) || r >= 100) return null;
    return s / (1 - r / 100);
  }

  /** 정가와 판매가로 할인율 역산 */
  function discountRate(original, sale) {
    var o = num(original), s = num(sale);
    if (!Number.isFinite(o) || !Number.isFinite(s) || o === 0) return null;
    return ((o - s) / o) * 100;
  }

  /** 여러 할인율을 차례로 적용 (중복 할인) */
  function successiveDiscount(price, rates) {
    var p = num(price);
    if (!Number.isFinite(p) || !Array.isArray(rates)) return null;
    var result = p;
    for (var i = 0; i < rates.length; i++) {
      var r = num(rates[i]);
      if (!Number.isFinite(r)) return null;
      result = result * (1 - r / 100);
    }
    return result;
  }

  /** 부가세 포함 금액 (공급가 → 부가세 포함) */
  function withVat(net, rate) {
    var n = num(net), r = rate == null ? 10 : num(rate);
    if (!Number.isFinite(n) || !Number.isFinite(r)) return null;
    return n * (1 + r / 100);
  }

  /** 부가세 포함 금액에서 공급가와 부가세 분리 */
  function splitVat(gross, rate) {
    var g = num(gross), r = rate == null ? 10 : num(rate);
    if (!Number.isFinite(g) || !Number.isFinite(r)) return null;
    var net = g / (1 + r / 100);
    return { net: net, vat: g - net };
  }

  /** 단위가격: 기준량(기본 100)당 가격 */
  function unitPrice(price, amount, base) {
    var p = num(price), a = num(amount), b = base == null ? 100 : num(base);
    if (!Number.isFinite(p) || !Number.isFinite(a) || !Number.isFinite(b) || a <= 0) return null;
    return (p / a) * b;
  }

  /**
   * 두 상품의 단위가격 비교.
   * a, b: { price, amount, unit } — unit이 같을 때만 직접 비교한다.
   * 반환: { unit, a: {per}, b: {per}, cheaper, diffPercent, comparable }
   */
  function compareUnits(a, b, base) {
    var bse = base == null ? 100 : num(base);
    var pa = unitPrice(a && a.price, a && a.amount, bse);
    var pb = unitPrice(b && b.price, b && b.amount, bse);
    var comparable = !!(a && b && a.unit && b.unit && String(a.unit) === String(b.unit));
    var out = {
      base: bse,
      unit: comparable ? String(a.unit) : null,
      a: { per: pa },
      b: { per: pb },
      comparable: comparable,
      cheaper: null,
      diffPercent: null
    };
    if (pa == null || pb == null) return out;
    if (!comparable) return out;
    if (Math.abs(pa - pb) < 1e-9) out.cheaper = "tie";
    else out.cheaper = pa < pb ? "a" : "b";
    var high = Math.max(pa, pb), low = Math.min(pa, pb);
    out.diffPercent = high === 0 ? 0 : ((high - low) / high) * 100;
    return out;
  }

  return {
    roundTo: roundTo,
    percentOf: percentOf,
    ratioPercent: ratioPercent,
    changeRate: changeRate,
    applyRate: applyRate,
    discountPrice: discountPrice,
    originalPrice: originalPrice,
    discountRate: discountRate,
    successiveDiscount: successiveDiscount,
    withVat: withVat,
    splitVat: splitVat,
    unitPrice: unitPrice,
    compareUnits: compareUnits
  };
});
