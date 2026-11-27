# TextBolt – Text Expander & Snippets (Chrome extension)

Type a short shortcut like `;addr` anywhere on the web — in Gmail, a form, a
chat box, a CMS — hit space, and it instantly expands into the full text you
defined. No server, no account, no tracking: everything lives in your
browser's own sync storage.

- **Free**: up to 15 snippets, `{date}` `{time}` `{datetime}` `{clipboard}` placeholders.
- **Pro** (one-time purchase, unlocked with a license key): unlimited snippets,
  the `{cursor}` placeholder (places your cursor exactly where you want after
  expanding), and JSON export/import for backups.

This repo is the full source — free to clone, read, modify, and self-host.
Selling "Pro" is optional; see [Selling Pro](#selling-pro-optional) if you
want to monetize your own fork.

## Features

- Works in `<input>`, `<textarea>` and `contenteditable` fields (Gmail, most
  web apps, CMS editors, social media composers, etc.).
- Expansion is done with `document.execCommand("insertText", …)`, so it's a
  real, undoable edit (Ctrl+Z works) and plays nicely with most frameworks.
- All data stored in `chrome.storage.sync` — syncs across your own signed-in
  Chrome instances, never leaves Google's sync infrastructure, and is never
  sent to us (there is no "us" — there's no backend at all).
- Toggle on/off from the popup without disabling the whole extension.

### Known limitations

- Editors that draw their own text layer on a `<canvas>` instead of using a
  real `<input>`/`<textarea>`/`contenteditable` element (most notably
  **Google Docs' main editing canvas**) can't be reached by *any* browser
  extension, including this one. This is a platform limitation, not a bug.
- Expansion triggers on **space, Tab, or Enter** after your shortcut.
  Punctuation-triggered expansion isn't implemented yet (contributions
  welcome).

## Install for development (load unpacked)

1. `git clone` this repo.
2. Open `chrome://extensions` in Chrome (or any Chromium browser — Edge,
   Brave, etc. all work the same way).
3. Turn on **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select this repo's folder (the one containing
   `manifest.json`).
5. Click the TextBolt icon in the toolbar → **Kezelés / hozzáadás** to add
   your first snippets.

Any time you edit the source, go back to `chrome://extensions` and click the
refresh icon on the TextBolt card to reload it.

## Publishing to the Chrome Web Store

1. Create a [Chrome Web Store developer account](https://chrome.google.com/webstore/devconsole) (one-time $5 fee).
2. Zip the project folder's **contents** (not the folder itself) — the zip's
   root must contain `manifest.json` directly:
   ```bash
   cd textbolt-extension
   zip -r ../textbolt.zip . -x "test/*" -x ".git/*" -x "*.md"
   ```
3. In the developer dashboard: **New item** → upload `textbolt.zip` → fill in
   the listing (screenshots, description, privacy practices — this extension
   reads/writes page content to do the expansion, so you'll need to disclose
   the `host_permissions` usage honestly: "reads and modifies text you type,
   locally, to expand your own shortcuts").
4. Submit for review. Expect it to take anywhere from a few hours to a couple
   of weeks the first time.

## Selling Pro (optional)

Pro is unlocked by a license key, verified against
[Gumroad](https://gumroad.com)'s free License Verification API — so you don't
need to run or pay for any server yourself.

1. Create a Gumroad account and a new **product** (e.g. "TextBolt Pro",
   one-time payment, whatever price you want).
2. In that product's settings, enable **"Generate a unique license key for
   each sale."**
3. Note the product's **permalink** — the part after `gumroad.com/l/` on its
   page (e.g. `gumroad.com/l/textbolt-pro` → permalink is `textbolt-pro`).
4. Open `src/lib/license.js` and set:
   ```js
   var PRODUCT_PERMALINK = "your-permalink-here";
   ```
5. That's it. When a customer buys, Gumroad emails them a license key. They
   paste it into TextBolt's options page → **Aktiválás**, the extension calls
   Gumroad's API directly from the browser to verify it, and Pro unlocks.

TextBolt re-verifies the stored key once a week (via `chrome.alarms`) in case
a key is later refunded/revoked.

If you'd rather not sell anything, just leave `PRODUCT_PERMALINK` as-is (no
one will be able to "buy" a non-existent product) or delete the license UI
from `options.html`/`options.js` entirely and ship it 100% free.

## Project structure

```
manifest.json          Chrome extension manifest (MV3)
icons/                 Generated PNG icons (16/48/128px)
src/
  background.js        Service worker: seeds default snippets, re-verifies license weekly
  content.js            Watches typing on every page, performs the expansion
  popup.html/.css/.js    Toolbar popup: quick list + on/off switch
  options.html/.css/.js  Full manager: add/edit/delete, import/export, license
  lib/
    snippets.js          Shared chrome.storage.sync layer + free-tier limit
    placeholders.js       {date} {time} {datetime} {clipboard} {cursor} expansion
    license.js            Gumroad license verification
test/
  run.js                 Node-based unit tests for the non-DOM logic (no browser needed)
```

## Running the tests

```bash
node test/run.js
```

This exercises the storage/free-limit rules, placeholder expansion, and the
trigger word-boundary scanning — everything that doesn't require an actual
DOM/browser. There's no automated test for the content-script DOM
interaction itself; that's verified by hand in a real browser (load unpacked
→ try it in a few different sites).

## License

MIT — see [LICENSE](LICENSE). Do whatever you want with it; attribution is
appreciated but not required.
