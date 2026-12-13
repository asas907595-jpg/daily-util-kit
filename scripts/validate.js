#!/usr/bin/env node
/**
 * 데일리툴킷 — 정적 사이트 구조 검증
 *  - 필수 파일(.nojekyll, ads.txt, robots.txt, sitemap.xml)
 *  - 모든 HTML: 메타/애드앳센스/상대경로/중복 id/폼 라벨/내부 앵커
 *  - 페이지 스크립트가 참조하는 id가 실제 HTML에 존재하는지(이벤트 바인딩)
 *  - sitemap과 실제 파일 일치
 * 실행: node scripts/validate.js
 */
"use strict";

var fs = require("fs");
var path = require("path");

var ROOT = path.join(__dirname, "..");
var BASE = "https://asas907595-jpg.github.io/daily-util-kit";
var ADS = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2724184968728867" crossorigin="anonymous"></script>';
var ADS_RE = /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-2724184968728867/;

var errors = [];
var warnings = [];
var checks = 0;

function check(cond, message) {
  checks++;
  if (!cond) errors.push(message);
}
function warn(cond, message) {
  if (!cond) warnings.push(message);
}

function rel(p) { return path.relative(ROOT, p).replace(/\\/g, "/"); }
function read(p) { return fs.readFileSync(p, "utf8"); }
function exists(p) { return fs.existsSync(p); }

function walk(dir, out) {
  out = out || [];
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (d) {
    if (d.name === ".git" || d.name === "node_modules") return;
    var full = path.join(dir, d.name);
    if (d.isDirectory()) walk(full, out);
    else out.push(full);
  });
  return out;
}

var files = walk(ROOT);
var htmlFiles = files.filter(function (f) { return f.endsWith(".html"); });
var relHtml = htmlFiles.map(rel).sort();

/* ---------- 1. 필수 파일 ---------- */
check(exists(path.join(ROOT, ".nojekyll")), ".nojekyll 파일이 없습니다.");
check(exists(path.join(ROOT, "ads.txt")), "ads.txt 파일이 없습니다.");
check(exists(path.join(ROOT, "robots.txt")), "robots.txt 파일이 없습니다.");
check(exists(path.join(ROOT, "sitemap.xml")), "sitemap.xml 파일이 없습니다.");
check(exists(path.join(ROOT, "404.html")), "404.html 파일이 없습니다.");
check(exists(path.join(ROOT, "index.html")), "index.html 파일이 없습니다.");
check(exists(path.join(ROOT, "css/style.css")), "css/style.css 파일이 없습니다.");
check(exists(path.join(ROOT, "js/site.js")), "js/site.js 파일이 없습니다.");

var adsTxt = read(path.join(ROOT, "ads.txt")).trim();
check(adsTxt === "google.com, pub-2724184968728867, DIRECT, f08c47fec0942fa0",
  "ads.txt 내용이 계약 문자열과 다릅니다: " + JSON.stringify(adsTxt));

var robots = read(path.join(ROOT, "robots.txt"));
check(/User-agent:\s*\*/i.test(robots), "robots.txt에 User-agent가 없습니다.");
check(robots.indexOf(BASE + "/sitemap.xml") >= 0, "robots.txt에 sitemap 주소가 없습니다.");

/* ---------- 2. HTML 검사 ---------- */
var titles = {};
var descriptions = {};

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

htmlFiles.forEach(function (file) {
  var relPath = rel(file);
  var html = read(file);
  var dir = path.dirname(file);

  check(/^<!DOCTYPE html>/i.test(html.trim()), relPath + ": DOCTYPE이 없습니다.");
  check(/<html[^>]+lang="ko"/.test(html), relPath + ": html lang=\"ko\"가 없습니다.");
  check(/<meta charset="utf-8">/i.test(html), relPath + ": charset 메타가 없습니다.");
  check(/name="viewport"[^>]*width=device-width/.test(html), relPath + ": viewport 메타가 없습니다.");

  var title = (html.match(/<title>([\s\S]*?)<\/title>/) || [])[1];
  check(!!title, relPath + ": title이 없습니다.");
  if (title) {
    check(title.trim().length >= 12 && title.trim().length <= 80,
      relPath + ": title 길이가 적절하지 않습니다(" + title.trim().length + "자)");
    if (titles[title]) errors.push(relPath + ": title이 " + titles[title] + "와 중복됩니다.");
    titles[title] = relPath;
  }

  var desc = (html.match(/<meta name="description" content="([^"]*)">/) || [])[1];
  check(!!desc, relPath + ": meta description이 없습니다.");
  if (desc) {
    check(desc.length >= 60 && desc.length <= 200,
      relPath + ": description 길이(" + desc.length + "자)가 권장 범위를 벗어났습니다.");
    if (descriptions[desc]) errors.push(relPath + ": description이 " + descriptions[desc] + "와 중복됩니다.");
    descriptions[desc] = relPath;
  }

  check(/<link rel="canonical" href="https:\/\/asas907595-jpg\.github\.io\/daily-util-kit\//.test(html),
    relPath + ": canonical이 기준 URL과 다릅니다.");
  check(/<main id="main"/.test(html), relPath + ": main#main이 없습니다.");
  check(/class="site-head"/.test(html), relPath + ": 헤더가 없습니다.");
  check(/class="site-foot"/.test(html), relPath + ": 푸터가 없습니다.");

  if (relPath !== "404.html") {
    check(ADS_RE.test(html), relPath + ": 애드센스 스크립트가 없습니다.");
    check(/<meta name="google-adsense-account" content="ca-pub-2724184968728867">/.test(html),
      relPath + ": 애드센스 계정 메타가 없습니다.");
    check(html.indexOf("adsbygoogle.js") === html.lastIndexOf("adsbygoogle.js") ||
      (html.match(/adsbygoogle\.js/g) || []).length === 1,
      relPath + ": 애드센스 스크립트가 중복되었습니다.");
  } else {
    check(!ADS_RE.test(html), "404.html에는 애드센스 스크립트를 넣지 않습니다.");
  }

  // 내부 정책 링크
  if (relPath !== "404.html") {
    var prefix = relPath.indexOf("/") >= 0 ? "../" : "./";
    ["about.html", "privacy.html", "terms.html", "contact.html"].forEach(function (p) {
      check(html.indexOf(prefix + p) >= 0, relPath + ": " + prefix + p + " 링크가 없습니다.");
    });
  }

  // 중복 id
  var ids = {};
  var idRe = /\sid="([^"]+)"/g, m;
  while ((m = idRe.exec(html))) {
    if (ids[m[1]]) errors.push(relPath + ": id \"" + m[1] + "\"가 중복됩니다.");
    ids[m[1]] = true;
  }

  // 상대경로/링크 검사
  var attrRe = /\s(href|src)="([^"]*)"/g;
  while ((m = attrRe.exec(html))) {
    var kind = m[1], url = m[2];
    if (!url) continue;
    if (/^(https?:|mailto:|tel:|data:|javascript:)/i.test(url)) continue;
    if (url.startsWith("#")) {
      if (url.length > 1 && !ids[url.slice(1)]) {
        errors.push(relPath + ": 앵커 " + url + "의 대상 id가 없습니다.");
      }
      continue;
    }
    if (url.startsWith("/")) {
      if (relPath === "404.html" && url.indexOf("/daily-util-kit/") === 0) continue;
      errors.push(relPath + ": 루트 절대경로 " + url + " (상대경로로 바꿔야 합니다)");
      continue;
    }
    var clean = url.split("#")[0].split("?")[0];
    if (!clean) continue;
    var target = path.resolve(dir, clean);
    if (!exists(target)) {
      errors.push(relPath + ": " + kind + " 대상이 없습니다 → " + url);
    }
  }

  // 폼 컨트롤 라벨
  var controlRe = /<(input|select|textarea)\b([^>]*)>/g;
  while ((m = controlRe.exec(html))) {
    var tag = m[1], attrs = m[2];
    var type = (attrs.match(/type="([^"]+)"/) || [])[1] || "";
    if (tag === "input" && /^(hidden|submit|button|reset)$/.test(type)) continue;
    var id = (attrs.match(/\sid="([^"]+)"/) || [])[1];
    check(!!id, relPath + ": " + tag + "에 id가 없습니다 (" + attrs.trim().slice(0, 60) + ")");
    if (!id) continue;
    var hasLabel = html.indexOf('for="' + id + '"') >= 0;
    var hasAria = new RegExp('(aria-label|aria-labelledby)="[^"]*"').test(attrs);
    check(hasLabel || hasAria, relPath + ": " + id + " 컨트롤에 라벨이 없습니다.");
  }

  // aria-controls / label for 대상 id
  var acRe = /(?:aria-controls|for)="([^"]+)"/g;
  while ((m = acRe.exec(html))) {
    if (!ids[m[1]]) errors.push(relPath + ": " + m[1] + " id가 없습니다(aria-controls/for).");
  }

  // 이미지 대체 텍스트
  var imgRe = /<img\b([^>]*)>/g;
  while ((m = imgRe.exec(html))) {
    check(/\salt="[^"]*"/.test(m[1]), relPath + ": img에 alt가 없습니다.");
  }

  // 페이지 스크립트가 참조하는 id
  var scriptRe = /<script[^>]+src="([^"]+)"/g;
  while ((m = scriptRe.exec(html))) {
    var src = m[1];
    if (/^https?:/.test(src)) continue;
    var jsPath = path.resolve(dir, src.split("?")[0]);
    if (!exists(jsPath)) continue; // 위 링크 검사에서 이미 오류
    if (rel(jsPath).indexOf("js/tools/") !== 0) continue;
    var js = read(jsPath);
    var refRe = /(?:byId|\$\(\s*["']#)\(\s*["']([A-Za-z0-9_-]+)["']\s*\)?/g;
    // byId("x") 와 $("#x") 모두 수집
    var byIdRe = /byId\(\s*["']([A-Za-z0-9_-]+)["']\s*\)/g;
    var dollarRe = /\$\(\s*["']#([A-Za-z0-9_-]+)["']\s*\)/g;
    var needed = [], n;
    while ((n = byIdRe.exec(js))) needed.push(n[1]);
    while ((n = dollarRe.exec(js))) needed.push(n[1]);
    needed.forEach(function (idn) {
      check(!!ids[idn], relPath + ": 스크립트 " + rel(src) + "가 참조하는 #" + idn + "가 HTML에 없습니다.");
    });
  }

  // 404가 아닌 페이지는 본문 텍스트 최소량
  var text = stripTags(html);
  if (relPath.indexOf("guides/") === 0 && relPath !== "guides/index.html") {
    var noSpace = text.replace(/\s/g, "").length;
    check(text.length >= 3500, relPath + ": 본문이 3,500자 미만입니다(" + text.length + "자, 공백제외 " + noSpace + ")");
    check(noSpace >= 3000, relPath + ": 공백 제외 본문이 3,000자 미만입니다(" + noSpace + ")");
    check(/<h2/.test(html), relPath + ": h2 소제목이 없습니다.");
    check(/faq|자주 묻는 질문/i.test(html), relPath + ": FAQ 섹션이 없습니다.");
  } else if (relPath.indexOf("tools/") === 0) {
    check(text.length >= 1200, relPath + ": 도구 페이지 설명이 1,200자 미만입니다(" + text.length + ")");
    check(/application\/ld\+json/.test(html), relPath + ": 구조화 데이터(JSON-LD)가 없습니다.");
  }

  // 상대경로 CSS
  var cssMatch = html.match(/<link rel="stylesheet" href="([^"]+)"/);
  check(!!cssMatch, relPath + ": CSS 링크가 없습니다.");
  if (cssMatch) {
    var cssPath = path.resolve(dir, cssMatch[1]);
    check(exists(cssPath), relPath + ": CSS 경로가 잘못되었습니다 → " + cssMatch[1]);
  }
});

/* ---------- 3. 페이지 구성 ---------- */
var must = [
  "index.html", "about.html", "privacy.html", "terms.html", "contact.html", "404.html",
  "tools/text-count.html", "tools/dday.html", "tools/percent.html",
  "tools/unit-convert.html", "tools/leave-days.html", "tools/age.html",
  "guides/index.html",
  "guides/text-byte-count.html", "guides/unit-price-comparison.html",
  "guides/apartment-area-pyeong.html", "guides/annual-leave-calculation.html",
  "guides/lunar-birthday-memorial.html", "guides/legal-age-2023.html"
];
must.forEach(function (p) {
  check(relHtml.indexOf(p) >= 0, "필수 페이지가 없습니다: " + p);
});
check(relHtml.length >= 15, "HTML 페이지가 15개 미만입니다(" + relHtml.length + ")");

/* ---------- 4. sitemap ---------- */
var sitemap = read(path.join(ROOT, "sitemap.xml"));
var locs = [];
var locRe = /<loc>([^<]+)<\/loc>/g, lm;
while ((lm = locRe.exec(sitemap))) locs.push(lm[1].trim());
check(locs.length >= 15, "sitemap URL이 15개 미만입니다(" + locs.length + ").");

locs.forEach(function (loc) {
  check(loc.indexOf(BASE + "/") === 0, "sitemap URL이 기준 경로가 아닙니다: " + loc);
  var relUrl = loc.replace(BASE + "/", "");
  var target = path.join(ROOT, relUrl || "index.html");
  check(exists(target), "sitemap URL의 파일이 없습니다: " + loc);
});

relHtml.forEach(function (p) {
  if (p === "404.html") return;
  var url = BASE + "/" + p;
  check(locs.indexOf(url) >= 0, "sitemap에 빠진 페이지가 있습니다: " + p);
});

/* ---------- 5. 중복 콘텐츠/링크 위생 ---------- */
files.filter(function (f) { return /\.(html|css|js)$/.test(f); }).forEach(function (f) {
  var body = read(f);
  if (f.endsWith(".html")) {
    check(!/(?:href|src)="http:\/\//.test(body), rel(f) + ": http:// 링크가 있습니다.");
  }
});

/* ---------- 결과 ---------- */
console.log("검사 항목: " + checks + "개 · HTML 페이지: " + relHtml.length + "개");
if (warnings.length) {
  console.log("\n경고 " + warnings.length + "건");
  warnings.slice(0, 20).forEach(function (w) { console.log("  ! " + w); });
}
if (errors.length) {
  console.log("\n오류 " + errors.length + "건");
  errors.slice(0, 60).forEach(function (e) { console.log("  ✗ " + e); });
  process.exit(1);
}
console.log("모든 구조 검증을 통과했습니다.");
