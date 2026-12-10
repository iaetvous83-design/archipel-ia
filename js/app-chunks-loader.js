/**
 * Charge app.js (fichier unique).
 * Ancien mode fragments app-f00…f11 abandonné (fichiers corrompus sur le repo).
 */
(function () {
  function fail(msg) {
    console.error("[Archipel]", msg);
    var m = document.getElementById("main-content");
    if (m) {
      m.innerHTML =
        '<p class="lead" style="padding:2rem">Chargement impossible.</p>' +
        '<p class="text-sm text-muted" style="padding:0 2rem">' +
        msg +
        "</p>";
    }
  }

  fetch("js/app.js")
    .then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status + " pour js/app.js");
      return r.text();
    })
    .then(function (code) {
      if (!code || code.indexOf("navigate") === -1) {
        throw new Error("app.js invalide ou incomplet");
      }
      var s = document.createElement("script");
      s.textContent = code;
      document.head.appendChild(s);
    })
    .catch(function (e) {
      fail(String(e && e.message ? e.message : e));
    });
})();
