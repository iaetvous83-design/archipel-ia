window.__ARCHIPEL_APP_PARTS__.push(`            isle.emoji +
            " " +
            isle.name +
            '</strong><span class="level-badge level-' +
            levels.self +
            '">' +
            levels.self +
            '</span></div><select data-comp-update="' +
            isle.id +
            '" class="mt-8">' +
            ARCHIPEL_DATA.levels
              .map(function (l) {
                return (
                  '<option value="' +
                  l.value +
                  '"' +
                  (l.value === levels.self ? " selected" : "") +
                  ">" +
                  l.value +
                  " — " +
                  l.label +
                  "</option>"
                );
              })
              .join("") +
            "</select></div>"
          );
        })
        .join("")
    );
  }

  function renderTransformer() {
    var r = state.roadmap || {};
    return (
      '<p class="eyebrow">Transformer</p><h1>30 / 60 / 90</h1>' +
      '<div class="card">' +
      '<div class="form-group"><label>30 jours</label><textarea id="road-30">' +
      escapeHtml(r.d30 || "") +
      "</textarea></div>" +
      '<div class="form-group"><label>60 jours</label><textarea id="road-60">' +
      escapeHtml(r.d60 || "") +
      "</textarea></div>" +
      '<div class="form-group"><label>90 jours</label><textarea id="road-90">' +
      escapeHtml(r.d90 || "") +
      '</textarea></div><button type="button" class="btn btn-primary btn-block" data-action="save-roadmap">Enregistrer</button></div>'
    );
  }

  function renderJ30() {
    var j30 = state.j30 || {};
    return (
      '<p class="eyebrow">Suivi</p><h1>J+30</h1>' +
      '<div class="card">' +
      '<div class="form-group"><label>Temps réel (min)</label><input type="number" id="j30-temps" value="' +
      (j30.temps_reel || "") +
      '" /></div>' +
      '<div class="form-group"><label>Commentaire</label><textarea id="j30-comment">' +
      escapeHtml(j30.commentaire || "") +
      '</textarea></div><button type="button" class="btn btn-primary btn-block" data-action="save-j30">Enregistrer</button></div>'
    );
  }

  function renderProfile() {
    var adapt = state.adaptation;
    return (
      '<p class="eyebrow">Profil</p><h1>Ma fiche</h1>' +
      '<div class="card"><h3>Carte mentale</h3>' +
      (adapt && adapt.summaryCards
        ? '<div class="mindmap-grid mt-8">' +
          adapt.summaryCards
            .map(function (c) {
              return (
                '<div class="mindmap-cell"><div class="k">' +
                escapeHtml(c.k) +
                '</div><div class="v">' +
                escapeHtml(c.v || "—") +
                "</div></div>"
              );
            })
            .join("") +
          '</div><button type="button" class="btn btn-ghost btn-block mt-16" data-action="go-discovery">Reprendre la découverte</button>'
        : '<button type="button" class="btn btn-primary btn-block" data-action="go-discovery">Lancer la découverte</button>') +
      "</div>"
    );
  }

  function renderFormateur() {
    var done = Object.values(state.islandProgress).filter(function (p) {
      return p.status === "done";
    }).length;
    return (
      '<p class="eyebrow">Formateur</p><h1>Vue session</h1>' +
      '<div class="card"><table class="table-simple"><thead><tr><th>Code</th><th>Îles</th><th>Oral %</th></tr></thead><tbody><tr><td>' +
      escapeHtml(state.code || "local") +
      "</td><td>" +
      done +
      "/6</td><td>" +
      (state.adaptation && state.adaptation.oralShare != null
        ? state.adaptation.oralShare
        : "—") +
      "</td></tr></tbody></table></div>"
    );
  }

  function renderFormateurExport() {
    return (
      '<p class="eyebrow">Formateur</p><h1>Export</h1>' +
      '<button type="button" class="btn btn-primary btn-block" data-action="export-json">Exporter JSON</button>'
    );
  }

  // ---------- Events ----------
  function bindViewEvents() {
    var consentCheck = document.getElementById("consent-check");
    var btnConsent = document.getElementById("btn-consent");
    if (consentCheck && btnConsent) {
      consentCheck.addEventListener("change", function () {
        btnConsent.disabled = !consentCheck.checked;
      });
    }
    main.querySelectorAll("[data-action]").forEach(function (el) {
      el.addEventListener("click", handleAction);
    });
    main.querySelectorAll("[data-comp-update]").forEach(function (sel) {
      sel.addEventListener("change", function (e) {
        var id = e.target.dataset.compUpdate;
        if (!state.competenceLevels[id]) state.competenceLevels[id] = {};
        state.competenceLevels[id].self = parseInt(e.target.value, 10);
        persist();
      });
    });
    var input = document.getElementById("composer-input");
    if (input) {
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          sendChatMessage();
        }
      });
    }
  }

  async function sendChatMessage() {
    var input = document.getElementById("composer-input");
    if (!input) return;
    var text = input.value.trim();
    if (!text) return;

    var channel = inputMode === "oral" ? "oral" : "written";
    // Si le micro n'a jamais tourné sur ce message, c'est écrit
    if (!isListening && inputMode !== "oral") channel = "written";
    // Si mode oral ou qu'on a dicté
    if (inputMode === "oral") channel = "oral";

    stopMic();
    input.value = "";

    if (!state.channelUsage) state.channelUsage = { written: 0, oral: 0 };
    state.channelUsage[channel] = (state.channelUsage[channel] || 0) + 1;

    if (currentView === "discovery") {
      var itemId = state.discoveryCurrentItemId;
      var hints = ArchipelAgent.extractHints(text);
      var lastAgent = null;
      for (var ti = state.discoveryTurns.length - 1; ti >= 0; ti--) {
        if (state.discoveryTurns[ti].role === "agent") {
          lastAgent = state.discoveryTurns[ti];
          break;
        }
      }

      state.discoveryTurns.push({
        role: "user",
        text: text,
        channel: channel,
        itemId: itemId,
        at: new Date().toISOString()
      });

      // Reprise après pause
      if (state.discoveryPaused && /j.y\\s+suis|je\\s+reviens|c.est\\s+reparti|on\\s+reprend|\\bgo\\b|je\\s+continue|c.est\\s+bon/i.test(text)) {
        state.discoveryPaused = false;
      }

      // Marquer item couvert sauf confusion pure (on reformule le même item)
      var isConfusion = hints.indexOf("confusion") >= 0;
      if (
        itemId &&
        !isConfusion &&
        state.discoveryItemsCovered.indexOf(itemId) < 0
      ) {
        state.discoveryItemsCovered.push(itemId);
      }

      // Après une question de validation d'acquis : noter le check
      if (
        lastAgent &&
        lastAgent.conduct === "validate_mastery" &&
        itemId &&
        text.length > 15
      ) {
        if (!state.masteryChecks) state.masteryChecks = {};
        state.masteryChecks[itemId] = true;
        if (state.discoveryItemsCovered.indexOf(itemId) < 0) {
          state.discoveryItemsCovered.push(itemId);
        }
      }

      var next = ArchipelAgent.discoveryNext({
        turns: state.discoveryTurns,
        itemsCovered: state.discoveryItemsCovered,
        channelUsage: state.channelUsage,
        masteryChecks: state.masteryChecks || {}
      });

      if (next.conduct === "pause") {
        state.discoveryPaused = true;
      }

      if (next.done) {
        state.discoveryDone = true;
        state.discoveryTurns.push({
          role: "agent",
          text: next.text,
          conduct: next.conduct || "done",
          at: new Date().toISOString()
        });
        state.adaptation = buildAdaptationProfile({
          turns: state.discoveryTurns,
          channelUsage: state.channelUsage,
          itemsCovered: state.discoveryItemsCovered
        });
        await persist();
        navigate("discovery-synthese");
        return;
      }

      state.discoveryCurrentItemId = next.itemId;
      state.discoveryTurns.push({
        role: "agent",
        text: next.text,
        itemId: next.itemId,
        conduct: next.conduct || "question",
        at: new Date().toISOString()
      });
      await persist();
      render();
      return;
    }

    if (currentView === "trainer-chat") {
      state.trainerTurns.push({
        role: "user",
        text: text,
        channel: channel,
        at: new Date().toISOString()
      });
      var tnext = ArchipelAgent.trainerNext(state);
      state.trainerTurns.push({
        role: "agent",
        text: tnext.text,
        islandId: tnext.islandId,
        at: new Date().toISOString()
      });
      await persist();
      render();
    }
  }

  async function handleAction(e) {
    var action = e.currentTarget.dataset.action;
    var id = e.currentTarget.dataset.id;

    switch (action) {
      case "start":
        navigate("consent");
        break;
      case "reopen":
        navigate("reopen");
        break;
      case "accept-consent":
        state.consented = true;
        await persist();
        navigate("access");
        break;
      case "create-access": {
        var prenom =
          (document.getElementById("prenom") &&
            document.getElementById("prenom").value.trim()) ||
          "";
        var session =
          (document.getElementById("session") &&
            document.getElementById("session").value.trim()) ||
          "demo";
        var pin =
          (document.getElementById("pin") &&
            document.getElementById("pin").value.trim()) ||
          "";
        var pin2 =
          (document.getElementById("pin2") &&
            document.getElementById("pin2").value.trim()) ||
          "";
        if (pin.length < 4 || pin !== pin2) {
          alert("PIN : 4 à 6 chiffres, confirmation identique.");
          return;
        }
        state.profile.prenom = prenom;
        state.sessionId = session;
        state.code = FirebaseLayer.makeCode();
        state.pinHash = await FirebaseLayer.hashPin(pin);
        state.discoveryTurns = [];
        state.discoveryItemsCovered = [];
        state.discoveryDone = false;
        await persist();
        navigate("discovery");
        break;
      }
      case "open-access": {
        var code = (
          (document.getElementById("code") &&
            document.getElementById("code").value) ||
          ""
        )
          .toUpperCase()
          .trim();
        var pinO =
          (document.getElementById("pin") &&
            document.getElementById("pin").value.trim()) ||
          "";
        if (!code || pinO.length < 4) {
          alert("Code et PIN requis.");
          return;
        }
        var pinHash = await FirebaseLayer.hashPin(pinO);
        var found = null;
        if (FirebaseLayer.status() === "cloud") {
          found = await FirebaseLayer.cloudLoad(code, pinHash);
        }
        if (!found && state.code === code && state.pinHash === pinHash) {
          found = participantPayload();
        }
        if (!found) {
          alert("Parcours introuvable.");
          return;
        }
        Object.assign(state, found, { consented: true });
        await persist();
        navigate(
          state.discoveryDone || (state.discoveryTurns && state.discoveryTurns.length)
            ? "dashboard"
            : "discovery"
        );
        break;
      }
      case "toggle-mic":
        toggleMicMode();
        break;
      case "send-message":
        sendChatMessage();
        break;
      case "go-synthese":
        navigate("discovery-synthese");
        break;
      case "validate-discovery":
        state.discoveryDone = true;
        state.adaptation = buildAdaptationProfile({
          turns: state.discoveryTurns,
          channelUsage: state.channelUsage,
          itemsCovered: state.discoveryItemsCovered
        });
        await persist();
        navigate("dashboard");
        break;
      case "go-dashboard":
        navigate("dashboard");
        break;
      case "go-discovery":
        if (state.discoveryDone) {
          // reprendre sans tout effacer, mais permettre de continuer
          state.discoveryDone = false;
        }
        navigate("discovery");
        break;
      case "go-trainer-chat":
        navigate("trainer-chat");
        break;
      case "go-carnet":
        navigate("carnet");
        break;
      case "go-transformer":
        navigate("transformer");
        break;
      case "go-j30":
        navigate("j30");
        break;
      case "open-island":
        navigate("island", { islandId: id });
        break;
      case "save-island":
        saveIslandAnswers(false);
        alert("Enregistré.");
        break;
      case "mark-done":
        saveIslandAnswers(true);
        navigate("islands");
        break;
      case "save-plan":
        [0, 1, 2].forEach(function (i) {
          var input = main.querySelector('[data-action-plan="' + i + '"]');
          if (input) state.planActions[i] = input.value.trim();
        });
        await persist();
        alert("Plan enregistré.");
        break;
      case "save-roadmap":
        state.roadmap = {
          d30:
            (document.getElementById("road-30") &&
              document.getElementById("road-30").value) ||
            "",
          d60:
            (document.getElementById("road-60") &&
              document.getElementById("road-60").value) ||
            "",
          d90:
            (document.getElementById("road-90") &&
              document.getElementById("road-90").value) ||
            ""
        };
        await persist();
        alert("Enregistré.");
        break;
      case "save-j30":
        state.j30 = {
          temps_reel:
            (document.getElementById("j30-temps") &&
              document.getElementById("j30-temps").value) ||
            "",
          commentaire:
`);
