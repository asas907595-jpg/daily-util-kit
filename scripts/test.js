#!/usr/bin/env node
/**
 * 데일리툴킷 — 계산 로직 단위 테스트
 * 실행: node scripts/test.js
 */
"use strict";

var path = require("path");
var root = path.join(__dirname, "..");
var T = require(path.join(root, "js/lib/text.js"));
var P = require(path.join(root, "js/lib/percent.js"));
var UN = require(path.join(root, "js/lib/units.js"));
var D = require(path.join(root, "js/lib/dates.js"));
var LV = require(path.join(root, "js/lib/leave.js"));
var L = require(path.join(root, "js/lib/lunar.js"));

var pass = 0, fail = 0, failures = [];
function ok(name, cond, extra) {
  if (cond) { pass++; }
  else { fail++; failures.push(name + (extra ? " — " + extra : "")); }
}
function eq(name, actual, expected) {
  var good = (typeof expected === "number" && typeof actual === "number")
    ? Math.abs(actual - expected) < 1e-6
    : actual === expected;
  ok(name, good, "기대 " + JSON.stringify(expected) + ", 실제 " + JSON.stringify(actual));
}

/* ---------------- 글자수·바이트 ---------------- */
eq("text.countChars", T.countChars("안녕 hi"), 5);
eq("text.countNonSpace", T.countNonSpace("안녕 hi"), 4);
eq("text.countWords", T.countWords("  한글  테스트 문장 "), 3);
eq("text.countLines", T.countLines("a\nb\n"), 3);
eq("text.countLines(empty)", T.countLines(""), 0);
eq("text.countBreaks", T.countBreaks("a\r\nb\nc"), 2);
eq("text.utf8Bytes(한글)", T.utf8Bytes("한글"), 6);
eq("text.utf8Bytes(abc)", T.utf8Bytes("abc"), 3);
eq("text.utf8Bytes(한a)", T.utf8Bytes("한a"), 4);
eq("text.legacyBytes(한글)", T.legacyBytes("한글"), 4);
eq("text.legacyBytes(crlf)", T.legacyBytes("a\nb", "crlf"), 4);
eq("text.manuscriptSheets(200)", T.manuscriptSheets(200), 1);
eq("text.manuscriptSheets(201)", T.manuscriptSheets(201), 2);
eq("text.manuscriptSheets(0)", T.manuscriptSheets(0), 0);
eq("text.limitStatus(90/90).over", T.limitStatus(90, 90).over, false);
eq("text.limitStatus(91/90).over", T.limitStatus(91, 90).over, true);
eq("text.limitStatus(45/90).remain", T.limitStatus(45, 90).remain, 45);

var sum = T.summarize("한글 test\n둘째 줄", { eol: "crlf" });
eq("text.summarize.chars", sum.charsWithSpace, 12);
eq("text.summarize.noSpace", sum.charsWithoutSpace, 9);
eq("text.summarize.lines", sum.lines, 2);
eq("text.summarize.utf8", sum.utf8, 22);
eq("text.summarize.legacy", sum.legacy, 18);

/* ---------------- 퍼센트·할인·단가 ---------------- */
eq("percent.percentOf", P.percentOf(200, 15), 30);
eq("percent.ratioPercent", P.ratioPercent(30, 200), 15);
eq("percent.ratioPercent(0)", P.ratioPercent(30, 0), null);
eq("percent.changeRate(+25)", P.changeRate(200, 250), 25);
eq("percent.changeRate(-25)", P.changeRate(200, 150), -25);
eq("percent.discountPrice", P.discountPrice(10000, 20), 8000);
eq("percent.originalPrice", P.originalPrice(8000, 20), 10000);
eq("percent.discountRate", P.discountRate(12000, 9000), 25);
eq("percent.successiveDiscount", P.successiveDiscount(10000, [10, 20]), 7200);
eq("percent.withVat", P.withVat(10000, 10), 11000);
eq("percent.splitVat.net", P.splitVat(11000, 10).net, 10000);
eq("percent.splitVat.vat", P.splitVat(11000, 10).vat, 1000);
eq("percent.unitPrice", P.unitPrice(3900, 300, 100), 1300);

var cmp = P.compareUnits({ price: 3900, amount: 300, unit: "g" }, { price: 5200, amount: 500, unit: "g" }, 100);
eq("percent.compareUn추가", cmp.cheaper, "b");
eq("percent.compare.a.per", cmp.a.per, 1300);
eq("percent.compare.b.per", cmp.b.per, 1040);
eq("percent.compare.diffPercent", cmp.diffPercent, 20);

var cmp2 = P.compareUnits({ price: 3000, amount: 1, unit: "ea" }, { price: 3000, amount: 1, unit: "ea" }, 1);
eq("percent.compare.tie", cmp2.cheaper, "tie");
var cmp3 = P.compareUnits({ price: 1000, amount: 100, unit: "g" }, { price: 1000, amount: 100, unit: "ml" }, 100);
eq("percent.compare.unitMismatch", cmp3.comparable, false);
eq("percent.compare.unitMismatch.cheaper", cmp3.cheaper, null);

/* ---------------- 단위 변환 ---------------- */
eq("units.km→m", UN.convert(1, "km", "m"), 1000);
eq("units.cm→m", UN.convert(100, "cm", "m"), 1);
eq("units.평→㎡", UN.pyeongToSqm(34), 112.39669421487603);
eq("units.㎡→평", UN.sqmToPyeong(84), 25.41);
eq("units.㎡→평(59)", Math.round(UN.sqmToPyeong(59) * 100) / 100, 17.85);
eq("units.되→L", UN.convert(1, "doe", "l"), 1.8);
eq("units.lb→g", UN.convert(1, "lb", "g"), 453.59237);
eq("units.g→근", Math.round(UN.convert(500, "g", "geun") * 1000) / 1000, 0.833);
eq("units.℃→℉", UN.convert(180, "c", "f"), 356);
eq("units.℃→K", UN.convert(100, "c", "k"), 373.15);
eq("units.℉→℃", UN.convert(32, "f", "c"), 0);
eq("units.다른분류", UN.convert(1, "m", "g"), null);
eq("units.길이 단위 수", UN.unitsOf("length").length, 11);
eq("units.convertAll 길이", UN.convertAll(1, "m").length, 11);
eq("units.areaSummary(84).pyeong", UN.areaSummary(84).pyeongRounded, 25.4);
eq("units.1평=400/121㎡", UN.UNITS.pyeong.factor, 400 / 121);

/* ---------------- 날짜·나이 ---------------- */
eq("dates.daysBetween", D.daysBetween("2026-12-13", "2026-12-25"), 12);
eq("dates.daysBetween(negative)", D.daysBetween("2026-12-25", "2026-12-13"), -12);
eq("dates.addDays 연말", D.iso(D.addDays("2026-12-31", 1)), "2027-01-01");
eq("dates.dayNth 포함", D.iso(D.dayNth("2026-01-01", 100, true)), "2026-04-10");
eq("dates.dayNth 미포함", D.iso(D.dayNth("2026-01-01", 100, false)), "2026-04-11");
eq("dates.ddayLabel D-12", D.ddayLabel("2026-12-25", "2026-12-13"), "D-12");
eq("dates.ddayLabel D-Day", D.ddayLabel("2026-12-13", "2026-12-13"), "D-Day");
eq("dates.ddayLabel D+12", D.ddayLabel("2026-12-01", "2026-12-13"), "D+12");
eq("dates.formatKo", D.formatKo("2026-12-13"), "2026년 12월 13일 (일)");
eq("dates.manAge(생일 전날)", D.manAge("1991-12-14", "2026-12-13"), 34);
eq("dates.manAge(생일 당일)", D.manAge("1991-12-14", "2026-12-14"), 35);
eq("dates.koreanAge", D.koreanAge("1991-12-14", "2026-12-13"), 36);
eq("dates.yearAge", D.yearAge("1991-12-14", "2026-12-13"), 35);
eq("dates.manAge 윤년생", D.manAge("2024-02-29", "2025-03-01"), 1);
eq("dates.zodiac(1991)", D.zodiac(1991).name, "양");
eq("dates.zodiac(2026)", D.zodiac(2026).name, "말");
eq("dates.zodiac(1984)", D.zodiac(1984).name, "쥐");
eq("dates.starSign(12,14)", D.starSign(12, 14).name, "사수자리");
eq("dates.starSign(1,19)", D.starSign(1, 19).name, "염소자리");
eq("dates.starSign(1,20)", D.starSign(1, 20).name, "물병자리");
eq("dates.nextBirthday(연말)", D.iso(D.nextBirthday("1991-12-14", "2026-12-13")), "2026-12-14");
eq("dates.nextBirthday(내년)", D.iso(D.nextBirthday("1990-05-15", "2026-12-13")), "2027-05-15");
eq("dates.daysUntilBirthday", D.daysUntilBirthday("1991-12-14", "2026-12-13"), 1);
eq("dates.daysInMonth 윤년", D.daysInMonth(2024, 2), 29);
eq("dates.servicePeriod", D.servicePeriod("2023-03-02", "2026-12-13").text, "3년 9개월 11일");
eq("dates.anniversary 100일", D.anniversaryList("2026-01-01", "2026-04-09", true)[0].iso, "2026-04-10");
eq("dates.nextAnniversary", D.nextAnniversary("2026-01-01", "2026-04-09", true).label, "100일");

/* ---------------- 연차 ---------------- */
eq("leave.baseLeave(1)", LV.baseLeave(1), 15);
eq("leave.baseLeave(2)", LV.baseLeave(2), 15);
eq("leave.baseLeave(3)", LV.baseLeave(3), 16);
eq("leave.baseLeave(5)", LV.baseLeave(5), 17);
eq("leave.baseLeave(20)", LV.baseLeave(20), 24);
eq("leave.baseLeave(21)", LV.baseLeave(21), 25);
eq("leave.baseLeave(30) 상한", LV.baseLeave(30), 25);

var lv = LV.calculate("2023-03-02", "2026-12-13");
eq("leave.calculate.valid", lv.valid, true);
eq("leave.calculate.years", lv.years, 3);
eq("leave.calculate.current", lv.currentYearDays, 16);
eq("leave.calculate.accrued", lv.accruedDays, 27);
eq("leave.calculate.firstYear", lv.firstYearDays, 11);
eq("leave.calculate.nextDate", lv.nextDateIso, "2027-03-02");
eq("leave.calculate.nextDays", lv.nextDays, 16);

var lv2 = LV.calculate("2026-01-15", "2026-06-30");
eq("leave.1년미만.months", lv2.months, 5);
eq("leave.1년미만.current", lv2.currentYearDays, 5);
eq("leave.1년미만.accrued", lv2.accruedDays, 5);
eq("leave.1년미만.nextDays", lv2.nextDays, 15);

var lv3 = LV.calculate("2027-01-01", "2026-01-01");
eq("leave.invalid", lv3.valid, false);

eq("leave.remaining", LV.remaining(27, 5), 22);
eq("leave.allowance", LV.allowance(22, 12000, 8), 2112000);
eq("leave.allowance(0)", LV.allowance(0, 12000, 8), 0);
eq("leave.hourlyFromMonthly", Math.round(LV.hourlyFromMonthly(3000000, 209)), 14354);

/* ---------------- 음력 ---------------- */
var sl = L.solarToLunar(2026, 12, 13);
eq("lunar.solar→lunar.year", sl.year, 2026);
eq("lunar.solar→lunar.month", sl.month, 11);
eq("lunar.solar→lunar.day", sl.day, 5);
eq("lunar.2024 설날", L.lunarToSolar(2024, 1, 1).iso, "2024-02-10");
eq("lunar.2027 음8.2", L.lunarToSolar(2027, 8, 2).iso, "2027-09-02");
eq("lunar.윤5월(2017)", L.hasLeapMonth(2017, 5), true);
eq("lunar.윤5월없음(2017-3)", L.hasLeapMonth(2017, 3), false);
var up = L.upcomingLunarBirthdays(8, 2, "2026-12-13", false);
ok("lunar.upcoming 개수", up.length >= 2, "실제 " + up.length);
eq("lunar.upcoming 첫해 이후", up.filter(function(u){return D.daysBetween("2026-12-13",u.iso)>=0;})[0].iso, "2027-09-02");
eq("lunar.gapjaForLunar", typeof L.gapjaForLunar(2027, 8, 2, false).year, "string");

/* ---------------- 결과 ---------------- */
console.log("단위 테스트: " + pass + " 통과, " + fail + " 실패 (총 " + (pass + fail) + ")");
if (fail) {
  failures.forEach(function (f) { console.log("  ✗ " + f); });
  process.exit(1);
}
console.log("모든 테스트를 통과했습니다.");
