/*
 * Watches typing in any text field / contenteditable element on the page.
 * When you type one of your shortcuts followed by space/enter/tab, it swaps
 * the shortcut for the full snippet text using document.execCommand so the
 * edit is undoable (Ctrl+Z) and plays nicely with most web apps.
 *
 * Known limitation: editors that render their own text layer instead of a
 * real <input>/<textarea>/contenteditable (e.g. Google Docs' canvas editor)
 * can't be reached by any extension, including this one.
 */
(function () {
  "use strict";

  var DELIMS = new Set([" ", "\t", "\n"]);
  var MAX_WORD_LEN = 40;

  var triggerMap = new Map();
  var settings = { enabled: true };
  var isPro = false;
  var isExpanding = false;

  function isBoundaryChar(ch) {
    return ch === undefined || DELIMS.has(ch);
  }

  function loadData() {
    chrome.storage.sync.get(["tb_snippets", "tb_settings", "tb_license"], function (res) {
      var list = res.tb_snippets || [];
      triggerMap = new Map(
        list.filter(function (s) {
          return s.trigger && s.expansion;
        }).map(function (s) {
          return [s.trigger, s.expansion];
        })
      );
      settings = Object.assign({ enabled: true }, res.tb_settings || {});
      isPro = !!(res.tb_license && res.tb_license.status === "pro");
    });
  }
  loadData();

  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area === "sync") loadData();
  });

  function isTextInput(el) {
    if (!el) return false;
    var tag = el.tagName;
    if (tag === "TEXTAREA") return true;
    if (tag === "INPUT") {
      var t = (el.type || "text").toLowerCase();
      return ["text", "search", "email", "url", "tel"].indexOf(t) !== -1;
    }
    return el.isContentEditable === true;
  }

  function findWordBefore(str, pos) {
    // pos = index of the delimiter; returns [wordStart, wordEnd]
    var wordEnd = pos;
    var wordStart = wordEnd;
    var steps = 0;
    while (wordStart > 0 && !isBoundaryChar(str[wordStart - 1]) && steps < MAX_WORD_LEN) {
      wordStart--;
      steps++;
    }
    return [wordStart, wordEnd];
  }

  async function tryExpandInput(el) {
    var pos = el.selectionStart;
    if (pos == null || pos < 1) return;
    var value = el.value;
    var delim = value[pos - 1];
    var range = findWordBefore(value, pos - 1);
    var word = value.slice(range[0], range[1]);
    if (!word || !triggerMap.has(word)) return;

    var raw = triggerMap.get(word);
    var result = await self.TextBoltPlaceholders.expand(raw, { isPro: isPro });

    el.focus();
    el.setSelectionRange(range[0], pos);
    isExpanding = true;
    var ok = document.execCommand("insertText", false, result.text + delim);
    isExpanding = false;
    if (!ok && typeof el.setRangeText === "function") {
      el.setRangeText(result.text + delim, range[0], pos, "end");
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (isPro && result.cursorOffset != null) {
      var newPos = range[0] + result.cursorOffset;
      el.setSelectionRange(newPos, newPos);
    }
  }

  async function tryExpandContentEditable() {
    var sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !sel.isCollapsed) return;
    var liveRange = sel.getRangeAt(0);
    var node = liveRange.startContainer;
    if (node.nodeType !== Node.TEXT_NODE) return;
    var text = node.textContent;
    var pos = liveRange.startOffset;
    if (pos < 1) return;
    var delim = text[pos - 1];
    var wr = findWordBefore(text, pos - 1);
    var word = text.slice(wr[0], wr[1]);
    if (!word || !triggerMap.has(word)) return;

    var raw = triggerMap.get(word);
    var result = await self.TextBoltPlaceholders.expand(raw, { isPro: isPro });

    var r = document.createRange();
    r.setStart(node, wr[0]);
    r.setEnd(node, pos);
    sel.removeAllRanges();
    sel.addRange(r);
    isExpanding = true;
    document.execCommand("insertText", false, result.text + delim);
    isExpanding = false;

    if (isPro && result.cursorOffset != null) {
      try {
        var sel2 = window.getSelection();
        if (sel2 && sel2.rangeCount) {
          var r2 = sel2.getRangeAt(0);
          var back = result.text.length - result.cursorOffset + 1; // +1 for the delimiter
          if (r2.startContainer.nodeType === Node.TEXT_NODE) {
            var newOff = Math.max(0, r2.startOffset - back);
            r2.setStart(r2.startContainer, newOff);
            r2.setEnd(r2.startContainer, newOff);
            sel2.removeAllRanges();
            sel2.addRange(r2);
          }
        }
      } catch (e) {
        /* best-effort only */
      }
    }
  }

  function handleInput(e) {
    if (isExpanding || !settings.enabled) return;
    var el = e.target;
    if (!isTextInput(el)) return;
    if (e.inputType && e.inputType.indexOf("delete") === 0) return;
    var data = e.data;
    if (!data) return;
    var lastChar = data[data.length - 1];
    if (!DELIMS.has(lastChar)) return;

    if (el.isContentEditable) {
      tryExpandContentEditable().catch(function () {});
    } else {
      tryExpandInput(el).catch(function () {});
    }
  }

  document.addEventListener("input", handleInput, true);
})();
