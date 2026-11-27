/*
 * Shared storage layer. Loaded as a classic (non-module) script so the same
 * file works via <script src="..."> in the popup/options pages AND via
 * importScripts() inside the background service worker.
 *
 * Everything is namespaced under self.TextBolt.Storage so it never collides
 * with page globals.
 */
(function () {
  "use strict";

  var MAX_FREE_SNIPPETS = 15;
  var KEYS = { SNIPPETS: "tb_snippets", SETTINGS: "tb_settings", LICENSE: "tb_license" };

  function get(keys) {
    return new Promise(function (resolve) {
      chrome.storage.sync.get(keys, resolve);
    });
  }

  function set(obj) {
    return new Promise(function (resolve) {
      chrome.storage.sync.set(obj, resolve);
    });
  }

  function genId() {
    return "sn_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  function defaultSnippets() {
    var now = Date.now();
    return [
      { id: genId(), trigger: ";addr", expansion: "123 Example Street, Budapest", createdAt: now },
      { id: genId(), trigger: ";email", expansion: "name@example.com", createdAt: now },
      { id: genId(), trigger: ";sig", expansion: "Best regards,\nYour Name", createdAt: now },
      { id: genId(), trigger: ";td", expansion: "{date}", createdAt: now }
    ];
  }

  async function getSnippets() {
    var res = await get([KEYS.SNIPPETS]);
    return res[KEYS.SNIPPETS] || [];
  }

  async function saveSnippets(list) {
    var obj = {};
    obj[KEYS.SNIPPETS] = list;
    await set(obj);
  }

  async function getSettings() {
    var res = await get([KEYS.SETTINGS]);
    return Object.assign({ enabled: true }, res[KEYS.SETTINGS] || {});
  }

  async function saveSettings(s) {
    var obj = {};
    obj[KEYS.SETTINGS] = s;
    await set(obj);
  }

  async function getLicense() {
    var res = await get([KEYS.LICENSE]);
    return res[KEYS.LICENSE] || { status: "free" };
  }

  async function saveLicense(l) {
    var obj = {};
    obj[KEYS.LICENSE] = l;
    await set(obj);
  }

  async function isPro() {
    var l = await getLicense();
    return !!(l && l.status === "pro");
  }

  async function canAddMore() {
    var snippets = await getSnippets();
    var pro = await isPro();
    return pro || snippets.length < MAX_FREE_SNIPPETS;
  }

  function validTrigger(t) {
    return typeof t === "string" && t.trim().length >= 2 && !/\s/.test(t);
  }

  var G = typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : globalThis;
  G.TextBolt = G.TextBolt || {};
  G.TextBolt.Storage = {
    MAX_FREE_SNIPPETS: MAX_FREE_SNIPPETS,
    genId: genId,
    defaultSnippets: defaultSnippets,
    getSnippets: getSnippets,
    saveSnippets: saveSnippets,
    getSettings: getSettings,
    saveSettings: saveSettings,
    getLicense: getLicense,
    saveLicense: saveLicense,
    isPro: isPro,
    canAddMore: canAddMore,
    validTrigger: validTrigger
  };
})();
