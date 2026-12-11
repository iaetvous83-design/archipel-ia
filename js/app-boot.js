/**
 * Charge app.js compressé (gzip + base64, 8 demi-fragments a/b).
 * Attend FirebaseLayer si firebase-boot est utilisé.
 */
(async function loadArchipelApp() {
  try {
    if (window.__ARCHIPEL_FIREBASE_READY__) {
      await window.__ARCHIPEL_FIREBASE_READY__;
    }
    var urls = [
      "js/app.b64.0a.txt", "js/app.b64.0b.txt",
      "js/app.b64.1a.txt", "js/app.b64.1b.txt",
      "js/app.b64.2a.txt", "js/app.b64.2b.txt",
      "js/app.b64.3a.txt", "js/app.b64.3b.txt"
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
    var bin = Uint8Array.from(atob(b64), function (c) {
      return c.charCodeAt(0);
    });
    if (typeof DecompressionStream === "undefined") {
      throw new Error(
        "Navigateur trop ancien (besoin de DecompressionStream)."
      );
    }
    var stream = new Response(bin).body.pipeThrough(
      new DecompressionStream("gzip")
    );
    var text = await new Response(stream).text();
    // eslint-disable-next-line no-eval
    (0, eval)(text);
  } catch (err) {
    console.error("[Archipel] chargement app.js", err);
    var main = document.getElementById("main-content");
    if (main) {
      main.innerHTML =
        '<div class="warning-box" role="alert">Impossible de charger l\'application : ' +
        (err && err.message ? err.message : String(err)) +
        ". Rechargez la page.</div>";
    }
  }
})();
