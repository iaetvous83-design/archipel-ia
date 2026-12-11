/**
 * Charge app.js en direct (source unique).
 * Ancien mode gzip+base64 fragments abandonné pour simplifier les déploiements.
 */
(async function loadArchipelApp() {
  function fail(err) {
    console.error("[Archipel] chargement app.js", err);
    var main = document.getElementById("main-content");
    if (main) {
      main.innerHTML =
        '<div class="warning-box" role="alert">Impossible de charger l\'application : ' +
        (err && err.message ? err.message : String(err)) +
        ". Rechargez la page.</div>';
    }
  }

  try {
    if (window.__ARCHIPEL_FIREBASE_READY__) {
      await window.__ARCHIPEL_FIREBASE_READY__;
    }
    var r = await fetch("js/app.js", { cache: "no-cache" });
    if (!r.ok) throw new Error("HTTP " + r.status + " pour js/app.js");
    var code = await r.text();
    if (!code || code.indexOf("navigate") === -1) {
      throw new Error("app.js invalide ou incomplet");
    }
    var s = document.createElement("script");
    s.textContent = code;
    document.head.appendChild(s);
  } catch (err) {
    fail(err);
  }
})();
