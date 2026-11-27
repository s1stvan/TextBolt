(async function () {
  "use strict";

  const listEl = document.getElementById("list");
  const countEl = document.getElementById("count");
  const badgeEl = document.getElementById("badge");
  const enabledEl = document.getElementById("enabled");
  const upgradeEl = document.getElementById("upgrade");

  const [snippets, settings, pro] = await Promise.all([
    TextBolt.Storage.getSnippets(),
    TextBolt.Storage.getSettings(),
    TextBolt.Storage.isPro()
  ]);

  enabledEl.checked = settings.enabled !== false;
  if (pro) {
    badgeEl.textContent = "Pro";
    badgeEl.classList.add("pro");
    upgradeEl.style.display = "none";
  } else {
    upgradeEl.href = "https://gumroad.com/l/" + (TextBolt.License ? TextBolt.License.PRODUCT_PERMALINK : "textbolt-pro");
  }

  function render() {
    listEl.innerHTML = "";
    if (!snippets.length) {
      listEl.innerHTML = '<div class="empty">Még nincs egyetlen rövidítésed sem.</div>';
    }
    snippets
      .slice()
      .sort((a, b) => a.trigger.localeCompare(b.trigger))
      .forEach((s) => {
        const row = document.createElement("div");
        row.className = "row";
        const t = document.createElement("span");
        t.className = "trigger";
        t.textContent = s.trigger;
        const e = document.createElement("span");
        e.className = "expansion";
        e.textContent = s.expansion.replace(/\n/g, " ");
        row.appendChild(t);
        row.appendChild(e);
        listEl.appendChild(row);
      });
    const max = pro ? "∞" : TextBolt.Storage.MAX_FREE_SNIPPETS;
    countEl.textContent = `${snippets.length} / ${max} rövidítés`;
  }
  render();

  enabledEl.addEventListener("change", async () => {
    settings.enabled = enabledEl.checked;
    await TextBolt.Storage.saveSettings(settings);
  });

  document.getElementById("manage").addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
  });
})();
