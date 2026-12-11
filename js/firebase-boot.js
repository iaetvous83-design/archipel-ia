/**
 * Charge firebase.js compressé (gzip + base64).
 * Expose window.__ARCHIPEL_FIREBASE_READY__ (Promise).
 */
window.__ARCHIPEL_FIREBASE_READY__ = (async function loadFirebaseLayer() {
  try {
    var urls = [
      "js/firebase.b64.0.txt",
      "js/firebase.b64.1.txt",
      "js/firebase.b64.2.txt"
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
      throw new Error("DecompressionStream manquant");
    }
    var stream = new Response(bin).body.pipeThrough(
      new DecompressionStream("gzip")
    );
    var text = await new Response(stream).text();
    // eslint-disable-next-line no-eval
    (0, eval)(text);
  } catch (err) {
    console.error("[Archipel] firebase.js", err);
  }
})();
