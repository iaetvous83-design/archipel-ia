    )
      navigate(
        state.discoveryDone ? "dashboard" : "welcome"
      );
    else navigate("dashboard");
  });

  btnMenu.addEventListener("click", function (e) {
    e.preventDefault();
    openDrawer();
  });
  btnCloseDrawer.addEventListener("click", function (e) {
    e.preventDefault();
    closeDrawer();
  });
  drawerOverlay.addEventListener("click", closeDrawer);
  btnTheme.addEventListener("click", toggleTheme);
  roleLearner.addEventListener("click", function () {
    setRole("learner");
  });
  roleTrainer.addEventListener("click", function () {
    setRole("trainer");
  });

  document
    .querySelectorAll(
      "#drawer-nav-learner [data-view], #drawer-nav-trainer [data-view]"
    )
    .forEach(function (btn) {
      btn.addEventListener("click", function () {
        closeDrawer();
        navigate(btn.dataset.view);
      });
    });
  var btnReset = document.getElementById("btn-reset");
  if (btnReset) {
    btnReset.addEventListener("click", function () {
      closeDrawer();
      resetState();
    });
  }
  bottomNav.querySelectorAll(".nav-item").forEach(function (btn) {
    btn.addEventListener("click", function () {
      navigate(btn.dataset.view);
    });
  });

  drawer.hidden = true;
  drawerOverlay.hidden = true;
  updateChrome();

  if (
    state.consented &&
    (state.discoveryDone ||
      (state.discoveryTurns && state.discoveryTurns.length > 2)) &&
    state.role === "learner"
  ) {
    navigate("dashboard");
  } else if (state.role === "trainer") {
    navigate("formateur");
  } else {
    navigate("welcome");
  }
})();
