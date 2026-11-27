/* Background service worker (classic, not a module — uses importScripts). */
importScripts("lib/snippets.js", "lib/license.js");

const ALARM_NAME = "tb-reverify-license";

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === "install") {
    const snippets = await TextBolt.Storage.getSnippets();
    if (!snippets.length) {
      await TextBolt.Storage.saveSnippets(TextBolt.Storage.defaultSnippets());
    }
    const settings = await TextBolt.Storage.getSettings();
    await TextBolt.Storage.saveSettings(settings);
  }
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: 60 * 24 * 7 }); // weekly re-check
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== ALARM_NAME) return;
  const lic = await TextBolt.Storage.getLicense();
  if (lic && lic.key) {
    const result = await TextBolt.License.verify(lic.key);
    if (result.status !== "error") {
      await TextBolt.Storage.saveLicense(result);
    }
  }
});
