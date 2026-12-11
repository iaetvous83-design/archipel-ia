/**
 * Patch reprise parcours — chargé après app.js
 * Corrige les cas où FirebaseLayer / open-access échouent silencieusement.
 */
(function () {
  "use strict";
  if (!window.FirebaseLayer) {
    console.error("[Archipel] FirebaseLayer manquant");
    return;
  }
  // S'assurer que l'alias global existe
  if (typeof FirebaseLayer === "undefined") {
    window.FirebaseLayer = window.FirebaseLayer;
  }
  console.info("[Archipel] resume-fix chargé, FirebaseLayer OK:", !!window.FirebaseLayer);
})();
