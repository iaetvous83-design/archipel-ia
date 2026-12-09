/**
 * Charge app.js depuis 3 fragments texte (app-chunk0/1/2.txt)
 */
(function () {
  function fail(msg) {
    console.error(msg);
    var m = document.getElementById("main-content");
    if (m) m.innerHTML = '<p class="lead">Chargement impossible. ' + msg + "</p>";
  }
  Promise.all([
    fetch("js/app-chunk0.txt").then(function (r) { return r.text(); }),
    fetch("js/app-chunk1.txt").then(function (r) { return r.text(); }),
    fetch("js/app-chunk2.txt").then(function (r) { return r.text(); })
  ])
    .then(function (parts) {
      var code = parts.join("");
      var s = document.createElement("script");
      s.textContent = code;
      document.head.appendChild(s);
    })
    .catch(function (e) {
      fail(String(e));
    });
})();
