/*! 데일리툴킷 — 글자수/바이트 계산 로직 (MIT) */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else {
    root.DUK = root.DUK || {};
    root.DUK.text = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /** 공백(스페이스·탭·줄바꿈 등)을 제외한 글자 수 (코드 포인트 기준) */
  function countNonSpace(text) {
    var chars = Array.from(String(text == null ? "" : text));
    var n = 0;
    for (var i = 0; i < chars.length; i++) {
      if (!/\s/.test(chars[i])) n++;
    }
    return n;
  }

  /** 공백을 포함한 글자 수 (코드 포인트 기준) */
  function countChars(text) {
    return Array.from(String(text == null ? "" : text)).length;
  }

  /** 공백으로 구분한 단어 수 */
  function countWords(text) {
    var t = String(text == null ? "" : text).trim();
    if (!t) return 0;
    return t.split(/\s+/).length;
  }

  /** 줄 수 (빈 입력은 0, 마지막 줄바꿈 뒤 빈 줄 포함) */
  function countLines(text) {
    var t = String(text == null ? "" : text);
    if (!t.length) return 0;
    return t.split(/\r\n|\r|\n/).length;
  }

  /** 줄바꿈 문자 수 */
  function countBreaks(text) {
    var m = String(text == null ? "" : text).match(/\r\n|\r|\n/g);
    return m ? m.length : 0;
  }

  /** UTF-8 바이트 수 */
  function utf8Bytes(text) {
    var t = String(text == null ? "" : text);
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(t).length;
    }
    // 폴백: 코드 포인트별 계산
    var total = 0;
    Array.from(t).forEach(function (ch) {
      var cp = ch.codePointAt(0);
      if (cp <= 0x7f) total += 1;
      else if (cp <= 0x7ff) total += 2;
      else if (cp <= 0xffff) total += 3;
      else total += 4;
    });
    return total;
  }

  /**
   * EUC-KR(CP949) 계열 바이트 수.
   * ASCII는 1바이트, 그 외 문자는 2바이트로 계산한다.
   * eol 옵션이 "crlf"이면 줄바꿈마다 1바이트를 더한다(윈도우 기준).
   */
  function legacyBytes(text, eol) {
    var t = String(text == null ? "" : text);
    var total = 0;
    Array.from(t).forEach(function (ch) {
      total += ch.codePointAt(0) <= 0x7f ? 1 : 2;
    });
    if (eol === "crlf") total += countBreaks(t);
    return total;
  }

  /** 원고지 매수 (기본 200자 원고지, 올림) */
  function manuscriptSheets(charCount, perSheet) {
    var per = perSheet || 200;
    var n = Number(charCount) || 0;
    if (n <= 0) return 0;
    return Math.ceil(n / per);
  }

  /** 읽는 데 걸리는 대략적인 시간(분). 한국어 기준 분당 500자 가정 */
  function readingMinutes(charCount) {
    var n = Number(charCount) || 0;
    if (n <= 0) return 0;
    return Math.ceil(n / 500);
  }

  /** 입력 텍스트 종합 요약 */
  function summarize(text, options) {
    var opts = options || {};
    var eol = opts.eol === "crlf" ? "crlf" : "lf";
    var withSpace = countChars(text);
    var withoutSpace = countNonSpace(text);
    return {
      charsWithSpace: withSpace,
      charsWithoutSpace: withoutSpace,
      words: countWords(text),
      lines: countLines(text),
      breaks: countBreaks(text),
      utf8: utf8Bytes(text),
      legacy: legacyBytes(text, eol),
      sheets: manuscriptSheets(withoutSpace, 200),
      minutes: readingMinutes(withSpace)
    };
  }

  /**
   * 제한 기준 대비 진행률. limit이 0이면 0.
   * 반환: { used, limit, remain, percent, over }
   */
  function limitStatus(used, limit) {
    var lim = Number(limit) || 0;
    var u = Number(used) || 0;
    if (lim <= 0) return { used: u, limit: lim, remain: 0, percent: 0, over: false };
    var percent = (u / lim) * 100;
    return {
      used: u,
      limit: lim,
      remain: Math.max(0, lim - u),
      percent: percent,
      over: u > lim
    };
  }

  return {
    countNonSpace: countNonSpace,
    countChars: countChars,
    countWords: countWords,
    countLines: countLines,
    countBreaks: countBreaks,
    utf8Bytes: utf8Bytes,
    legacyBytes: legacyBytes,
    manuscriptSheets: manuscriptSheets,
    readingMinutes: readingMinutes,
    summarize: summarize,
    limitStatus: limitStatus
  };
});
