/*! 데일리툴킷 — 단위 변환 로직 (MIT) */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else {
    root.DUK = root.DUK || {};
    root.DUK.units = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // 기준 단위: 길이 m, 무게 g, 부피 mL, 넓이 ㎡
  var UNITS = {
    // 길이
    mm: { cat: "length", label: "밀리미터", symbol: "mm", factor: 0.001 },
    cm: { cat: "length", label: "센티미터", symbol: "cm", factor: 0.01 },
    m: { cat: "length", label: "미터", symbol: "m", factor: 1 },
    km: { cat: "length", label: "킬로미터", symbol: "km", factor: 1000 },
    in: { cat: "length", label: "인치", symbol: "in", factor: 0.0254 },
    ft: { cat: "length", label: "피트", symbol: "ft", factor: 0.3048 },
    yd: { cat: "length", label: "야드", symbol: "yd", factor: 0.9144 },
    mile: { cat: "length", label: "마일", symbol: "mi", factor: 1609.344 },
    ja: { cat: "length", label: "자(尺)", symbol: "자", factor: 10 / 33 },
    gan: { cat: "length", label: "간(間)", symbol: "간", factor: 20 / 11 },
    ri: { cat: "length", label: "리(里)", symbol: "리", factor: 392.72727272727275 },

    // 무게
    mg: { cat: "weight", label: "밀리그램", symbol: "mg", factor: 0.001 },
    g: { cat: "weight", label: "그램", symbol: "g", factor: 1 },
    kg: { cat: "weight", label: "킬로그램", symbol: "kg", factor: 1000 },
    t: { cat: "weight", label: "톤", symbol: "t", factor: 1000000 },
    don: { cat: "weight", label: "돈", symbol: "돈", factor: 3.75 },
    nyang: { cat: "weight", label: "냥", symbol: "냥", factor: 37.5 },
    geun: { cat: "weight", label: "근", symbol: "근", factor: 600 },
    gwan: { cat: "weight", label: "관", symbol: "관", factor: 3750 },
    lb: { cat: "weight", label: "파운드", symbol: "lb", factor: 453.59237 },
    oz: { cat: "weight", label: "온스", symbol: "oz", factor: 28.349523125 },

    // 부피
    ml: { cat: "volume", label: "밀리리터", symbol: "mL", factor: 1 },
    cc: { cat: "volume", label: "씨씨", symbol: "cc", factor: 1 },
    l: { cat: "volume", label: "리터", symbol: "L", factor: 1000 },
    cup: { cat: "volume", label: "컵(200mL)", symbol: "컵", factor: 200 },
    hop: { cat: "volume", label: "홉(180mL)", symbol: "홉", factor: 180 },
    doe: { cat: "volume", label: "되(1.8L)", symbol: "되", factor: 1800 },
    mal: { cat: "volume", label: "말(18L)", symbol: "말", factor: 18000 },
    gal: { cat: "volume", label: "갤런(미국)", symbol: "gal", factor: 3785.411784 },
    floz: { cat: "volume", label: "액량 온스(미국)", symbol: "fl oz", factor: 29.5735295625 },
    tbsp: { cat: "volume", label: "큰술(15mL)", symbol: "큰술", factor: 14.78676478125 },
    tsp: { cat: "volume", label: "작은술(5mL)", symbol: "작은술", factor: 4.92892159375 },

    // 넓이
    sqm: { cat: "area", label: "제곱미터", symbol: "㎡", factor: 1 },
    pyeong: { cat: "area", label: "평", symbol: "평", factor: 400 / 121 },
    sqja: { cat: "area", label: "제곱자", symbol: "평방자", factor: 0.09182736 },
    sqft: { cat: "area", label: "제곱피트", symbol: "ft²", factor: 0.09290304 },
    acre: { cat: "area", label: "에이커", symbol: "acre", factor: 4046.8564224 },
    ha: { cat: "area", label: "헥타르", symbol: "ha", factor: 10000 }
  };

  var TEMPS = ["c", "f", "k"];

  function meta(id) {
    return UNITS[id] || null;
  }

  function categoryOf(id) {
    if (TEMPS.indexOf(id) >= 0) return "temp";
    return UNITS[id] ? UNITS[id].cat : null;
  }

  function unitsOf(cat) {
    return Object.keys(UNITS)
      .filter(function (k) { return UNITS[k].cat === cat; })
      .map(function (k) {
        return { id: k, label: UNITS[k].label, symbol: UNITS[k].symbol };
      });
  }

  function convertTemperature(value, from, to) {
    var v = Number(value);
    if (!Number.isFinite(v)) return null;
    var c;
    if (from === "c") c = v;
    else if (from === "f") c = ((v - 32) * 5) / 9;
    else if (from === "k") c = v - 273.15;
    else return null;

    if (to === "c") return c;
    if (to === "f") return (c * 9) / 5 + 32;
    if (to === "k") return c + 273.15;
    return null;
  }

  /** 단위 변환. 같은 분류가 아니면 null */
  function convert(value, from, to) {
    if (!from || !to) return null;
    var v = Number(value);
    if (!Number.isFinite(v)) return null;

    var cf = categoryOf(from), ct = categoryOf(to);
    if (!cf || !ct || cf !== ct) return null;
    if (cf === "temp") return convertTemperature(v, from, to);

    return (v * UNITS[from].factor) / UNITS[to].factor;
  }

  function pyeongToSqm(pyeong) {
    var v = Number(pyeong);
    if (!Number.isFinite(v)) return null;
    return (v * 400) / 121;
  }

  function sqmToPyeong(sqm) {
    var v = Number(sqm);
    if (!Number.isFinite(v)) return null;
    return (v * 121) / 400;
  }

  /** 한 값을 같은 분류의 모든 단위로 변환한 목록 */
  function convertAll(value, from) {
    var cat = categoryOf(from);
    if (!cat) return [];
    if (cat === "temp") {
      return [{ id: "c", label: "섭씨", symbol: "℃", value: convertTemperature(value, from, "c") },
        { id: "f", label: "화씨", symbol: "℉", value: convertTemperature(value, from, "f") },
        { id: "k", label: "켈빈", symbol: "K", value: convertTemperature(value, from, "k") }];
    }
    return unitsOf(cat).map(function (u) {
      return { id: u.id, label: u.label, symbol: u.symbol, value: convert(value, from, u.id) };
    });
  }

  /** 평수 요약: ㎡ 기준으로 평·전용면적 환산 */
  function areaSummary(sqm) {
    var v = Number(sqm);
    if (!Number.isFinite(v)) return null;
    return {
      sqm: v,
      pyeong: sqmToPyeong(v),
      pyeongRounded: Math.round(sqmToPyeong(v) * 10) / 10,
      sqft: convert(v, "sqm", "sqft"),
      acre: convert(v, "sqm", "acre")
    };
  }

  return {
    UNITS: UNITS,
    TEMPS: TEMPS,
    meta: meta,
    categoryOf: categoryOf,
    unitsOf: unitsOf,
    convert: convert,
    convertTemperature: convertTemperature,
    convertAll: convertAll,
    pyeongToSqm: pyeongToSqm,
    sqmToPyeong: sqmToPyeong,
    areaSummary: areaSummary
  };
});
