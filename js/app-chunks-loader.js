/**
 * Charge app.js en 6 fragments texte (limite taille GitHub / outils)
 */
(function () {
  function fail(msg) {
    console.error("[Archipel]", msg);
    var m = document.getElementById("main-content");
    if (m) {
      m.innerHTML =
        '<p class="lead">Chargement impossible. ' +
        msg +
        '</p><p class="text-sm text-muted">Vérifiez que js/app-c0.txt … app-c5.txt sont bien déployés.</p>';
    }
  }
  var urls = [
    "js/app-c0.txt",
    "js/app-c1.txt",
    "js/app-c2.txt",
    "js/app-c3.txt",
    "js/app-c4.txt",
    "js/app-c5.txt",
  ];
  Promise.all(
    urls.map(function (u) {
      return fetch(u).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status + " pour " + u);
        return r.text();
      });
    })
  )
    .then(function (parts) {
      var code = parts.join("");
      var s = document.createElement("script");
      s.textContent = code;
      document.head.appendChild(s);
    })
    .catch(function (e) {
      fail(String(e && e.message ? e.message : e));
    });
})();
