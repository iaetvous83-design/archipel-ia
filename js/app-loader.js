(function(){
  var parts = window.__ARCHIPEL_APP_PARTS__;
  if (!parts || parts.length < 3) return;
  var src = parts.join("");
  var s = document.createElement("script");
  s.textContent = src;
  document.head.appendChild(s);
})();
