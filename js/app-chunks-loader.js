/**
 * Charge app.js en 12 fragments texte
 */
(function () {
  function fail(msg) {
    console.error("[Archipel]", msg);
    var m = document.getElementById("main-content");
    if (m) {
      m.innerHTML =
        '<p class="lead">Chargement impossible. ' + msg +
        '</p><p class="text-sm text-muted">Fichiers js/app-f00.txt … app-f11.txt requis.</p>';
    }
  }
  var urls = [];
  for (var i = 0; i < 12; i++) {
    urls.push("js/app-f" + (i < 10 ? "0" + i : "" + i) + ".txt");
  }
  Promise.all(
    urls.map(function (u) {
      return fetch(u).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status + " pour " + u);
        return r.text();
      });
    })
  )
    .then(function (parts) {
      var s = document.createElement("script");
      s.textContent = parts.join("");
      document.head.appendChild(s);
    })
    .catch(function (e) {
      fail(String(e && e.message ? e.message : e));
    });
})();
