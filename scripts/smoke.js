#!/usr/bin/env node
/**
 * 데일리툴킷 — 브라우저 없이 페이지 스크립트를 실행하는 스모크 테스트
 * 실제 tools/*.html 의 id·기본값을 읽어 가짜 DOM을 만들고,
 * js/lib + js/tools 를 vm 에서 실행한 뒤 화면에 찍히는 값을 확인한다.
 * 실행: node scripts/smoke.js
 */
"use strict";

var fs = require("fs");
var path = require("path");
var vm = require("vm");

var ROOT = path.join(__dirname, "..");
var pass = 0, fail = 0, failures = [];

function ok(name, cond, extra) {
  if (cond) pass++;
  else { fail++; failures.push(name + (extra ? " — " + extra : "")); }
}
function eq(name, actual, expected) {
  ok(name, actual === expected, "기대 " + JSON.stringify(expected) + ", 실제 " + JSON.stringify(actual));
}

function parseAttrs(str) {
  var out = {};
  var re = /([a-zA-Z0-9_:\-]+)(?:\s*=\s*"([^"]*)")?/g, m;
  while ((m = re.exec(str))) {
    if (!m[1] || m[1] === "/") continue;
    out[m[1]] = m[2] === undefined ? "" : m[2];
  }
  return out;
}

function makeDom(html) {
  var elements = [];
  var byId = {};

  function El(tag, attrs) {
    var self = this;
    this.tagName = tag.toUpperCase();
    this.attrs = attrs || {};
    this.id = this.attrs.id || "";
    this.value = this.attrs.value !== undefined ? this.attrs.value : "";
    this.textContent = "";
    this.innerHTML = "";
    this.hidden = Object.prototype.hasOwnProperty.call(this.attrs, "hidden");
    this.disabled = Object.prototype.hasOwnProperty.call(this.attrs, "disabled");
    this.checked = Object.prototype.hasOwnProperty.call(this.attrs, "checked");
    this.listeners = {};
    this.children = [];
    this.style = {};
    this.parentNode = { classList: { add: function () {}, remove: function () {}, toggle: function () {} } };
    this.classList = {
      add: function () {},
      remove: function () {},
      toggle: function () {},
      contains: function () { return false; }
    };
    this.addEventListener = function (type, fn) {
      (self.listeners[type] = self.listeners[type] || []).push(fn);
    };
    this.getAttribute = function (name) {
      return Object.prototype.hasOwnProperty.call(self.attrs, name) ? self.attrs[name] : null;
    };
    this.setAttribute = function (name, v) { self.attrs[name] = String(v); };
    this.closest = function () { return forms[0] || null; };
    this.focus = function () {};
    this.blur = function () {};
    this.select = function () {};
    this.appendChild = function () {};
    this.querySelectorAll = function (sel) {
      return elements.filter(function (el) { return matches(el, sel); });
    };
    this.querySelector = function (sel) {
      for (var i = 0; i < elements.length; i++) if (matches(elements[i], sel)) return elements[i];
      return null;
    };
  }

  var forms = [];

  // 모든 태그를 순서대로 파싱해 요소 목록 구성
  var tagRe = /<([a-zA-Z][a-zA-Z0-9]*)(\s[^>]*?)?\/?>/g, m;
  while ((m = tagRe.exec(html))) {
    var tag = m[1].toLowerCase();
    if (tag === "br" || tag === "meta" || tag === "link" || tag === "hr" || tag === "input" || tag === "option" || tag === "img") {
      // input 은 아래에서 개별 처리
    }
    var attrs = parseAttrs(m[2] || "");
    var el = new El(tag, attrs);
    elements.push(el);
    if (tag === "form") forms.push(el);
    if (el.id) byId[el.id] = el;
  }

  // select 의 첫 option value 를 기본값으로
  var selRe = /<select[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g;
  while ((m = selRe.exec(html))) {
    var sel = byId[m[1]];
    if (!sel) continue;
    var opt = m[2].match(/<option[^>]*value="([^"]*)"/);
    if (opt) sel.value = opt[1];
    var selOpt = m[2].match(/<option[^>]*selected[^>]*value="([^"]*)"|value="([^"]*)"[^>]*selected/);
    if (selOpt) sel.value = selOpt[1] || selOpt[2];
  }

  // textarea 내용 비움(기본 빈 값)

  function matches(el, selector) {
    var s = selector.trim();
    if (s.charAt(0) === "#") return el.id === s.slice(1);
    if (s.charAt(0) === ".") return (el.attrs["class"] || "").split(/\s+/).indexOf(s.slice(1)) >= 0;
    var attr = s.match(/^\[([a-zA-Z0-9_\-:]+)(?:=['"]?([^'"\]]*)['"]?)?\]$/);
    if (attr) {
      var has = Object.prototype.hasOwnProperty.call(el.attrs, attr[1]);
      if (!has) return false;
      if (attr[2] === undefined) return true;
      return el.attrs[attr[1]] === attr[2];
    }
    return el.tagName === s.toUpperCase();
  }

  var document = {
    readyState: "complete",
    activeElement: null,
    body: new El("body", {}),
    getElementById: function (id) { return byId[id] || null; },
    querySelector: function (sel) {
      for (var i = 0; i < elements.length; i++) if (matches(elements[i], sel)) return elements[i];
      return null;
    },
    querySelectorAll: function (sel) {
      return elements.filter(function (el) { return matches(el, sel); });
    },
    createElement: function (tag) { return new El(tag, {}); },
    addEventListener: function () {},
    execCommand: function () { return false; },
    documentElement: new El("html", {})
  };

  return { document: document, byId: byId, elements: elements };
}

function loadPage(pageHtml, scripts) {
  var dom = makeDom(pageHtml);
  var sandbox = {
    console: console,
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
    document: dom.document,
    navigator: {},
    location: { href: "" },
    TextEncoder: TextEncoder,
    Math: Math,
    Date: Date,
    Number: Number,
    String: String,
    Array: Array,
    Object: Object,
    JSON: JSON,
    isFinite: isFinite,
    parseInt: parseInt,
    parseFloat: parseFloat
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  var ctx = vm.createContext(sandbox);
  scripts.forEach(function (rel) {
    var code = fs.readFileSync(path.join(ROOT, rel), "utf8");
    vm.runInContext(code, ctx, { filename: rel });
  });
  return dom;
}

function fire(el, type) {
  var ls = el && el.listeners[type];
  if (!ls) return;
  ls.forEach(function (fn) { fn({ preventDefault: function () {}, target: el, key: "" }); });
}

function text(byId, id) {
  var el = byId[id];
  return el ? el.textContent : "<없음:" + id + ">";
}

/* ===================== 글자수·바이트 ===================== */
(function () {
  var html = fs.readFileSync(path.join(ROOT, "tools/text-count.html"), "utf8");
  var dom = loadPage(html, ["js/site.js", "js/lib/text.js", "js/tools/text-count.js"]);
  var b = dom.byId;

  eq("text.초기 빈 입력", text(b, "resChars"), "0");
  b.textInput.value = "안녕하세요";
  fire(b.textForm, "input");
  eq("text.글자수", text(b, "resChars"), "5");
  eq("text.UTF-8", text(b, "resUtf8"), "15 B");
  eq("text.EUC-KR", text(b, "resLegacy"), "10 B");
  eq("text.원고지", text(b, "resSheets"), "1매");

  b.textInput.value = "abc 123 한글";
  fire(b.textForm, "input");
  eq("text.혼합 글자수", text(b, "resChars"), "10");
  eq("text.혼합 UTF-8", text(b, "resUtf8"), "14 B");

  b.limitSelect.value = "sms";
  b.textInput.value = new Array(46).join("가"); // 한글 45자
  fire(b.limitSelect, "change");
  ok("text.SMS 90바이트 경계", text(b, "meterText").indexOf("90 / 90") >= 0, text(b, "meterText"));

  b.eolSelect.value = "crlf";
  b.textInput.value = "a\nb";
  fire(b.eolSelect, "change");
  eq("text.CRLF 반영", text(b, "resLegacy"), "4 B");
})();

/* ===================== 날짜·D-day·음력 ===================== */
(function () {
  var html = fs.readFileSync(path.join(ROOT, "tools/dday.html"), "utf8");
  var dom = loadPage(html, ["js/site.js", "js/lib/dates.js", "js/vendor/korean-lunar-calendar.min.js", "js/lib/lunar.js", "js/tools/dday.js"]);
  var b = dom.byId;

  ok("dday.음력 표 생성", b.lunarBody.innerHTML.indexOf("양력") < 0 && b.lunarBody.innerHTML.indexOf("<tr>") >= 0, "표가 비었습니다");

  b.baseDate.value = "2026-12-25";
  b.todayDate.value = "2026-12-13";
  fire(b.baseDate, "input");
  eq("dday.D-12", text(b, "ddayBig"), "D-12");
  eq("dday.기준일 표시", text(b, "ddayTarget"), "2026년 12월 25일 (금)");
  ok("dday.기념일 표", b.annivBody.innerHTML.indexOf("100일") >= 0, b.annivBody.innerHTML.slice(0, 80));

  b.rangeStart.value = "2026-12-13";
  b.rangeEnd.value = "2026-12-25";
  fire(b.rangeEnd, "input");
  eq("dday.날짜 사이", text(b, "rangeDays"), "12일");

  b.nthBase.value = "2026-01-01";
  b.nthN.value = "100";
  fire(b.nthN, "input");
  eq("dday.100일째", text(b, "nthDate"), "2026년 4월 10일 (금)");

  eq("dday.음력 변환", b.lunarBody.innerHTML.indexOf("2027년 9월 15일") >= 0, true);
})();

/* ===================== 퍼센트·단가 ===================== */
(function () {
  var html = fs.readFileSync(path.join(ROOT, "tools/percent.html"), "utf8");
  var dom = loadPage(html, ["js/site.js", "js/lib/percent.js", "js/tools/percent.js"]);
  var b = dom.byId;

  eq("percent.값의 %", text(b, "pResult"), "37.5");
  eq("percent.비율", text(b, "rResult"), "15 %");
  eq("percent.증감률", text(b, "cResult"), "+25 %");
  eq("percent.할인가", text(b, "dSale"), "20,930원");
  eq("percent.할인율 역산", text(b, "oRate"), "34.86 %");
  eq("percent.부가세 합계", text(b, "vGross"), "11,000원");
  eq("percent.단가 승자", text(b, "cmpWinner"), "B 상품");
  eq("percent.A 단가", text(b, "cmpA"), "1,300원 / 100g");
  eq("percent.차이", text(b, "cmpDiff"), "260원 차이");

  b.bAmount.value = "900";
  b.bPrice.value = "14000";
  fire(b.percentForm, "input");
  eq("percent.단가 역전", text(b, "cmpWinner"), "A 상품");

  b.bUnit.value = "ml";
  fire(b.percentForm, "change");
  eq("percent.단위 불일치", text(b, "cmpWinner"), "단위 확인");
})();

/* ===================== 단위·평수 ===================== */
(function () {
  var html = fs.readFileSync(path.join(ROOT, "tools/unit-convert.html"), "utf8");
  var dom = loadPage(html, ["js/site.js", "js/lib/units.js", "js/tools/unit-convert.js"]);
  var b = dom.byId;

  eq("unit.100cm→m", text(b, "unitResult"), "1");
  eq("unit.기호", text(b, "unitResultUnit"), "m");
  eq("unit.식", text(b, "unitEquation"), "100 cm = 1 m");

  b.fromUnit.value = "pyeong";
  b.toUnit.value = "sqm";
  b.unitValue.value = "34";
  fire(b.unitValue, "input");
  eq("unit.34평→㎡", text(b, "unitResult"), "112.3967");

  eq("unit.84㎡ 면적", text(b, "areaBig"), "25.4평");
  b.pyeongInput.value = "34";
  fire(b.pyeongInput, "input");
  eq("unit.34평 입력", Number(b.sqmInput.value), 112.4);

  eq("unit.전체 단위표", b.allUnitsBody.innerHTML.indexOf("<tr>") >= 0, true);
})();

/* ===================== 연차 ===================== */
(function () {
  var html = fs.readFileSync(path.join(ROOT, "tools/leave-days.html"), "utf8");
  var dom = loadPage(html, ["js/site.js", "js/lib/dates.js", "js/lib/leave.js", "js/tools/leave-days.js"]);
  var b = dom.byId;

  b.refDate.value = "2026-12-13";
  b.hireDate.value = "2023-03-02";
  fire(b.leaveForm, "input");
  eq("leave.발생 연차", text(b, "resTotal"), "16일");
  eq("leave.누적", text(b, "resAccrued"), "27일");
  eq("leave.잔여", text(b, "resRemain"), "27일");
  eq("leave.수당", text(b, "resAllowance"), "2,592,000원");
  ok("leave.표 생성", b.leaveTableBody.innerHTML.indexOf("21년 이상") >= 0, "표가 비었습니다");

  b.usedDays.value = "10";
  fire(b.usedDays, "change");
  eq("leave.사용 반영", text(b, "resRemain"), "17일");
})();

/* ===================== 만 나이 ===================== */
(function () {
  var html = fs.readFileSync(path.join(ROOT, "tools/age.html"), "utf8");
  var dom = loadPage(html, ["js/site.js", "js/lib/dates.js", "js/vendor/korean-lunar-calendar.min.js", "js/lib/lunar.js", "js/tools/age.js"]);
  var b = dom.byId;

  b.birthDate.value = "1990-03-15";
  b.refDate.value = "2026-12-13";
  fire(b.birthDate, "input");
  eq("age.만 나이", text(b, "resMan"), "36세");
  eq("age.세는 나이", text(b, "resKorean"), "37세");
  eq("age.띠", text(b, "resZodiac"), "말띠 (Horse)");
  eq("age.별자리", text(b, "resStar"), "물고기자리 (Pisces)");

  b.isLunar.checked = true;
  fire(b.isLunar, "change");
  b.birthDate.value = "1991-08-02";
  fire(b.birthDate, "input");
  ok("age.음력 입력 처리", text(b, "resMan").indexOf("세") > 0 && text(b, "ageNote").indexOf("음력") >= 0,
    text(b, "resMan") + " / " + text(b, "ageNote"));
})();

/* ===================== 허브 검색 ===================== */
(function () {
  var html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  var dom = loadPage(html, ["js/site.js"]);
  var b = dom.byId;
  b.quickFind.value = "평수";
  fire(b.quickFind, "input");
  ok("hub.검색 필터", b["tool-unit"].hidden === false && b["tool-text"].hidden === true,
    "unit hidden=" + b["tool-unit"].hidden + ", text hidden=" + b["tool-text"].hidden);
  eq("hub.빈 결과 문구", b.toolEmpty.hidden, true);
})();

console.log("스모크 테스트: " + pass + " 통과, " + fail + " 실패 (총 " + (pass + fail) + ")");
if (fail) {
  failures.forEach(function (f) { console.log("  ✗ " + f); });
  process.exit(1);
}
console.log("페이지 스크립트가 모두 정상 동작합니다.");
