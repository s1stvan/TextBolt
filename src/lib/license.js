/*
 * Verifies a Pro license key against Gumroad's free License Verification API,
 * so Pro unlocking works without running your own server.
 *
 * Setup (see README.md "Selling Pro" section for the full walkthrough):
 *   1. Create a Gumroad product (one-time payment), enable "Generate a unique
 *      license key for each sale" in its settings.
 *   2. Put that product's permalink below (the part after gumroad.com/l/...).
 *   3. That's it – TextBolt calls Gumroad's API directly from the browser.
 */
(function () {
  "use strict";

  // TODO: replace with your own Gumroad product permalink before publishing.
  var PRODUCT_PERMALINK = "textbolt-pro";

  async function verify(licenseKey) {
    var key = (licenseKey || "").trim();
    if (!key) {
      return { status: "free", key: "", verifiedAt: Date.now() };
    }
    try {
      var body = new URLSearchParams({
        product_permalink: PRODUCT_PERMALINK,
        license_key: key,
        increment_uses_count: "false"
      });
      var res = await fetch("https://api.gumroad.com/v2/licenses/verify", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString()
      });
      var data = await res.json();
      if (data && data.success) {
        return {
          status: "pro",
          key: key,
          verifiedAt: Date.now(),
          purchaserEmail: (data.purchase && data.purchase.email) || null
        };
      }
      return {
        status: "free",
        key: key,
        verifiedAt: Date.now(),
        error: (data && data.message) || "A licenckulcs nem érvényes."
      };
    } catch (e) {
      return {
        status: "error",
        key: key,
        verifiedAt: Date.now(),
        error: "Hálózati hiba – próbáld újra később."
      };
    }
  }

  var G = typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : globalThis;
  G.TextBolt = G.TextBolt || {};
  G.TextBolt.License = { verify: verify, PRODUCT_PERMALINK: PRODUCT_PERMALINK };
})();
