/**
 * Charge app.js (gzip+base64 en 2 fragments)
 */
(function () {
  function fail(msg) {
    console.error(msg);
    var m = document.getElementById("main-content");
    if (m) m.innerHTML = "<p class=\"lead\">Chargement impossible. " + msg + "</p>";
  }
  if (typeof DecompressionStream === "undefined") {
    fail("Navigateur trop ancien (Chrome/Edge/Firefox récents requis).");
    return;
  }
  Promise.all([
    fetch("js/app-gz-a.txt").then(function (r) { return r.text(); }),
    fetch("js/app-gz-b.txt").then(function (r) { return r.text(); })
  ]).then(function (parts) {
    var b64 = parts[0] + parts[1];
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    var ds = new DecompressionStream("gzip");
    var stream = new Blob([bytes]).stream().pipeThrough(ds);
    return new Response(stream).text();
  }).then(function (code) {
    var s = document.createElement("script");
    s.textContent = code;
    document.head.appendChild(s);
  }).catch(function (e) {
    fail(String(e));
  });
})();
