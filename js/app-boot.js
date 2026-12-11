/**
 * Charge app.js compressé (gzip+base64) — contournement limite taille push.
 */
(async function loadArchipelApp() {
  try {
    var res = await fetch("js/app.b64.txt", { cache: "no-cache" });
    if (!res.ok) throw new Error("app.b64.txt HTTP " + res.status);
    var b64 = (await res.text()).replace(/\s+/g, "");
    var bin = Uint8Array.from(atob(b64), function (c) { return c.charCodeAt(0); });
    var text;
    if (typeof DecompressionStream !== "undefined") {
      var ds = new DecompressionStream("gzip");
      var stream = new Response(bin).body.pipeThrough(ds);
      text = await new Response(stream).text();
    } else {
      throw new Error("DecompressionStream non supporté — utilisez Chrome/Edge/Firefox récents.");
    }
    // eslint-disable-next-line no-eval
    (0, eval)(text);
  } catch (err) {
    console.error("[Archipel] chargement app.js", err);
    var main = document.getElementById("main-content");
    if (main) {
      main.innerHTML =
        '<div class="warning-box" role="alert">Impossible de charger l\'application : ' +
        (err && err.message ? err.message : String(err)) +
        ". Rechargez la page ou contactez le formateur.</div>";
    }
  }
})();
