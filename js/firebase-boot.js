/**
 * Charge firebase.js en direct (source unique).
 * Expose window.__ARCHIPEL_FIREBASE_READY__ (Promise).
 */
window.__ARCHIPEL_FIREBASE_READY__ = (async function loadFirebaseLayer() {
  try {
    var r = await fetch("js/firebase.js", { cache: "no-cache" });
    if (!r.ok) throw new Error("HTTP " + r.status + " pour js/firebase.js");
    var code = await r.text();
    if (!code || code.indexOf("FirebaseLayer") === -1) {
      throw new Error("firebase.js invalide ou incomplet");
    }
    var s = document.createElement("script");
    s.textContent = code;
    document.head.appendChild(s);
  } catch (err) {
    console.error("[Archipel] firebase.js", err);
  }
})();
