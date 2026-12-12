window.__ARCHIPEL_APP_PARTS__ = [];
window.__ARCHIPEL_APP_PARTS__.push(`/**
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

  /** Réduit les répétitions typiques de la reconnaissance vocale (« oui oui oui », phrases doublées). */
  function collapseSpeechRepeats(text) {
    if (!text) return "";
    var s = String(text).replace(/\s+/g, " ").trim();
    // Mot répété 2+ fois d'affilée
    s = s.replace(/\b([A-Za-zÀ-ÿ0-9']{1,40})(\s+\1\b)+/gi, "$1");
    // Petite phrase (2 à 5 mots) répétée d'affilée
    s = s.replace(
      /\b((?:[A-Za-zÀ-ÿ0-9']+\s+){1,4}[A-Za-zÀ-ÿ0-9']+)(\s+\1\b)+/gi,
      "$1"
    );
    return s.trim();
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

    var committed = input.value || "";
    if (committed && !/\s$/.test(committed)) committed += " ";
    var lastFinalNormalized = "";
    var restartTimer = null;

    recognition.onresult = function (event) {
      var interim = "";
      var finalChunk = "";
      for (var i = event.resultIndex; i < event.results.length; i++) {
        var r = event.results[i];
        if (r.isFinal) finalChunk += r[0].transcript;
        else interim += r[0].transcript;
      }
      if (finalChunk) {
        var cleaned = collapseSpeechRepeats(finalChunk);
        if (cleaned) {
          var norm = cleaned.toLowerCase();
          var alreadyAtEnd =
            committed.toLowerCase().indexOf(norm, Math.max(0, committed.length - norm.length - 4)) >= 0;
          // Ignore doublon exact (même final renvoyé après un restart continuous)
          if (norm !== lastFinalNormalized && !alreadyAtEnd) {
            committed += cleaned;
            if (!/\s$/.test(committed)) committed += " ";
            lastFinalNormalized = norm;
          }
        }
        input.value = committed;
      } else {
        // Interim : on affiche sans coller dans committed (évite les triples)
        input.value = committed + collapseSpeechRepeats(interim);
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
      // "no-speech" / "aborted" : on laisse onend gérer le restart si besoin
      if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
        stopMic();
        updateMicButton();
      }
    };

    recognition.onend = function () {
      if (restartTimer) {
        clearTimeout(restartTimer);
        restartTimer = null;
      }
      // Petit délai pour éviter les redémarrages en cascade qui rejouent le même final
      if (inputMode === "oral" && isListening && recognition) {
        restartTimer = setTimeout(function () {
          restartTimer = null;
          if (inputMode !== "oral" || !isListening || !recognition) return;
          try {
            recognition.start();
          } catch (e) {
            isListening = false;
            updateMicButton();
          }
        }, 280);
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
`);
