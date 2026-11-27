/*
 * Expands {date}, {time}, {datetime}, {clipboard} and (Pro only) {cursor}
 * inside a snippet's raw expansion text. Used by the content script, so it
 * must stay a plain, dependency-free, classic script.
 */
(function () {
  "use strict";

  async function expand(raw, opts) {
    opts = opts || {};
    var text = raw;
    var now = new Date();

    text = text.replace(/\{date\}/gi, now.toLocaleDateString());
    text = text.replace(/\{time\}/gi, now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    text = text.replace(/\{datetime\}/gi, now.toLocaleString());

    if (/\{clipboard\}/i.test(text)) {
      var clip = "";
      try {
        clip = await navigator.clipboard.readText();
      } catch (e) {
        clip = ""; // no permission / empty clipboard / insecure context – fail quietly
      }
      text = text.replace(/\{clipboard\}/gi, clip);
    }

    var cursorOffset = null;
    if (opts.isPro) {
      var idx = text.search(/\{cursor\}/i);
      if (idx !== -1) {
        text = text.slice(0, idx) + text.slice(idx + 8);
        cursorOffset = idx;
      }
    } else {
      text = text.replace(/\{cursor\}/gi, "");
    }

    return { text: text, cursorOffset: cursorOffset };
  }

  var G = typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : globalThis;
  G.TextBoltPlaceholders = { expand: expand };
})();
