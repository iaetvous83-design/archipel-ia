/**
 * L'Archipel de l'IA — App v5.4
 * Découverte conversationnelle dynamique · micro toggle · agent adaptatif
 */
(function () {
  "use strict";

  var STORAGE_KEY = "archipel_ia_v5_4";
  var THEME_KEY = "archipel.theme";

  var defaultState = {
    role: "learner",
    consented: false,
    code: null,
    pinHash: null,
    sessionId: null,
    // Conversation découverte
    discoveryTurns: [],
    discoveryItemsCovered: [],
    discoveryCurrentItemId: null,
    discoveryDone: false,
    channelUsage: { written: 0, oral: 0 },
    masteryChecks: {},
    discoveryPaused: false,
    adaptation: null,
    competenceLevels: {},
    islandProgress: {},
    livrables: [],
    planActions: ["", "", ""],
    timeMeasures: [],
    roadmap: null,
    j30: null,
    // Conversation formateur
    trainerTurns: [],
    profile: { prenom: "", metier: "" },
    updatedAt: null
  };

  var state = loadState();
  var currentView = "welcome";
  var currentIslandId = null;
  var inputMode = "written"; // written | oral
  var recognition = null;
  var isListening = false;

  var main = document.getElementById("main-content");
  var bottomNav = document.getElementById("bottom-nav");
  var btnBack = document.getElementById("btn-back");
  var btnMenu = document.getElementById("btn-menu");
  var drawer = document.getElementById("drawer");
  var drawerOverlay = document.getElementById("drawer-overlay");
  var btnCloseDrawer = document.getElementById("btn-close-drawer");
  var chipCode = document.getElementById("chip-code");
  var chipCloud = document.getElementById("chip-cloud");
  var btnTheme = document.getElementById("btn-theme");
  var roleLearner = document.getElementById("role-learner");
  var roleTrainer = document.getElementById("role-trainer");
  var navLearner = document.getElementById("drawer-nav-learner");
  var navTrainer = document.getElementById("drawer-nav-trainer");

  function initTheme() {
    var stored = localStorage.getItem(THEME_KEY);
    var prefers = window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.dataset.theme = stored
      ? stored
      : prefers
        ? "dark"
        : "light";
  }
  function toggleTheme() {
    var next =
      document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem(THEME_KEY, next);
  }
  initTheme();

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return Object.assign({}, defaultState, JSON.parse(raw));
      var old = localStorage.getItem("archipel_ia_v5_1") || localStorage.getItem("archipel_ia_v5");
      if (old) return Object.assign({}, defaultState, JSON.parse(old));
    } catch (e) {}
    return JSON.parse(JSON.stringify(defaultState));
  }

  async function persist() {
    state.updatedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (state.code && state.pinHash && window.FirebaseLayer) {
      try {
        await FirebaseLayer.cloudSave(participantPayload());
      } catch (e) {
        console.warn("Sync cloud", e);
      }
    }
    updateChrome();
  }

  function participantPayload() {
    return {
      code: state.code,
      pinHash: state.pinHash,
      sessionId: state.sessionId || "demo",
      consentAt: state.consented ? state.updatedAt : null,
      discoveryTurns: state.discoveryTurns,
      discoveryItemsCovered: state.discoveryItemsCovered,
      channelUsage: state.channelUsage,
      adaptation: state.adaptation,
      competenceLevels: state.competenceLevels,
      islandProgress: state.islandProgress,
      planActions: state.planActions,
      timeMeasures: state.timeMeasures,
      roadmap: state.roadmap,
      j30: state.j30,
      trainerTurns: state.trainerTurns,
      profile: state.profile,
      updatedAt: state.updatedAt
    };
  }

  function resetState() {
    if (!confirm("Réinitialiser toutes les données de démonstration ?")) return;
    stopMic();
    localStorage.removeItem(STORAGE_KEY);
    state = JSON.parse(JSON.stringify(defaultState));
    navigate("welcome");
  }

  function openDrawer() {
    drawer.classList.add("is-open");
    drawerOverlay.classList.add("is-open");
    drawer.hidden = false;
    drawerOverlay.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeDrawer() {
    drawer.classList.remove("is-open");
    drawerOverlay.classList.remove("is-open");
    setTimeout(function () {
      if (!drawer.classList.contains("is-open")) {
        drawer.hidden = true;
        drawerOverlay.hidden = true;
      }
    }, 250);
    document.body.style.overflow = "";
  }

  function updateChrome() {
    var cloud = window.FirebaseLayer ? FirebaseLayer.status() : "local";
    if (chipCloud) {
      chipCloud.classList.remove("hidden");
      chipCloud.textContent = cloud === "cloud" ? "☁️ Cloud" : "📱 Local";
    }
    if (chipCode) {
      if (state.code) {
        chipCode.classList.remove("hidden");
        chipCode.textContent = state.code;
      } else chipCode.classList.add("hidden");
    }
    if (roleLearner)
      roleLearner.classList.toggle("chip-on", state.role === "learner");
    if (roleTrainer)
      roleTrainer.classList.toggle("chip-on", state.role === "trainer");
    if (navLearner)
      navLearner.classList.toggle("hidden", state.role !== "learner");
    if (navTrainer)
      navTrainer.classList.toggle("hidden", state.role !== "trainer");
  }

  function setRole(role) {
    state.role = role;
    persist();
    closeDrawer();
    if (role === "trainer") navigate("formateur");
    else
      navigate(
        state.discoveryDone || (state.discoveryTurns && state.discoveryTurns.length > 2)
          ? "dashboard"
          : "welcome"
      );
  }

  function navigate(view, params) {
    params = params || {};
    stopMic();
    currentView = view;
    if (params.islandId) currentIslandId = params.islandId;
    render();
    window.scrollTo(0, 0);
  }

  function showNav(show) {
    bottomNav.hidden = !show;
    main.classList.toggle("no-nav", !show);
  }

  function updateHeader(showBack) {
    btnBack.hidden = !showBack;
  }

  function updateBottomNavActive() {
    bottomNav.querySelectorAll(".nav-item").forEach(function (btn) {
      var active =
        btn.dataset.view === currentView ||
        (currentView === "island" && btn.dataset.view === "islands") ||
        (currentView === "discovery" && btn.dataset.view === "dashboard");
      btn.classList.toggle("active", !!active);
    });
  }

  function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ---------- Micro : bascule de mode + dictée vers le champ unique ----------
  function getSpeechRecognition() {
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }

  function stopMic() {
    isListening = false;
    if (recognition) {
      try {
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.stop();
      } catch (e) {}
      recognition = null;
    }
    var btn = document.getElementById("btn-mic");
    if (btn) {
      btn.classList.remove("is-listening");
      btn.setAttribute("aria-pressed", inputMode === "oral" ? "true" : "false");
    }
    updateChannelHint();
  }

  function startMic() {
    var SR = getSpeechRecognition();
    var input = document.getElementById("composer-input");
    if (!SR) {
      alert(
        "Dictée non supportée par ce navigateur (utilisez Chrome ou Edge, idéalement en HTTPS ou localhost). Vous pouvez toujours écrire dans le champ libre."
      );
      inputMode = "written";
      updateChannelHint();
      return;
    }
    if (!input) return;

    stopMic();
    inputMode = "oral";
    recognition = new SR();
    recognition.lang = "fr-FR";
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.maxAlternatives = 1;

    var committed = input.value;
    if (committed && !/\s$/.test(committed)) committed += " ";

    recognition.onresult = function (event) {
      var interim = "";
      var finalChunk = "";
      for (var i = event.resultIndex; i < event.results.length; i++) {
        var r = event.results[i];
        if (r.isFinal) finalChunk += r[0].transcript;
        else interim += r[0].transcript;
      }
      if (finalChunk) {
        committed += finalChunk;
        if (!/\s$/.test(committed)) committed += " ";
        input.value = committed;
      } else {
        input.value = committed + interim;
      }
      input.dispatchEvent(new Event("input", { bubbles: true }));
    };

    recognition.onerror = function (ev) {
      console.warn("speech error", ev.error);
      if (ev.error === "not-allowed") {
        alert(
          "Micro refusé par le navigateur. Autorisez le micro pour ce site, ou restez en saisie écrite."
        );
        inputMode = "written";
      }
      stopMic();
      updateMicButton();
    };

    recognition.onend = function () {
      // Si on est toujours en mode oral, relancer (continuous parfois s'arrête)
      if (inputMode === "oral" && isListening) {
        try {
          recognition.start();
        } catch (e) {
          isListening = false;
          updateMicButton();
        }
      } else {
        isListening = false;
        updateMicButton();
      }
    };

    try {
      recognition.start();
      isListening = true;
      updateMicButton();
      updateChannelHint();
    } catch (err) {
      console.warn(err);
      alert("Impossible de démarrer le micro. Utilisez la saisie libre.");
      inputMode = "written";
      stopMic();
    }
  }

  function toggleMicMode() {
    if (inputMode === "oral" && isListening) {
      inputMode = "written";
      stopMic();
      updateMicButton();
      updateChannelHint();
      var input = document.getElementById("composer-input");
      if (input) input.focus();
      return;
    }
    inputMode = "oral";
    startMic();
  }

  function updateMicButton() {
    var btn = document.getElementById("btn-mic");
    if (!btn) return;
    btn.classList.toggle("is-listening", isListening);
    btn.classList.toggle("is-oral-mode", inputMode === "oral");
    btn.setAttribute("aria-pressed", inputMode === "oral" ? "true" : "false");
    btn.title =
      inputMode === "oral"
        ? "Mode oral actif — cliquer pour revenir à l'écrit"
        : "Passer en mode oral (micro)";
    btn.textContent = isListening ? "⏹" : "🎤";
  }

  function updateChannelHint() {
    var el = document.getElementById("channel-hint");
    if (!el) return;
    var w = (state.channelUsage && state.channelUsage.written) || 0;
    var o = (state.channelUsage && state.channelUsage.oral) || 0;
    var mode =
      inputMode === "oral"
        ? isListening
          ? "Micro actif — parlez, le texte s'inscrit dans le champ"
          : "Mode oral"
        : "Mode écrit";
    el.innerHTML =
      mode +
      " · usage mesuré : <strong>" +
      w +
      " écrit</strong> / <strong>" +
      o +
      " oral</strong>";
  }

  // ---------- Render ----------
  function render() {
    var html = "";
    var showBottom = false;
    var showBack = false;

    switch (currentView) {
      case "welcome":
        html = renderWelcome();
        break;
      case "consent":
        html = renderConsent();
        showBack = true;
        break;
      case "access":
        html = renderAccess();
        showBack = true;
        break;
      case "reopen":
        html = renderReopen();
        showBack = true;
        break;
      case "discovery":
        html = renderDiscoveryChat();
        showBack = true;
        break;
      case "discovery-synthese":
        html = renderDiscoverySynthese();
        showBack = true;
        break;
      case "dashboard":
        html = renderDashboard();
        showBottom = true;
        break;
      case "islands":
        html = renderIslandsPath();
        showBottom = true;
        break;
      case "island":
        html = renderIslandDetail();
        showBottom = true;
        showBack = true;
        break;
      case "trainer-chat":
        html = renderTrainerChat();
        showBottom = true;
        showBack = true;
        break;
      case "carnet":
        html = renderCarnet();
        showBottom = true;
        break;
      case "competences":
        html = renderCompetences();
        showBottom = true;
        break;
      case "transformer":
        html = renderTransformer();
        showBottom = true;
        showBack = true;
        break;
      case "j30":
        html = renderJ30();
        showBottom = true;
        showBack = true;
        break;
      case "profile":
        html = renderProfile();
        showBottom = true;
        break;
      case "formateur":
        html = renderFormateur();
        showBack = true;
        break;
      case "formateur-export":
        html = renderFormateurExport();
        showBack = true;
        break;
      default:
        html = renderWelcome();
    }

    main.innerHTML = '<div class="view-enter">' + html + "</div>";
    showNav(showBottom && state.role === "learner");
    updateHeader(showBack);
    updateBottomNavActive();
    updateChrome();
    bindViewEvents();

    if (currentView === "discovery" || currentView === "trainer-chat") {
      scrollChatToEnd();
      updateMicButton();
      updateChannelHint();
    }
  }

  function scrollChatToEnd() {
    var chat = document.getElementById("chat-log");
    if (chat) chat.scrollTop = chat.scrollHeight;
    window.scrollTo(0, document.body.scrollHeight);
  }

  function renderChatMessages(turns) {
    if (!turns || !turns.length) {
      return '<p class="text-muted text-sm">La conversation va commencer…</p>';
    }
    return turns
      .map(function (t) {
        var isUser = t.role === "user";
        var ch =
          isUser && t.channel
            ? '<div class="chat-meta">' +
              (t.channel === "oral" ? "Oral" : "Écrit") +
              (t.itemId ? " · " + t.itemId : "") +
              "</div>"
            : "";
        return (
          '<div class="chat-msg ' +
          (isUser ? "user" : "agent") +
          '">' +
          '<div class="chat-avatar">' +
          (isUser ? "👤" : "🧭") +
          "</div>" +
          '<div class="chat-bubble">' +
          escapeHtml(t.text) +
          ch +
          "</div></div>"
        );
      })
      .join("");
  }

  function renderComposer() {
    return (
      '<div class="composer">' +
      '<div class="composer-row">' +
      '<textarea id="composer-input" rows="2" placeholder="Écrivez librement… ou activez le micro"></textarea>' +
      '<div class="composer-actions">' +
      '<button type="button" class="btn-mic" id="btn-mic" data-action="toggle-mic" aria-label="Micro" title="Mode oral">🎤</button>' +
      '<button type="button" class="btn-send" data-action="send-message" aria-label="Envoyer">→</button>' +
      "</div></div>" +
      '<p class="channel-hint" id="channel-hint"></p></div>'
    );
  }

  // ---------- Views ----------
  function renderWelcome() {
    var has =
      state.discoveryDone ||
      (state.discoveryTurns && state.discoveryTurns.length > 2);
    return (
      '<div class="hero"><div class="hero-emoji">🏝️</div>' +
      '<p class="eyebrow">Compagnon de formation</p>' +
      "<h1>L'archipel de l'IA</h1>" +
      '<p class="lead">Dialogue libre — écrit ou oral. La machine s\'adapte à vous.</p></div>' +
      '<div class="card">' +
      (has
        ? '<div class="success-box">Reprise possible' +
          (state.profile.prenom
            ? " — " + escapeHtml(state.profile.prenom)
            : "") +
          "</div>" +
          '<div class="btn-group">' +
          '<button type="button" class="btn btn-primary btn-block" data-action="go-dashboard">Reprendre</button>' +
          '<button type="button" class="btn btn-ghost btn-block" data-action="go-discovery">Relancer la découverte</button>' +
          "</div>"
        : '<div class="btn-group">' +
          '<button type="button" class="btn btn-primary btn-block" data-action="start">Commencer</button>' +
          '<button type="button" class="btn btn-ghost btn-block" data-action="reopen">J\'ai déjà un code</button>' +
          "</div>") +
      "</div>"
    );
  }

  function renderConsent() {
    return (
      '<p class="eyebrow">Avant de commencer</p><h1>Consentement</h1>' +
      '<p class="lead">Usage pédagogique. Pas de surveillance RH.</p>' +
      '<div class="card text-sm"><ul class="list-clean">' +
      "<li>Conversation de découverte (écrit / oral)</li>" +
      "<li>Profil d'adaptation pour l'agent formateur</li>" +
      "<li>Exercices et suivi J+30</li></ul></div>" +
      '<div class="warning-box">Interdit : données clients, santé, mots de passe, finance nominative.</div>' +
      '<div class="form-group"><label class="checkbox-option">' +
      '<input type="checkbox" id="consent-check" /><span>J\'accepte l\'usage pédagogique de mes données de parcours.</span></label></div>' +
      '<div class="btn-group"><button type="button" class="btn btn-primary btn-block" data-action="accept-consent" disabled id="btn-consent">Continuer</button></div>'
    );
  }

  function renderAccess() {
    return (
      '<p class="eyebrow">Accès</p><h1>Créer mon parcours</h1>' +
      '<div class="card">' +
      '<div class="form-group"><label>Prénom (optionnel)</label><input type="text" id="prenom" value="' +
      escapeHtml(state.profile.prenom || "") +
      '" /></div>' +
      '<div class="form-group"><label>Code session formateur (optionnel)</label><input type="text" id="session" value="' +
      escapeHtml(state.sessionId || "") +
      '" /></div>' +
      '<div class="form-group"><label>PIN (4–6 chiffres)</label><input type="password" id="pin" inputmode="numeric" maxlength="6" /></div>' +
      '<div class="form-group"><label>Confirmer PIN</label><input type="password" id="pin2" inputmode="numeric" maxlength="6" /></div></div>' +
      '<div class="btn-group"><button type="button" class="btn btn-primary btn-block" data-action="create-access">Créer et démarrer la conversation</button></div>'
    );
  }

  function renderReopen() {
    return (
      '<p class="eyebrow">Reprendre</p><h1>Ouvrir mon parcours</h1>' +
      '<div class="card">' +
      '<div class="form-group"><label>Code</label><input type="text" id="code" maxlength="6" style="text-transform:uppercase" /></div>' +
      '<div class="form-group"><label>PIN</label><input type="password" id="pin" inputmode="numeric" maxlength="6" /></div></div>' +
      '<div class="btn-group">' +
      '<button type="button" class="btn btn-primary btn-block" data-action="open-access">Ouvrir</button>' +
      '<button type="button" class="btn btn-ghost btn-block" data-action="start">Nouveau</button></div>'
    );
  }

  function ensureDiscoveryStarted() {
    if (state.discoveryTurns && state.discoveryTurns.length) return;
    var opening = ArchipelAgent.discoveryOpening();
    state.discoveryTurns = [
      {
        role: "agent",
        text: opening.text,
        itemId: opening.itemId,
        at: new Date().toISOString()
      }
    ];
    state.discoveryCurrentItemId = opening.itemId;
    state.discoveryItemsCovered = [];
    state.channelUsage = state.channelUsage || { written: 0, oral: 0 };
    persist();
  }

  function renderDiscoveryChat() {
    ensureDiscoveryStarted();
    return (
      '<p class="eyebrow">Découverte · conversation</p>' +
      "<h1>Dialogue libre</h1>" +
      '<p class="lead text-sm">Interview souple, un peu ludique. Champ libre + micro. Pause, « je passe » ou « je ne comprends pas » : tout est permis.</p>' +
      '<div class="chat" id="chat-log">' +
      renderChatMessages(state.discoveryTurns) +
      "</div>" +
      (state.discoveryDone
        ? '<div class="btn-group"><button type="button" class="btn btn-primary btn-block" data-action="go-synthese">Voir ma carte mentale</button></div>'
        : renderComposer())
    );
  }

  function renderDiscoverySynthese() {
    var built = buildAdaptationProfile({
      turns: state.discoveryTurns,
      channelUsage: state.channelUsage,
      itemsCovered: state.discoveryItemsCovered
    });
    state.adaptation = built;
    var cards = (built.summaryCards || [])
      .map(function (c) {
        return (
          '<div class="mindmap-cell"><div class="k">' +
          escapeHtml(c.k) +
          '</div><div class="v">' +
          escapeHtml(c.v || "—") +
          "</div></div>"
        );
      })
      .join("");
    return (
      '<p class="eyebrow">Carte mentale</p>' +
      "<h1>Comment l'archipel s'adaptera</h1>" +
      '<p class="lead">Issu de votre conversation réelle (écrit + oral mesurés).</p>' +
      '<div class="card"><div class="mindmap-grid">' +
      cards +
      "</div></div>" +
      '<div class="card text-sm"><h3>Observations</h3><ul class="list-clean">' +
      (built.observations || [])
        .map(function (o) {
          return "<li>" + escapeHtml(o) + "</li>";
        })
        .join("") +
      "</ul></div>" +
      '<div class="card text-sm"><h3>Prompt agent formateur</h3>' +
      '<p class="text-muted mt-8" style="white-space:pre-wrap;font-size:0.85rem">' +
      escapeHtml(built.agentInstructions || "") +
      "</p></div>" +
      '<div class="btn-group">' +
      '<button type="button" class="btn btn-primary btn-block" data-action="validate-discovery">Valider et ouvrir le parcours</button>' +
      '<button type="button" class="btn btn-ghost btn-block" data-action="go-discovery">Reprendre la conversation</button></div>'
    );
  }

  function renderDashboard() {
    var completed = Object.values(state.islandProgress).filter(function (p) {
      return p.status === "done";
    }).length;
    var total = ARCHIPEL_DATA.islands.length;
    var pct = Math.round((completed / total) * 100) || 0;
    var oral =
      state.adaptation && state.adaptation.oralShare != null
        ? state.adaptation.oralShare + "% oral"
        : "";
    return (
      '<p class="eyebrow">Parcours</p>' +
      "<h1>Bonjour" +
      (state.profile.prenom ? " " + escapeHtml(state.profile.prenom) : "") +
      "</h1>" +
      (oral
        ? '<p class="lead">Canal observé : ' + escapeHtml(oral) + "</p>"
        : '<p class="lead">Fil rouge personnalisé.</p>') +
      '<div class="card"><div class="flex-between"><strong>Îles</strong><span class="tag">' +
      completed +
      "/" +
      total +
      '</span></div><div class="progress-bar"><div class="progress-fill" style="width:' +
      pct +
      '%"></div></div></div>' +
      '<div class="islands-grid">' +
      ARCHIPEL_DATA.islands
        .map(function (isle) {
          var prog = state.islandProgress[isle.id];
          var status = (prog && prog.status) || "todo";
          return (
            '<button type="button" class="island-card ' +
            status +
            '" data-action="open-island" data-id="' +
            isle.id +
            '"><span class="island-emoji">' +
            isle.emoji +
            '</span><span class="island-name">' +
            isle.name +
            "</span></button>"
          );
        })
        .join("") +
      "</div>" +
      '<div class="card mt-16"><div class="btn-group">' +
      '<button type="button" class="btn btn-primary btn-block" data-action="go-trainer-chat">💬 Dialogue formateur</button>' +
      '<button type="button" class="btn btn-ghost btn-block" data-action="go-carnet">📒 Carnet</button>' +
      '<button type="button" class="btn btn-ghost btn-block" data-action="go-j30">📅 J+30</button></div></div>'
    );
  }

  function ensureTrainerStarted() {
    if (state.trainerTurns && state.trainerTurns.length) return;
    var next = ArchipelAgent.trainerNext(state);
    state.trainerTurns = [
      {
        role: "agent",
        text: next.text,
        islandId: next.islandId,
        at: new Date().toISOString()
      }
    ];
    persist();
  }

  function renderTrainerChat() {
    ensureTrainerStarted();
    return (
      '<p class="eyebrow">Agent formateur</p>' +
      "<h1>Dialogue de formation</h1>" +
      '<p class="lead text-sm">Même logique : questions dynamiques, métier + personnalité + item de compétence, champ libre écrit ou oral.</p>' +
      '<div class="chat" id="chat-log">' +
      renderChatMessages(state.trainerTurns) +
      "</div>" +
      renderComposer()
    );
  }

  function renderIslandsPath() {
    return (
      '<p class="eyebrow">Carte</p><h1>Les 6 îles</h1>' +
      '<div class="path">' +
      ARCHIPEL_DATA.islands
        .map(function (isle) {
          var prog = state.islandProgress[isle.id];
          var status = (prog && prog.status) || "todo";
          return (
            '<button type="button" class="isl ' +
            status +
            '" data-action="open-island" data-id="' +
            isle.id +
            '"><b>' +
            isle.emoji +
            " " +
            isle.number +
            ". " +
            isle.name +
            '</b><span class="mut"><i class="dot"></i>' +
            (status === "done" ? "Acquis" : "À explorer") +
            "</span></button>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function renderIslandDetail() {
    var isle = ARCHIPEL_DATA.islands.find(function (i) {
      return i.id === currentIslandId;
    });
    if (!isle) return "<p>Île introuvable.</p>";
    var prog = state.islandProgress[isle.id] || { answers: {} };
    var answers = prog.answers || {};
    return (
      '<div class="text-center mb-16"><span style="font-size:2.5rem">' +
      isle.emoji +
      "</span><h1>" +
      isle.name +
      "</h1></div>" +
      '<div class="card"><h3>Mission</h3><p class="text-sm">' +
      escapeHtml(isle.mission) +
      "</p></div>" +
      '<div class="card"><h3>' +
      escapeHtml(isle.exercice.titre) +
      '</h3><p class="text-sm mb-16">' +
      escapeHtml(isle.exercice.consigne) +
      "</p>" +
      isle.exercice.questions
        .map(function (q) {
          var val = answers[q.id] || "";
          return (
            '<div class="form-group"><label>' +
            escapeHtml(q.label) +
            '</label><textarea data-answer="' +
            q.id +
            '">' +
            escapeHtml(val) +
            "</textarea></div>"
          );
        })
        .join("") +
      '</div><div class="btn-group">' +
      '<button type="button" class="btn btn-primary btn-block" data-action="save-island">Enregistrer</button>' +
      '<button type="button" class="btn btn-ghost btn-block" data-action="mark-done">Terminé</button>' +
      '<button type="button" class="btn btn-ghost btn-block" data-action="go-trainer-chat">Continuer en dialogue</button></div>'
    );
  }

  function renderCarnet() {
    return (
      '<p class="eyebrow">Carnet</p><h1>Traces</h1>' +
      '<div class="card"><h3>Plan d\'action</h3>' +
      [0, 1, 2]
        .map(function (i) {
          return (
            '<div class="form-group"><label>Action ' +
            (i + 1) +
            '</label><input type="text" data-action-plan="' +
            i +
            '" value="' +
            escapeHtml(state.planActions[i] || "") +
            '" /></div>'
          );
        })
        .join("") +
      '<button type="button" class="btn btn-ghost btn-block" data-action="save-plan">Enregistrer</button></div>'
    );
  }

  function renderCompetences() {
    return (
      '<p class="eyebrow">Bilan</p><h1>Compétences</h1>' +
      ARCHIPEL_DATA.islands
        .map(function (isle) {
          var levels = state.competenceLevels[isle.id] || { self: 0 };
          return (
            '<div class="card"><div class="flex-between"><strong>' +
            isle.emoji +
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

  // ---------- Formateur : session + synthèse ----------
  var formateurCache = {
    list: null,
    agg: null,
    report: null,
    geminiText: null,
    source: "demo",
    tab: "vue"
  };

  function getSessionId() {
    return (state.sessionId || "demo").trim() || "demo";
  }

  async function loadFormateurParticipants() {
    var sessionId = getSessionId();
    var list = [];
    var source = "demo";
    if (window.FirebaseLayer && FirebaseLayer.status() === "cloud") {
      try {
        var cloud = await FirebaseLayer.cloudSessionProgress(sessionId);
        if (cloud && cloud.length) {
          list = cloud;
          source = "cloud";
        }
      } catch (e) {
        console.warn("Session cloud", e);
      }
    }
    // Toujours inclure le parcours local s'il appartient à la session
    if (state.code && (state.sessionId || "demo") === sessionId) {
      var localDone = Object.values(state.islandProgress || {}).filter(function (p) {
        return p && p.status === "done";
      }).length;
      var localRow = {
        code: state.code,
        islandsDone: localDone,
        oralShare: state.adaptation && state.adaptation.oralShare != null ? state.adaptation.oralShare : null,
        levels: state.competenceLevels || {},
        j30: !!(state.j30 && (state.j30.done || state.j30.date)),
        metier: state.adaptation && state.adaptation.profile && state.adaptation.profile.quotidien_metier
          ? state.adaptation.profile.quotidien_metier.profile
          : "",
        frein: state.adaptation && state.adaptation.profile && state.adaptation.profile.rapport_blocage
          ? state.adaptation.profile.rapport_blocage.profile
          : "",
        attente: state.adaptation && state.adaptation.profile && state.adaptation.profile.objectif_attente
          ? state.adaptation.profile.objectif_attente.profile
          : "",
        updatedAt: state.updatedAt,
        sessionId: sessionId
      };
      var already = list.some(function (p) { return p.code === localRow.code; });
      if (!already) list = [localRow].concat(list);
      if (source === "demo" && list.length === 1) source = "local";
    }
    if (!list.length && window.ArchipelInsights) {
      list = ArchipelInsights.demoParticipants(sessionId);
      source = "demo";
    }
    formateurCache.list = list;
    formateurCache.source = source;
    formateurCache.agg = window.ArchipelInsights
      ? ArchipelInsights.aggregate(list)
      : { count: list.length, completionPct: 0, avgIslandsDone: 0, avgOralShare: null, j30Pct: 0, islandHits: {}, topMetiers: [], topFreins: [], topAttentes: [], domain: "general", participants: list };
    if (!formateurCache.report && window.ArchipelInsights) {
      formateurCache.report = ArchipelInsights.ruleBasedReport(formateurCache.agg);
    }
    return formateurCache;
  }

  function renderFormateur() {
    // Chargement async : premier rendu peut être vide, puis refresh
    if (!formateurCache.list) {
      loadFormateurParticipants().then(function () { render(); });
      return (
        '<p class="eyebrow">Formateur</p><h1>Session &amp; synthèse</h1>' +
        '<p class="lead">Chargement de la cohorte…</p>'
      );
    }
    var agg = formateurCache.agg;
    var srcLabel = formateurCache.source === "cloud"
      ? "Cloud"
      : formateurCache.source === "local"
        ? "Cet appareil"
        : "Démo";
    var heat = "";
    var ids = (window.ArchipelInsights && ArchipelInsights.ISLAND_IDS) || ["comprendre","dialoguer","produire","evaluer","automatiser","transformer"];
    var maxHit = 1;
    ids.forEach(function (id) {
      var h = (agg.islandHits && agg.islandHits[id]) || 0;
      if (h > maxHit) maxHit = h;
    });
    ids.forEach(function (id) {
      var h = (agg.islandHits && agg.islandHits[id]) || 0;
      var cls = h <= maxHit * 0.34 ? "low" : h >= maxHit * 0.75 ? "high" : "";
      heat +=
        '<div class="heat-cell ' + cls + '"><strong>' + h + "</strong>" + escapeHtml(id) + "</div>";
    });
    var pills = function (arr) {
      if (!arr || !arr.length) return '<span class="text-muted text-sm">Pas encore assez de signal</span>';
      return (
        '<div class="tag-cloud">' +
        arr
          .map(function (x) {
            return '<span class="tag-pill">' + escapeHtml(x.word) + " · " + x.n + "</span>";
          })
          .join("") +
        "</div>"
      );
    };
    var rows = (agg.participants || [])
      .map(function (p) {
        var pct = Math.round((100 * (p.islandsDone || 0)) / 6);
        return (
          '<div class="participant-row">' +
          '<div class="code">' + escapeHtml(p.code) + "</div>" +
          '<div>' +
          '<div>' + (p.islandsDone || 0) + "/6 îles" +
          (p.oralShare != null ? " · " + p.oralShare + "% oral" : "") +
          (p.j30 ? " · J+30" : "") +
          "</div>" +
          '<div class="mini-bar"><span style="width:' + pct + '%"></span></div>' +
          (p.metier ? '<div class="text-sm text-muted">' + escapeHtml(String(p.metier).slice(0, 60)) + "</div>" : "") +
          "</div>" +
          '<div class="text-sm">' + pct + "%</div>" +
          "</div>"
        );
      })
      .join("");

    var report = formateurCache.report;
    var synthHtml = "";
    if (formateurCache.geminiText) {
      synthHtml =
        '<div class="synthesis-box">' + escapeHtml(formateurCache.geminiText) + "</div>" +
        '<p class="f-note">Source : Gemini · agrégats anonymisés uniquement</p>';
    } else if (report) {
      synthHtml =
        '<div class="synthesis-box">' +
        "<strong>Lecture rapide</strong>\n" +
        report.pedagogy.map(function (l) { return "• " + l; }).join("\n") +
        "\n\n<strong>Pour l'entreprise</strong>\n" +
        report.company.map(function (l) { return "• " + l; }).join("\n") +
        "\n\n<strong>Idées d'applications</strong>\n" +
        report.apps
          .map(function (a) {
            return "▸ " + a.title + "\n  " + a.idea;
          })
          .join("\n\n") +
        "</div>" +
        '<p class="f-note">Source : règles locales (disponible hors ligne). Lancez Gemini pour une version rédigée sur-mesure.</p>';
    }

    return (
      '<p class="eyebrow">Formateur</p>' +
      '<div class="f-hero">' +
      "<div><h1 style=\"margin:0 0 4px\">Session &amp; synthèse</h1>" +
      '<span class="badge-demo">' + srcLabel + "</span></div>" +
      '<div class="session-field">' +
      '<label class="text-sm text-muted" for="f-session">Code session</label>' +
      '<input type="text" id="f-session" value="' + escapeHtml(getSessionId()) + '" maxlength="32" />' +
      '<button type="button" class="btn btn-ghost" data-action="f-apply-session">OK</button>' +
      "</div></div>" +
      '<div class="stat-grid">' +
      '<div class="stat-card"><div class="stat-value">' + agg.count + '</div><div class="stat-label">Participants</div></div>' +
      '<div class="stat-card"><div class="stat-value">' + agg.completionPct + '%</div><div class="stat-label">Complétion îles</div></div>' +
      '<div class="stat-card"><div class="stat-value">' + (agg.avgOralShare != null ? agg.avgOralShare + "%" : "—") + '</div><div class="stat-label">Oral moyen</div></div>' +
      '<div class="stat-card"><div class="stat-value">' + agg.j30Pct + '%</div><div class="stat-label">J+30 renseigné</div></div>' +
      "</div>" +
      '<div class="f-actions">' +
      '<button type="button" class="btn btn-ghost" data-action="f-refresh">Actualiser</button>' +
      '<button type="button" class="btn btn-primary" data-action="f-synthesis-rules">Synthèse rapide</button>' +
      '<button type="button" class="btn btn-primary" data-action="f-synthesis-gemini">Gemini</button>' +
      '<button type="button" class="btn btn-ghost" data-action="f-copy-prompt">Copier prompt</button>' +
      "</div>" +
      '<div class="f-section card"><h2>Îles abordées</h2><div class="island-heat">' + heat + "</div></div>" +
      '<div class="f-section card"><h2>Signaux (mots-clés)</h2>' +
      '<p class="text-sm text-muted">Métiers</p>' + pills(agg.topMetiers) +
      '<p class="text-sm text-muted" style="margin-top:10px">Freins</p>' + pills(agg.topFreins) +
      '<p class="text-sm text-muted" style="margin-top:10px">Attentes</p>' + pills(agg.topAttentes) +
      "</div>" +
      '<div class="f-section card"><h2>Participants</h2>' +
      (rows || '<p class="text-muted">Aucun participant pour cette session.</p>') +
      "</div>" +
      '<div class="f-section"><h2>Synthèse &amp; suites</h2>' + synthHtml + "</div>"
    );
  }

  function renderFormateurExport() {
    var agg = formateurCache.agg;
    return (
      '<p class="eyebrow">Formateur</p><h1>Exports</h1>' +
      '<p class="lead">Données anonymisées (codes, agrégats). Aucun PIN, aucun nom.</p>' +
      '<div class="f-actions">' +
      '<button type="button" class="btn btn-primary" data-action="export-json">Export parcours local</button>' +
      '<button type="button" class="btn btn-ghost" data-action="export-session-json">Export session (agrégat)</button>' +
      '<button type="button" class="btn btn-ghost" data-action="f-copy-prompt">Copier prompt Gemini</button>' +
      "</div>" +
      (agg
        ? '<div class="card text-sm"><strong>Session</strong> ' +
          escapeHtml(getSessionId()) +
          " · " +
          agg.count +
          " participant(s) · complétion " +
          agg.completionPct +
          "%</div>"
        : '<p class="text-muted">Ouvrez d\'abord « Session & synthèse » pour charger la cohorte.</p>')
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
      if (state.discoveryPaused && /j.y\s+suis|je\s+reviens|c.est\s+reparti|on\s+reprend|\bgo\b|je\s+continue|c.est\s+bon/i.test(text)) {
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
            (document.getElementById("j30-comment") &&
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
      case "export-session-json": {
        if (!formateurCache.agg) {
          await loadFormateurParticipants();
        }
        var payload = {
          sessionId: getSessionId(),
          exportedAt: new Date().toISOString(),
          source: formateurCache.source,
          aggregate: formateurCache.agg,
          report: formateurCache.report,
          gemini: formateurCache.geminiText || null
        };
        var blobS = new Blob([JSON.stringify(payload, null, 2)], {
          type: "application/json"
        });
        var aS = document.createElement("a");
        aS.href = URL.createObjectURL(blobS);
        aS.download = "archipel-session-" + getSessionId() + ".json";
        aS.click();
        break;
      }
      case "f-apply-session": {
        var inp = document.getElementById("f-session");
        var sid = (inp && inp.value.trim()) || "demo";
        state.sessionId = sid.toUpperCase();
        formateurCache.list = null;
        formateurCache.report = null;
        formateurCache.geminiText = null;
        await persist();
        await loadFormateurParticipants();
        render();
        break;
      }
      case "f-refresh": {
        formateurCache.list = null;
        formateurCache.report = null;
        formateurCache.geminiText = null;
        await loadFormateurParticipants();
        render();
        break;
      }
      case "f-synthesis-rules": {
        if (!formateurCache.agg) await loadFormateurParticipants();
        if (window.ArchipelInsights) {
          formateurCache.report = ArchipelInsights.ruleBasedReport(formateurCache.agg);
          formateurCache.geminiText = null;
        }
        render();
        break;
      }
      case "f-copy-prompt": {
        if (!formateurCache.agg) await loadFormateurParticipants();
        if (!window.ArchipelInsights) break;
        var prompt = ArchipelInsights.buildGeminiPrompt(formateurCache.agg);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(prompt);
          alert("Prompt Gemini copié dans le presse-papiers.");
        } else {
          prompt("Copiez ce prompt :\n\n" + prompt.slice(0, 500) + "…");
        }
        break;
      }
      case "f-synthesis-gemini": {
        if (!formateurCache.agg) await loadFormateurParticipants();
        if (!window.ArchipelInsights) break;
        try {
          var result = await ArchipelInsights.callGemini(formateurCache.agg);
          formateurCache.geminiText = result.text;
          formateurCache.report = formateurCache.report || ArchipelInsights.ruleBasedReport(formateurCache.agg);
          render();
        } catch (err) {
          console.warn(err);
          // Fallback : règles + prompt à coller
          formateurCache.report = ArchipelInsights.ruleBasedReport(formateurCache.agg);
          var p2 = ArchipelInsights.buildGeminiPrompt(formateurCache.agg);
          alert(
            "Gemini non disponible (" +
              (err && err.message ? err.message : err) +
              ").\n\nUne synthèse locale est affichée. Vous pouvez aussi coller le prompt dans Google AI Studio (bouton Copier prompt)."
          );
          render();
          try {
            if (navigator.clipboard) await navigator.clipboard.writeText(p2);
          } catch (e2) {}
        }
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
