/**
 * Charge l'app en parties (app-part0..5) puis execute.
 */
(async function loadArchipelApp() {
  function fail(err) {
    console.error("[Archipel] chargement app", err);
    var main = document.getElementById("main-content");
    if (main) {
      main.innerHTML =
        '<div class="warning-box" role="alert">Impossible de charger l\'application : ' +
        (err && err.message ? err.message : String(err)) +
        ". Rechargez la page.</div>";
    }
  }

  try {
    if (window.__ARCHIPEL_FIREBASE_READY__) {
      await window.__ARCHIPEL_FIREBASE_READY__;
    }
    var parts = [
      "js/app-part0.js",
      "js/app-part1.js",
      "js/app-part2.js",
      "js/app-part3.js",
      "js/app-part4.js",
      "js/app-part5.js"
    ];
    var code = "";
    for (var i = 0; i < parts.length; i++) {
      var r = await fetch(parts[i], { cache: "no-cache" });
      if (!r.ok) throw new Error("HTTP " + r.status + " pour " + parts[i]);
      code += await r.text();
    }
    if (!code || code.indexOf("navigate") === -1) {
      throw new Error("app assemblee invalide ou incomplete");
    }
    var s = document.createElement("script");
    s.textContent = code;
    document.head.appendChild(s);
  } catch (err) {
    fail(err);
  }
})();
