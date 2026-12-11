/**
 * Charge app.js compressé (gzip + base64, 16 fragments).
 */
(async function loadArchipelApp() {
  try {
    if (window.__ARCHIPEL_FIREBASE_READY__) {
      await window.__ARCHIPEL_FIREBASE_READY__;
    }
    var urls = [
      "js/app.b64.p00.txt",
      "js/app.b64.p01.txt",
      "js/app.b64.p02.txt",
      "js/app.b64.p03.txt",
      "js/app.b64.p04.txt",
      "js/app.b64.p05.txt",
      "js/app.b64.p06.txt",
      "js/app.b64.p07.txt",
      "js/app.b64.p08.txt",
      "js/app.b64.p09.txt",
      "js/app.b64.p10.txt",
      "js/app.b64.p11.txt",
      "js/app.b64.p12.txt",
      "js/app.b64.p13.txt",
      "js/app.b64.p14.txt",
      "js/app.b64.p15.txt"
    ];
    var parts = await Promise.all(
      urls.map(function (u) {
        return fetch(u, { cache: "no-cache" }).then(function (r) {
          if (!r.ok) throw new Error(u + " HTTP " + r.status);
          return r.text();
        });
      })
    );
    var b64 = parts.join("").replace(/\s+/g, "");
    var bin = Uint8Array.from(atob(b64), function (c) { return c.charCodeAt(0); });
    if (typeof DecompressionStream === "undefined") {
      throw new Error("Navigateur trop ancien (besoin de DecompressionStream).");
    }
    var stream = new Response(bin).body.pipeThrough(new DecompressionStream("gzip"));
    var text = await new Response(stream).text();
    (0, eval)(text);
  } catch (err) {
    console.error("[Archipel] chargement app.js", err);
    var main = document.getElementById("main-content");
    if (main) {
      main.innerHTML = '<div class="warning-box" role="alert">Impossible de charger l\'application : ' +
        (err && err.message ? err.message : String(err)) + ". Rechargez la page.</div>";
    }
  }
})();
