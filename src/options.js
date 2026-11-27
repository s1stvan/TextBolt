(async function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const form = $("form");
  const triggerEl = $("trigger");
  const expansionEl = $("expansion");
  const saveBtn = $("save-btn");
  const cancelBtn = $("cancel-edit");
  const limitMsg = $("limit-msg");
  const tbody = $("tbody");
  const emptyEl = $("empty");
  const countEl = $("count");
  const searchEl = $("search");
  const enabledEl = $("enabled");
  const badgeEl = $("badge");
  const maxFreeEl = $("max-free");
  const maxFree2El = $("max-free2");
  const licenseStatusEl = $("license-status");
  const licenseKeyEl = $("license-key");
  const verifyBtn = $("verify-btn");
  const licenseMsgEl = $("license-msg");
  const buyLink = $("buy-link");
  const exportBtn = $("export-btn");
  const importBtn = $("import-btn");
  const importFile = $("import-file");

  let snippets = [];
  let settings = { enabled: true };
  let license = { status: "free" };
  let editingId = null;

  const MAX_FREE = TextBolt.Storage.MAX_FREE_SNIPPETS;
  maxFreeEl.textContent = MAX_FREE;
  maxFree2El.textContent = MAX_FREE;
  buyLink.href = "https://gumroad.com/l/" + TextBolt.License.PRODUCT_PERMALINK;

  function isPro() {
    return license && license.status === "pro";
  }

  async function loadAll() {
    [snippets, settings, license] = await Promise.all([
      TextBolt.Storage.getSnippets(),
      TextBolt.Storage.getSettings(),
      TextBolt.Storage.getLicense()
    ]);
    enabledEl.checked = settings.enabled !== false;
    licenseKeyEl.value = license.key || "";
    renderAll();
  }

  function renderBadge() {
    if (isPro()) {
      badgeEl.textContent = "Pro";
      badgeEl.classList.add("pro");
      licenseStatusEl.innerHTML = 'Jelenleg: <strong>Pro</strong> – korlátlan rövidítés, köszi a támogatást! 🎉';
      exportBtn.disabled = false;
      importBtn.disabled = false;
      exportBtn.title = "";
      importBtn.title = "";
    } else {
      badgeEl.textContent = "Free";
      badgeEl.classList.remove("pro");
      licenseStatusEl.innerHTML =
        'Jelenleg: ingyenes verzió (max. <span id="max-free-inline">' + MAX_FREE + "</span> rövidítés).";
      exportBtn.disabled = true;
      importBtn.disabled = true;
      exportBtn.title = "Pro funkció";
      importBtn.title = "Pro funkció";
    }
  }

  function renderTable() {
    const q = searchEl.value.trim().toLowerCase();
    const filtered = snippets
      .filter((s) => !q || s.trigger.toLowerCase().includes(q) || s.expansion.toLowerCase().includes(q))
      .sort((a, b) => a.trigger.localeCompare(b.trigger));

    tbody.innerHTML = "";
    filtered.forEach((s) => {
      const tr = document.createElement("tr");

      const tdT = document.createElement("td");
      tdT.className = "trigger-cell";
      tdT.textContent = s.trigger;

      const tdE = document.createElement("td");
      tdE.className = "expansion-cell";
      tdE.textContent = s.expansion;

      const tdA = document.createElement("td");
      tdA.className = "actions-cell";
      const editBtn = document.createElement("button");
      editBtn.className = "icon-btn";
      editBtn.textContent = "Szerkesztés";
      editBtn.addEventListener("click", () => startEdit(s));
      const delBtn = document.createElement("button");
      delBtn.className = "icon-btn danger";
      delBtn.textContent = "Törlés";
      delBtn.addEventListener("click", () => removeSnippet(s.id));
      tdA.appendChild(editBtn);
      tdA.appendChild(delBtn);

      tr.appendChild(tdT);
      tr.appendChild(tdE);
      tr.appendChild(tdA);
      tbody.appendChild(tr);
    });

    countEl.textContent = snippets.length;
    emptyEl.hidden = snippets.length !== 0;
  }

  function renderLimit() {
    const atLimit = !isPro() && snippets.length >= MAX_FREE && !editingId;
    limitMsg.hidden = !atLimit;
    if (atLimit) {
      limitMsg.textContent =
        `Elérted az ingyenes verzió ${MAX_FREE} rövidítéses limitjét. Törölj egyet, vagy válts Pro-ra a korlátlan ` +
        "használatért (lásd lent).";
    }
    triggerEl.disabled = atLimit;
    expansionEl.disabled = atLimit;
    saveBtn.disabled = atLimit;
  }

  function renderAll() {
    renderBadge();
    renderTable();
    renderLimit();
  }

  function startEdit(s) {
    editingId = s.id;
    triggerEl.value = s.trigger;
    expansionEl.value = s.expansion;
    saveBtn.textContent = "Mentés";
    cancelBtn.hidden = false;
    triggerEl.focus();
    renderLimit();
  }

  function resetForm() {
    editingId = null;
    form.reset();
    saveBtn.textContent = "Hozzáadás";
    cancelBtn.hidden = true;
    renderLimit();
  }

  cancelBtn.addEventListener("click", resetForm);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const trigger = triggerEl.value.trim();
    const expansion = expansionEl.value;
    if (!TextBolt.Storage.validTrigger(trigger)) {
      alert("A rövidítés legalább 2 karakter legyen, és ne tartalmazzon szóközt.");
      return;
    }
    const dup = snippets.find((s) => s.trigger === trigger && s.id !== editingId);
    if (dup) {
      alert("Már van ilyen rövidítésed: " + trigger);
      return;
    }
    if (editingId) {
      const idx = snippets.findIndex((s) => s.id === editingId);
      if (idx !== -1) snippets[idx] = Object.assign({}, snippets[idx], { trigger, expansion });
    } else {
      if (!isPro() && snippets.length >= MAX_FREE) return;
      snippets.push({ id: TextBolt.Storage.genId(), trigger, expansion, createdAt: Date.now() });
    }
    await TextBolt.Storage.saveSnippets(snippets);
    resetForm();
    renderAll();
  });

  async function removeSnippet(id) {
    const s = snippets.find((x) => x.id === id);
    if (!s) return;
    if (!confirm(`Törlöd ezt a rövidítést: "${s.trigger}"?`)) return;
    snippets = snippets.filter((x) => x.id !== id);
    await TextBolt.Storage.saveSnippets(snippets);
    if (editingId === id) resetForm();
    renderAll();
  }

  searchEl.addEventListener("input", renderTable);

  enabledEl.addEventListener("change", async () => {
    settings.enabled = enabledEl.checked;
    await TextBolt.Storage.saveSettings(settings);
  });

  // ------------------------------------------------------------ licenc
  verifyBtn.addEventListener("click", async () => {
    const key = licenseKeyEl.value.trim();
    verifyBtn.disabled = true;
    verifyBtn.textContent = "Ellenőrzés...";
    licenseMsgEl.hidden = true;
    const result = await TextBolt.License.verify(key);
    await TextBolt.Storage.saveLicense(result);
    license = result;
    verifyBtn.disabled = false;
    verifyBtn.textContent = "Aktiválás";
    if (result.status === "pro") {
      licenseMsgEl.hidden = true;
    } else {
      licenseMsgEl.hidden = false;
      licenseMsgEl.textContent = result.error || "Nem sikerült aktiválni a licenckulcsot.";
    }
    renderAll();
  });

  // ------------------------------------------------------- export/import
  exportBtn.addEventListener("click", () => {
    if (!isPro()) return;
    const payload = { version: 1, exportedAt: new Date().toISOString(), snippets };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "textbolt-snippets.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  importBtn.addEventListener("click", () => {
    if (!isPro()) return;
    importFile.click();
  });

  importFile.addEventListener("change", async () => {
    const file = importFile.files[0];
    importFile.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const incoming = Array.isArray(data) ? data : data.snippets;
      if (!Array.isArray(incoming)) throw new Error("bad format");
      const clean = incoming
        .filter((s) => s && TextBolt.Storage.validTrigger(s.trigger) && typeof s.expansion === "string")
        .map((s) => ({
          id: TextBolt.Storage.genId(),
          trigger: s.trigger,
          expansion: s.expansion,
          createdAt: Date.now()
        }));
      const byTrigger = new Map(snippets.map((s) => [s.trigger, s]));
      let added = 0;
      clean.forEach((s) => {
        if (!byTrigger.has(s.trigger)) {
          byTrigger.set(s.trigger, s);
          added++;
        }
      });
      snippets = Array.from(byTrigger.values());
      await TextBolt.Storage.saveSnippets(snippets);
      renderAll();
      alert(`${added} új rövidítés importálva (a duplikált rövidítéseket kihagytuk).`);
    } catch (e) {
      alert("Nem sikerült beolvasni a fájlt – érvényes TextBolt JSON exportot válassz.");
    }
  });

  await loadAll();
})();
