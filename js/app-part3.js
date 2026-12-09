window.__ARCHIPEL_APP_PARTS__.push(`            (document.getElementById("j30-comment") &&
              document.getElementById("j30-comment").value) ||
            "",
          at: new Date().toISOString()
        };
        await persist();
        alert("J+30 enregistré.");
        break;
      case "export-json": {
        var blob = new Blob([JSON.stringify(participantPayload(), null, 2)], {
          type: "application/json"
        });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "archipel-" + (state.code || "demo") + ".json";
        a.click();
        break;
      }
    }
  }

  function saveIslandAnswers(markDone) {
    var isle = ARCHIPEL_DATA.islands.find(function (i) {
      return i.id === currentIslandId;
    });
    if (!isle) return;
    var answers = {};
    main.querySelectorAll("[data-answer]").forEach(function (el) {
      answers[el.dataset.answer] = el.value.trim();
    });
    state.islandProgress[isle.id] = {
      status: markDone ? "done" : "in-progress",
      answers: answers,
      updatedAt: new Date().toISOString()
    };
    persist();
  }

  // Global UI
  btnBack.addEventListener("click", function () {
    stopMic();
    if (currentView === "island") navigate("islands");
    else if (currentView === "discovery")
      navigate(state.discoveryDone ? "dashboard" : "welcome");
    else if (currentView === "discovery-synthese") navigate("discovery");
    else if (currentView === "trainer-chat") navigate("dashboard");
    else if (currentView === "formateur" || currentView === "formateur-export")
      navigate(state.role === "trainer" ? "formateur" : "dashboard");
    else if (
      ["consent", "access", "transformer", "j30", "reopen"].indexOf(
        currentView
      ) >= 0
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
`);
