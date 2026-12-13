/*! 데일리툴킷 — 글자수·바이트 계산기 페이지 로직 */
(function () {
  "use strict";
  var DUK = window.DUK;
  var U = DUK.ui;
  var T = DUK.text;

  var SAMPLE = "안녕하세요. 데일리툴킷 글자수 계산기입니다.\n" +
    "자기소개서, 보고서, 문자 메시지를 보내기 전에 글자수와 바이트를 확인해 보세요.\n" +
    "한글은 UTF-8에서 3바이트, EUC-KR에서 2바이트로 계산됩니다.";

  var PRESETS = {
    none: null,
    cover: { type: "chars", limit: 1000, label: "자기소개서 1,000자" },
    blog: { type: "chars", limit: 2000, label: "블로그 2,000자" },
    report: { type: "chars", limit: 500, label: "보고서 500자" },
    x: { type: "chars", limit: 280, label: "X(트위터) 280자" },
    sms: { type: "bytes", limit: 90, label: "SMS 90바이트(EUC-KR)" },
    lms: { type: "bytes", limit: 2000, label: "LMS 2,000바이트(EUC-KR)" }
  };

  function init() {
    var input = U.byId("textInput");
    if (!input) return;

    var eolSelect = U.byId("eolSelect");
    var limitSelect = U.byId("limitSelect");
    var meterBar = U.byId("meterBar");
    var meterWrap = U.byId("meterWrap");
    var meterText = U.byId("meterText");
    var limitHint = U.byId("limitHint");

    function render() {
      var eol = eolSelect && eolSelect.value === "crlf" ? "crlf" : "lf";
      var s = T.summarize(input.value, { eol: eol });

      set("resChars", U.fmt(s.charsWithSpace));
      set("resNoSpace", U.fmt(s.charsWithoutSpace));
      set("resWords", U.fmt(s.words));
      set("resLines", U.fmt(s.lines));
      set("resBreaks", U.fmt(s.breaks));
      set("resUtf8", U.fmt(s.utf8) + " B");
      set("resLegacy", U.fmt(s.legacy) + " B");
      set("resSheets", U.fmt(s.sheets) + "매");
      set("resMinutes", s.minutes ? "약 " + s.minutes + "분" : "0분");

      var preset = limitSelect ? PRESETS[limitSelect.value] : null;
      if (!preset || !meterBar || !meterWrap) {
        if (meterWrap) meterWrap.hidden = true;
        if (limitHint) limitHint.textContent = "제한을 고르면 진행률이 표시됩니다.";
        return;
      }

      var used = preset.type === "chars" ? s.charsWithSpace : s.legacy;
      var st = T.limitStatus(used, preset.limit);
      meterWrap.hidden = false;
      meterBar.style.width = Math.min(100, st.percent) + "%";
      meterBar.parentNode.classList.toggle("is-over", st.over);

      if (st.over) {
        meterText.textContent = preset.label + " 기준 " + U.fmt(used - st.limit) + (preset.type === "bytes" ? "바이트" : "자") + " 초과";
        limitHint.textContent = "기준을 넘었습니다. 문장을 줄이거나 줄바꿈을 정리해 보세요.";
      } else {
        meterText.textContent = preset.label + " · " + U.fmt(used) + " / " + U.fmt(st.limit) +
          " (" + (Math.round(st.percent * 10) / 10) + "%) · " + U.fmt(st.remain) +
          (preset.type === "bytes" ? "바이트" : "자") + " 남음";
        limitHint.textContent = preset.type === "bytes"
          ? "EUC-KR 기준으로 계산했습니다. UTF-8 기준은 아래 표를 확인하세요."
          : "공백을 포함한 글자수 기준입니다.";
      }
    }

    function set(id, text) {
      var el = U.byId(id);
      if (el) el.textContent = text;
    }

    U.live(input.closest("form") || input, render);
    if (eolSelect) eolSelect.addEventListener("change", render);
    if (limitSelect) limitSelect.addEventListener("change", render);

    var btnSample = U.byId("btnSample");
    if (btnSample) {
      btnSample.addEventListener("click", function () {
        input.value = SAMPLE;
        input.focus();
        render();
      });
    }

    var btnClear = U.byId("btnClear");
    if (btnClear) {
      btnClear.addEventListener("click", function () {
        input.value = "";
        input.focus();
        render();
      });
    }

    var btnCopy = U.byId("btnCopy");
    if (btnCopy) {
      btnCopy.addEventListener("click", function () {
        if (!input.value) {
          U.toast("복사할 내용이 없습니다.");
          return;
        }
        U.copyText(input.value).then(function (ok) {
          U.toast(ok ? "입력한 글을 복사했습니다." : "복사에 실패했습니다.");
        });
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
