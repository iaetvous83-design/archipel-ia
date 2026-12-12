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
    accessKey: null,
    sessionId: null,
    sessionMeta: null,
    demoStartedAt: null,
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
    trainerTurns: [],
    profile: { prenom: "", metier: "" },
    updatedAt: null
  };

  var trainerUi = {
    mode: "login",
    error: "",
    sessions: [],
    profile: null
  };

  var state = loadState();
  var currentView = "welcome";
  var currentIslandId = null;
  var inputMode = "written";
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
    if (
      (state.accessKey || (state.code && state.pinHash)) &&
      window.FirebaseLayer
    ) {
      try {
        await FirebaseLayer.cloudSave(participantPayload());
      } catch (e) {
        console.warn("Sync cloud", e);
      }
    }
    updateChrome();
  }

  function participantPayload() {
    // consentAt doit être une string pour les règles Firestore (validParticipantDoc)
    var consentAt =
      state.consented && state.updatedAt
        ? state.updatedAt
        : new Date().toISOString();
    return {
      code: state.code,
      pinHash: state.pinHash,
      accessKey: state.accessKey,
      sessionId: state.sessionId || "demo",
      consentAt: consentAt,
      discoveryTurns: state.discoveryTurns || [],
      discoveryItemsCovered: state.discoveryItemsCovered || [],
      discoveryCurrentItemId: state.discoveryCurrentItemId || null,
      discoveryDone: !!state.discoveryDone,
      channelUsage: state.channelUsage || { written: 0, oral: 0 },
      masteryChecks: state.masteryChecks || {},
      adaptation: state.adaptation,
      competenceLevels: state.competenceLevels || {},
      islandProgress: state.islandProgress || {},
      livrables: state.livrables || [],
      planActions: state.planActions || ["", "", ""],
      timeMeasures: state.timeMeasures || [],
      roadmap: state.roadmap,
      j30: state.j30,
      trainerTurns: state.trainerTurns || [],
      profile: state.profile || { prenom: "", metier: "" },
      updatedAt: state.updatedAt
    };
  }

  /** Affiche une erreur visible dans le formulaire (et en alert de secours) */
  function showAccessError(message) {
    var box = document.getElementById("access-error");
    if (box) {
      box.hidden = false;
      box.textContent = message;
      box.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    try {
      alert(message);
    } catch (e) {}
  }

  function clearAccessError() {
    var box = document.getElementById("access-error");
    if (box) {
      box.hidden = true;
      box.textContent = "";
    }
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
    if (role === "trainer") {
      trainerUi.error = "";
      var u = window.FirebaseLayer && FirebaseLayer.currentTrainerUser();
      trainerUi.mode = u ? "workspace" : "login";
      navigate("formateur");
    } else {
      navigate(
        state.discoveryDone || (state.discoveryTurns && state.discoveryTurns.length > 2)
          ? "dashboard"
          : "welcome"
      );
    }
  }

  /** Démo ESSAI : contenu restreint (pas de limite de temps) */
  var DEMO_MAX_DISCOVERY_ITEMS = 4;
  var DEMO_ALLOWED_ISLANDS = ["comprendre"];

  function isDemoSession() {
    return !!(
      state.sessionMeta && state.sessionMeta.isDemo
    ) || (window.FirebaseLayer && FirebaseLayer.isDemoCode(state.sessionId));
  }

  function demoBannerHtml() {
    if (!isDemoSession()) return "";
    return (
      '<div class="warning-box" role="status">Mode démo (code <strong>ESSAI</strong>) — aperçu limité : ' +
      "quelques questions de découverte, puis la première île seulement. " +
      "Pour le parcours complet (toutes les îles), utilisez le code session de votre formateur.</div>"
    );
  }

  function isIslandLockedInDemo(islandId) {
    if (!isDemoSession()) return false;
    return DEMO_ALLOWED_ISLANDS.indexOf(islandId) < 0;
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
    s = s.replace(/\b([A-Za-zÀ-ÿ0-9']{1,40})(\s+\1\b)+/gi, "$1");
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
          if (norm !== lastFinalNormalized && !alreadyAtEnd) {
            committed += cleaned;
            if (!/\s$/.test(committed)) committed += " ";
            lastFinalNormalized = norm;
          }
        }
        input.value = committed;
      } else {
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

    if (
      currentView === "discovery" ||
      currentView === "trainer-chat" ||
      currentView === "island"
    ) {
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
          '<button type="button" class="btn btn-primary btn-block" data-action="start">Commencer (code formateur)</button>' +
          '<button type="button" class="btn btn-ghost btn-block" data-action="reopen">Reprendre mon parcours</button>' +
          '<button type="button" class="btn btn-ghost btn-block" data-action="start-demo">Essayer la démo (code ESSAI)</button>' +
          "</div>") +
      "</div>" +
      '<p class="text-sm text-muted" style="margin-top:12px;text-align:center">Accès formation : code session fourni par votre formateur.<br/>Démo libre (découverte courte + 1ʳᵉ île) : code <strong>ESSAI</strong>.</p>'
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
      '<p class="lead text-sm">Votre parcours est identifié par <strong>prénom + code session + PIN</strong>. Deux personnes de la même session peuvent partager le même PIN.</p>' +
      '<div id="access-error" class="warning-box" hidden role="alert"></div>' +
      '<div class="card">' +
      '<div class="form-group"><label>Prénom <span class="text-muted">(obligatoire)</span></label><input type="text" id="prenom" autocomplete="given-name" value="' +
      escapeHtml(state.profile.prenom || "") +
      '" placeholder="Ex. Claire" /></div>' +
      '<div class="form-group"><label>Code session formateur</label><input type="text" id="session" value="' +
      escapeHtml(state.sessionId || "") +
      '" placeholder="Ex. ACME-MARS ou ESSAI" /></div>' +
      '<div class="form-group"><label>PIN (4–6 chiffres)</label><input type="password" id="pin" inputmode="numeric" maxlength="6" autocomplete="new-password" /></div>' +
      '<div class="form-group"><label>Confirmer PIN</label><input type="password" id="pin2" inputmode="numeric" maxlength="6" autocomplete="new-password" /></div></div>' +
      '<p class="text-sm text-muted">Sans code formateur : utilisez <strong>ESSAI</strong> (démo : découverte courte + 1ʳᵉ île).</p>' +
      '<div class="btn-group"><button type="button" class="btn btn-primary btn-block" data-action="create-access">Créer et démarrer la conversation</button></div>'
    );
  }

  function renderReopen() {
    return (
      '<p class="eyebrow">Reprendre</p><h1>Ouvrir mon parcours</h1>' +
      '<p class="lead text-sm">Saisissez le <strong>même prénom</strong>, le <strong>code session</strong> et le <strong>PIN</strong> utilisés à la création. L’identifiant est calculé localement (aucun PIN stocké en clair).</p>' +
      '<div id="access-error" class="warning-box" hidden role="alert"></div>' +
      '<div class="card">' +
      '<div class="form-group"><label>Prénom</label><input type="text" id="prenom" autocomplete="given-name" placeholder="Ex. Claire" /></div>' +
      '<div class="form-group"><label>Code session</label><input type="text" id="session" placeholder="Ex. ACME-MARS ou ESSAI" /></div>' +
      '<div class="form-group"><label>PIN (4–6 chiffres)</label><input type="password" id="pin" inputmode="numeric" maxlength="6" autocomplete="current-password" /></div></div>' +
      '<div class="btn-group">' +
      '<button type="button" class="btn btn-primary btn-block" data-action="open-access">Ouvrir</button>' +
      '<button type="button" class="btn btn-ghost btn-block" data-action="start">Nouveau parcours</button></div>'
    );
  }

  var discoveryBootPromise = null;

  function ensureDiscoveryStarted() {
    if (state.discoveryTurns && state.discoveryTurns.length) return;
    if (discoveryBootPromise) return;
    state.discoveryTurns = [];
    state.discoveryCurrentItemId = "ouverture";
    state.discoveryItemsCovered = state.discoveryItemsCovered || [];
    state.channelUsage = state.channelUsage || { written: 0, oral: 0 };
    state.discoveryBooting = true;
    discoveryBootPromise = ArchipelAgent.discoveryOpening()
      .then(function (opening) {
        state.discoveryBooting = false;
        discoveryBootPromise = null;
        state.discoveryTurns = [
          {
            role: "agent",
            text: opening.text,
            itemId: opening.itemId || "ouverture",
            conduct: opening.conduct || "opening",
            source: "gemini",
            at: new Date().toISOString()
          }
        ];
        state.discoveryCurrentItemId = opening.itemId || "ouverture";
        return persist().then(function () {
          if (currentView === "discovery") render();
        });
      })
      .catch(function (err) {
        state.discoveryBooting = false;
        discoveryBootPromise = null;
        state.discoveryTurns = [
          {
            role: "agent",
            text:
              "Je n'arrive pas à joindre l'assistant pour le moment (" +
              (err && err.message ? err.message : "erreur réseau") +
              "). Vérifiez la connexion puis rechargez la page, ou réessayez dans un instant.",
            conduct: "error",
            at: new Date().toISOString()
          }
        ];
        if (currentView === "discovery") render();
      });
  }

  function renderDiscoveryChat() {
    ensureDiscoveryStarted();
    var waiting = !!state.discoveryBooting || !!state.chatWaiting;
    return (
      '<p class="eyebrow">Découverte · conversation</p>' +
      "<h1>Dialogue libre</h1>" +
      '<p class="lead text-sm">Interview souple avec l\'assistant. Champ libre + micro. Pause, « je passe » ou « je ne comprends pas » : tout est permis.</p>' +
      demoBannerHtml() +
      '<div class="chat" id="chat-log">' +
      renderChatMessages(state.discoveryTurns) +
      (waiting
        ? '<div class="chat-msg agent"><div class="chat-meta">Assistant</div><div class="chat-bubble">… l\'assistant réfléchit</div></div>'
        : "") +
      "</div>" +
      (state.discoveryDone
        ? '<div class="btn-group"><button type="button" class="btn btn-primary btn-block" data-action="go-synthese">Voir ma carte mentale</button></div>'
        : waiting
          ? '<p class="text-sm text-muted" style="text-align:center">En attente de la réponse…</p>'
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
    var contact = "";
    if (state.sessionMeta && state.sessionMeta.trainerEmail) {
      var mail = state.sessionMeta.trainerEmail;
      var subj = encodeURIComponent(
        "Archipel IA — question (session " + (state.sessionId || "") + ")"
      );
      var body = encodeURIComponent(
        "Bonjour,\n\nSession : " +
          (state.sessionId || "") +
          "\nPrénom parcours : " +
          (state.profile.prenom || "") +
          "\nCode court : " +
          (state.code || "") +
          "\n\nMa question :\n"
      );
      contact =
        '<div class="card text-sm" style="margin-top:12px"><strong>Contacter le formateur</strong><p class="text-muted">' +
        escapeHtml(state.sessionMeta.trainerName || "") +
        " — " +
        escapeHtml(mail) +
        '</p><a class="btn btn-ghost btn-block" href="mailto:' +
        escapeHtml(mail) +
        "?subject=" +
        subj +
        "&body=" +
        body +
        '">Envoyer un email</a>' +
        '<p class="text-sm text-muted" style="margin-top:8px">En envoyant un email, vous communiquez votre adresse et le contenu du message au formateur. Traitement hors de cette application (RGPD : base d’intérêt légitime pédagogique / exécution de la formation). N’y mettez pas de données sensibles (santé, mots de passe, clients).</p></div>';
    }
    return (
      demoBannerHtml() +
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
      contact +
      '<div class="islands-grid">' +
      ARCHIPEL_DATA.islands
        .map(function (isle) {
          var prog = state.islandProgress[isle.id];
          var status = (prog && prog.status) || "todo";
          var locked = isIslandLockedInDemo(isle.id);
          return (
            '<button type="button" class="island-card ' +
            status +
            (locked ? " locked" : "") +
            '" data-action="open-island" data-id="' +
            isle.id +
            '"' +
            (locked ? " disabled title=\"Démo ESSAI : seule la première île (Comprendre) est ouverte\"" : "") +
            '><span class="island-emoji">' +
            isle.emoji +
            '</span><span class="island-name">' +
            isle.name +
            (locked ? " 🔒" : "") +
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

  var trainerBootPromise = null;

  function ensureTrainerStarted() {
    if (state.trainerTurns && state.trainerTurns.length) return;
    if (trainerBootPromise) return;
    state.trainerTurns = [];
    state.trainerBooting = true;
    trainerBootPromise = ArchipelAgent.trainerNext(state)
      .then(function (next) {
        state.trainerBooting = false;
        trainerBootPromise = null;
        state.trainerTurns = [
          {
            role: "agent",
            text: next.text,
            islandId: next.islandId,
            conduct: next.conduct || "opening",
            source: "gemini",
            at: new Date().toISOString()
          }
        ];
        return persist().then(function () {
          if (currentView === "trainer-chat") render();
        });
      })
      .catch(function (err) {
        state.trainerBooting = false;
        trainerBootPromise = null;
        state.trainerTurns = [
          {
            role: "agent",
            text:
              "Je n'arrive pas à joindre l'assistant formateur (" +
              (err && err.message ? err.message : "erreur") +
              "). Réessayez dans un instant.",
            conduct: "error",
            at: new Date().toISOString()
          }
        ];
        if (currentView === "trainer-chat") render();
      });
  }

  function renderTrainerChat() {
    ensureTrainerStarted();
    var waiting = !!state.trainerBooting || !!state.chatWaiting;
    return (
      '<p class="eyebrow">Agent formateur</p>' +
      "<h1>Dialogue de formation</h1>" +
      '<p class="lead text-sm">Dialogue avec l\'assistant : une question simple à la fois, écrit ou oral.</p>' +
      '<div class="chat" id="chat-log">' +
      renderChatMessages(state.trainerTurns) +
      (waiting
        ? '<div class="chat-msg agent"><div class="chat-meta">Assistant</div><div class="chat-bubble">… l\'assistant réfléchit</div></div>'
        : "") +
      "</div>" +
      (waiting
        ? '<p class="text-sm text-muted" style="text-align:center">En attente de la réponse…</p>'
        : renderComposer())
    );
  }

  function renderIslandsPath() {
    return (
      demoBannerHtml() +
      '<p class="eyebrow">Carte</p><h1>Les 6 îles</h1>' +
      (isDemoSession()
        ? '<p class="text-sm text-muted">Démo ESSAI : seule l’île <strong>Comprendre</strong> est ouverte.</p>'
        : "") +
      '<div class="path">' +
      ARCHIPEL_DATA.islands
        .map(function (isle) {
          var prog = state.islandProgress[isle.id];
          var status = (prog && prog.status) || "todo";
          var locked = isIslandLockedInDemo(isle.id);
          return (
            '<button type="button" class="isl ' +
            status +
            (locked ? " locked" : "") +
            '" data-action="open-island" data-id="' +
            isle.id +
            '"' +
            (locked
              ? ' disabled title="Démo : île verrouillée"'
              : "") +
            "><b>" +
            isle.emoji +
            " " +
            isle.number +
            ". " +
            isle.name +
            (locked ? " 🔒" : "") +
            '</b><span class="mut"><i class="dot"></i>' +
            (locked
              ? "Verrouillée (démo)"
              : status === "done"
                ? "Acquis"
                : "À explorer") +
            "</span></button>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function getIslandById(id) {
    return ARCHIPEL_DATA.islands.find(function (i) {
      return i.id === id;
    });
  }

  var islandBootPromises = {};

  function ensureIslandStarted(islandId) {
    var isle = getIslandById(islandId);
    if (!isle) return;
    if (!state.islandProgress) state.islandProgress = {};
    var prog = state.islandProgress[islandId];
    if (!prog) {
      prog = { status: "todo", turns: [], level: 0 };
      state.islandProgress[islandId] = prog;
    }
    if (!prog.turns) prog.turns = [];
    if (prog.turns.length) return;
    if (islandBootPromises[islandId]) return;

    prog.status = prog.status === "done" ? "done" : "in-progress";
    state.islandBooting = true;
    islandBootPromises[islandId] = ArchipelAgent.islandNext(
      {
        islandProgress: state.islandProgress,
        adaptation: state.adaptation,
        channelUsage: state.channelUsage,
        isDemo: isDemoSession(),
        currentIslandId: islandId
      },
      isle
    )
      .then(function (next) {
        state.islandBooting = false;
        islandBootPromises[islandId] = null;
        prog.turns = [
          {
            role: "agent",
            text: next.text,
            islandId: islandId,
            conduct: next.conduct || "opening",
            source: "gemini",
            at: new Date().toISOString()
          }
        ];
        prog.status = "in-progress";
        prog.updatedAt = new Date().toISOString();
        return persist().then(function () {
          if (currentView === "island" && currentIslandId === islandId) render();
        });
      })
      .catch(function (err) {
        state.islandBooting = false;
        islandBootPromises[islandId] = null;
        prog.turns = [
          {
            role: "agent",
            text:
              "Je n'arrive pas à démarrer le dialogue de cette île (" +
              (err && err.message ? err.message : "erreur") +
              "). Réessayez dans un instant.",
            conduct: "error",
            at: new Date().toISOString()
          }
        ];
        if (currentView === "island" && currentIslandId === islandId) render();
      });
  }

  function renderIslandDetail() {
    var isle = getIslandById(currentIslandId);
    if (!isle) return "<p>Île introuvable.</p>";
    if (isIslandLockedInDemo(isle.id)) {
      return (
        '<div class="card"><p>Mode démo ESSAI : seule l’île <strong>Comprendre</strong> est ouverte.</p>' +
        '<button type="button" class="btn btn-ghost btn-block" data-action="go-islands">Retour à la carte</button></div>'
      );
    }
    ensureIslandStarted(isle.id);
    var prog = state.islandProgress[isle.id] || { turns: [], status: "todo" };
    var turns = prog.turns || [];
    var waiting = !!state.islandBooting || !!state.chatWaiting;
    var statusLabel =
      prog.status === "done"
        ? "Notion validée"
        : prog.status === "in-progress"
          ? "En cours"
          : "À commencer";
    return (
      demoBannerHtml() +
      '<p class="eyebrow">Île ' +
      isle.number +
      " · " +
      statusLabel +
      "</p>" +
      "<h1>" +
      isle.emoji +
      " " +
      escapeHtml(isle.name) +
      "</h1>" +
      '<p class="lead text-sm">Dialogue libre — écrit ou oral. Une notion à la fois, sans questionnaire figé.</p>' +
      '<div class="card text-sm mb-16"><strong>Objectif</strong><br/>' +
      escapeHtml(isle.intention || isle.mission || "") +
      "</div>" +
      '<div class="chat" id="chat-log">' +
      renderChatMessages(turns) +
      (waiting
        ? '<div class="chat-msg agent"><div class="chat-meta">Assistant</div><div class="chat-bubble">… l\'assistant réfléchit</div></div>'
        : "") +
      "</div>" +
      (waiting
        ? '<p class="text-sm text-muted" style="text-align:center">En attente de la réponse…</p>'
        : prog.status === "done"
          ? '<div class="btn-group mt-16">' +
            '<button type="button" class="btn btn-primary btn-block" data-action="go-islands">Retour à la carte</button>' +
            '<button type="button" class="btn btn-ghost btn-block" data-action="resume-island-dialogue">Continuer un peu</button></div>'
          : renderComposer())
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
    var contact = "";
    if (state.sessionMeta && state.sessionMeta.trainerEmail) {
      var mail = state.sessionMeta.trainerEmail;
      contact =
        '<div class="card text-sm"><strong>Formateur de session</strong><p>' +
        escapeHtml(state.sessionMeta.trainerName || "") +
        "<br/>" +
        escapeHtml(mail) +
        '</p><a class="btn btn-ghost btn-block" href="mailto:' +
        escapeHtml(mail) +
        "?subject=" +
        encodeURIComponent("Archipel IA — session " + (state.sessionId || "")) +
        '">Écrire au formateur</a>' +
        '<p class="text-muted" style="margin-top:8px">RGPD : l’email quitte l’application et est traité par le formateur. Évitez données de santé, mots de passe ou fichiers clients.</p></div>';
    }
    return (
      demoBannerHtml() +
      '<p class="eyebrow">Profil</p><h1>Ma fiche</h1>' +
      '<div class="card text-sm"><p><strong>Session</strong> ' +
      escapeHtml(state.sessionId || "—") +
      (isDemoSession() ? " (démo)" : "") +
      "<br/><strong>Code parcours</strong> " +
      escapeHtml(state.code || "—") +
      "</p></div>" +
      contact +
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

  function renderTrainerAuth() {
    var err = trainerUi.error
      ? '<div class="warning-box" role="alert">' + escapeHtml(trainerUi.error) + "</div>"
      : "";
    if (trainerUi.mode === "register") {
      return (
        '<p class="eyebrow">Formateur</p><h1>Créer un compte formateur</h1>' +
        '<p class="lead text-sm">Compte sécurisé. Vous pourrez ensuite créer des codes session pour vos entreprises clientes.</p>' +
        err +
        '<div class="card">' +
        '<div class="form-group"><label>Nom affiché</label><input type="text" id="t-name" placeholder="Ex. Marie Dupont" autocomplete="name" /></div>' +
        '<div class="form-group"><label>Email professionnel</label><input type="email" id="t-email" placeholder="vous@entreprise.fr" autocomplete="email" /></div>' +
        '<div class="form-group"><label>Mot de passe (6 caractères min.)</label><input type="password" id="t-pass" autocomplete="new-password" /></div>' +
        '<div class="form-group"><label>Confirmer le mot de passe</label><input type="password" id="t-pass2" autocomplete="new-password" /></div>' +
        "</div>" +
        '<div class="btn-group">' +
        '<button type="button" class="btn btn-primary btn-block" data-action="trainer-register">Créer mon compte</button>' +
        '<button type="button" class="btn btn-ghost btn-block" data-action="trainer-show-login">Déjà inscrit ? Se connecter</button>' +
        "</div>"
      );
    }
    return (
      '<p class="eyebrow">Formateur</p><h1>Connexion formateur</h1>' +
      '<p class="lead text-sm">Espace réservé. Les apprenants utilisent un code session que vous créez ici.</p>' +
      err +
      '<div class="card">' +
      '<div class="form-group"><label>Email</label><input type="email" id="t-email" autocomplete="email" /></div>' +
      '<div class="form-group"><label>Mot de passe</label><input type="password" id="t-pass" autocomplete="current-password" /></div>' +
      "</div>" +
      '<div class="btn-group">' +
      '<button type="button" class="btn btn-primary btn-block" data-action="trainer-login">Se connecter</button>' +
      '<button type="button" class="btn btn-ghost btn-block" data-action="trainer-show-register">Créer un compte formateur</button>' +
      "</div>"
    );
  }

  function renderFormateur() {
    var user = window.FirebaseLayer && FirebaseLayer.currentTrainerUser();
    if (!user) {
      return renderTrainerAuth();
    }
    // Chargement async : premier rendu peut être vide, puis refresh
    if (!formateurCache.list) {
      loadFormateurParticipants().then(function () { render(); });
      if (!trainerUi.sessionsLoaded) {
        trainerUi.sessionsLoaded = true;
        FirebaseLayer.listMySessions()
          .then(function (list) {
            trainerUi.sessions = list || [];
            return FirebaseLayer.getTrainerProfile();
          })
          .then(function (p) {
            trainerUi.profile = p;
            render();
          })
          .catch(function () {});
      }
      return (
        '<p class="eyebrow">Formateur</p><h1>Session &amp; synthèse</h1>' +
        '<p class="lead">Chargement…</p>'
      );
    }
    var agg = formateurCache.agg;
    var srcLabel = formateurCache.source === "cloud"
      ? "Cloud"
      : formateurCache.source === "local"
        ? "Cet appareil"
        : "Démo";
    var profile = trainerUi.profile || {};
    var sessionsHtml = (trainerUi.sessions || [])
      .map(function (s) {
        return (
          '<div class="participant-row">' +
          '<div class="code">' +
          escapeHtml(s.code) +
          "</div>" +
          "<div>" +
          escapeHtml(s.label || s.code) +
          (s.active === false ? ' <span class="text-muted">(off)</span>' : "") +
          "</div>" +
          '<button type="button" class="btn btn-ghost text-sm" data-action="f-use-session" data-id="' +
          escapeHtml(s.code) +
          '">Voir</button></div>'
        );
      })
      .join("");
    var createBlock =
      '<div class="card" style="margin-bottom:16px">' +
      "<h2 style=\"margin-top:0\">Mes sessions</h2>" +
      '<p class="text-sm text-muted">Connecté : ' +
      escapeHtml(profile.displayName || profile.email || user.email || "") +
      " · " +
      escapeHtml(profile.email || user.email || "") +
      "</p>" +
      (sessionsHtml || '<p class="text-muted text-sm">Aucune session encore.</p>') +
      '<div class="form-group" style="margin-top:12px"><label>Nouvelle session — libellé</label>' +
      '<input type="text" id="f-new-label" placeholder="Ex. Acme — Mars 2026" /></div>' +
      '<div class="form-group"><label>Code (optionnel, sinon généré)</label>' +
      '<input type="text" id="f-new-code" placeholder="Ex. ACME-MARS" maxlength="24" /></div>' +
      '<button type="button" class="btn btn-primary" data-action="trainer-create-session">Créer la session</button> ' +
      '<button type="button" class="btn btn-ghost" data-action="trainer-logout">Déconnexion</button>' +
      "</div>";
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
      createBlock +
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
    if (state.chatWaiting || state.discoveryBooting || state.islandBooting) return;
    var input = document.getElementById("composer-input");
    if (!input) return;
    var text = input.value.trim();
    if (!text) return;

    var channel = inputMode === "oral" ? "oral" : "written";
    if (!isListening && inputMode !== "oral") channel = "written";
    if (inputMode === "oral") channel = "oral";

    stopMic();
    input.value = "";

    if (!state.channelUsage) state.channelUsage = { written: 0, oral: 0 };
    state.channelUsage[channel] = (state.channelUsage[channel] || 0) + 1;

    if (currentView === "discovery") {
      var itemId = state.discoveryCurrentItemId;
      state.discoveryTurns.push({
        role: "user",
        text: text,
        channel: channel,
        itemId: itemId,
        at: new Date().toISOString()
      });

      if (state.discoveryPaused && /j.y\s+suis|je\s+reviens|c.est\s+reparti|on\s+reprend|\bgo\b|je\s+continue|c.est\s+bon/i.test(text)) {
        state.discoveryPaused = false;
      }

      // Marquer un échange utile (pour démo / synthèse locale)
      if (itemId && (state.discoveryItemsCovered || []).indexOf(itemId) < 0) {
        state.discoveryItemsCovered.push(itemId);
      } else if (!itemId) {
        var tag = "e" + (state.discoveryItemsCovered || []).length;
        if ((state.discoveryItemsCovered || []).indexOf(tag) < 0) {
          state.discoveryItemsCovered = state.discoveryItemsCovered || [];
          state.discoveryItemsCovered.push(tag);
        }
      }

      state.chatWaiting = true;
      await persist();
      render();

      try {
        var next = await ArchipelAgent.discoveryNext({
          turns: state.discoveryTurns,
          itemsCovered: state.discoveryItemsCovered,
          channelUsage: state.channelUsage,
          discoveryCurrentItemId: state.discoveryCurrentItemId,
          isDemo: isDemoSession()
        });

        // Filet de sécurité démo
        if (
          isDemoSession() &&
          !next.done &&
          (state.discoveryItemsCovered || []).length >= DEMO_MAX_DISCOVERY_ITEMS
        ) {
          next = {
            done: true,
            conduct: "done",
            text:
              (next.text ? next.text + "\n\n" : "") +
              "En mode démo (ESSAI), on s'arrête ici pour la découverte. " +
              "Vous pourrez tester la première île (Comprendre). " +
              "Le parcours complet se fait avec le code de votre formateur."
          };
        }

        if (next.conduct === "pause") {
          state.discoveryPaused = true;
        }

        if (next.done) {
          state.discoveryDone = true;
          state.discoveryTurns.push({
            role: "agent",
            text: next.text,
            conduct: next.conduct || "done",
            source: "gemini",
            at: new Date().toISOString()
          });
          state.adaptation = buildAdaptationProfile({
            turns: state.discoveryTurns,
            channelUsage: state.channelUsage,
            itemsCovered: state.discoveryItemsCovered
          });
          state.chatWaiting = false;
          await persist();
          navigate("discovery-synthese");
          return;
        }

        state.discoveryCurrentItemId = next.itemId || state.discoveryCurrentItemId;
        state.discoveryTurns.push({
          role: "agent",
          text: next.text,
          itemId: next.itemId,
          conduct: next.conduct || "question",
          source: "gemini",
          at: new Date().toISOString()
        });
        state.chatWaiting = false;
        await persist();
        render();
        return;
      } catch (err) {
        state.chatWaiting = false;
        state.discoveryTurns.push({
          role: "agent",
          text:
            "Petit souci de connexion avec l'assistant (" +
            (err && err.message ? err.message : "erreur") +
            "). Réessayez dans un instant — votre dernier message est bien enregistré.",
          conduct: "error",
          at: new Date().toISOString()
        });
        await persist();
        render();
        return;
      }
    }

    if (currentView === "trainer-chat") {
      state.trainerTurns.push({
        role: "user",
        text: text,
        channel: channel,
        at: new Date().toISOString()
      });
      state.chatWaiting = true;
      await persist();
      render();
      try {
        var tnext = await ArchipelAgent.trainerNext(state);
        state.trainerTurns.push({
          role: "agent",
          text: tnext.text,
          islandId: tnext.islandId,
          conduct: tnext.conduct || "question",
          source: "gemini",
          at: new Date().toISOString()
        });
        state.chatWaiting = false;
        await persist();
        render();
      } catch (err2) {
        state.chatWaiting = false;
        state.trainerTurns.push({
          role: "agent",
          text:
            "Impossible de joindre l'assistant pour le moment (" +
            (err2 && err2.message ? err2.message : "erreur") +
            "). Réessayez.",
          conduct: "error",
          at: new Date().toISOString()
        });
        await persist();
        render();
      }
    }

    if (currentView === "island") {
      var isleChat = getIslandById(currentIslandId);
      if (!isleChat) return;
      if (!state.islandProgress) state.islandProgress = {};
      var ip = state.islandProgress[isleChat.id];
      if (!ip) {
        ip = { status: "in-progress", turns: [], level: 0 };
        state.islandProgress[isleChat.id] = ip;
      }
      if (!ip.turns) ip.turns = [];

      ip.turns.push({
        role: "user",
        text: text,
        channel: channel,
        islandId: isleChat.id,
        at: new Date().toISOString()
      });
      ip.status = "in-progress";
      ip.updatedAt = new Date().toISOString();
      state.chatWaiting = true;
      await persist();
      render();

      try {
        var inext = await ArchipelAgent.islandNext(
          {
            islandProgress: state.islandProgress,
            adaptation: state.adaptation,
            channelUsage: state.channelUsage,
            isDemo: isDemoSession(),
            currentIslandId: isleChat.id
          },
          isleChat
        );
        ip.turns.push({
          role: "agent",
          text: inext.text,
          islandId: isleChat.id,
          conduct: inext.conduct || "question",
          source: "gemini",
          at: new Date().toISOString()
        });
        if (inext.islandDone) {
          ip.status = "done";
          if (typeof inext.level === "number") {
            ip.level = inext.level;
            if (!state.competenceLevels) state.competenceLevels = {};
            state.competenceLevels[isleChat.id] = {
              self: inext.level,
              source: "dialogue",
              at: new Date().toISOString()
            };
          }
        }
        ip.updatedAt = new Date().toISOString();
        state.chatWaiting = false;
        await persist();
        render();
      } catch (errIsle) {
        state.chatWaiting = false;
        ip.turns.push({
          role: "agent",
          text:
            "Petit souci de connexion (" +
            (errIsle && errIsle.message ? errIsle.message : "erreur") +
            "). Votre message est enregistré — réessayez.",
          conduct: "error",
          at: new Date().toISOString()
        });
        await persist();
        render();
      }
      return;
    }
  }
  async function handleAction(e) {
    var action = e.currentTarget.dataset.action;
    var id = e.currentTarget.dataset.id;

    switch (action) {
      case "start":
        navigate("consent");
        break;
      case "start-demo":
        state.sessionId = (window.FirebaseLayer && FirebaseLayer.DEMO_CODE) || "ESSAI";
        state.sessionMeta = {
          code: state.sessionId,
          isDemo: true,
          maxDiscoveryItems: DEMO_MAX_DISCOVERY_ITEMS,
          allowedIslands: DEMO_ALLOWED_ISLANDS.slice(),
          label: "Démo publique",
          trainerEmail: null,
          trainerName: "Archipel IA"
        };
        state.demoStartedAt = new Date().toISOString();
        await persist();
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
        try {
          clearAccessError();
          var prenom =
            (document.getElementById("prenom") &&
              document.getElementById("prenom").value.trim()) ||
            "";
          var session =
            (document.getElementById("session") &&
              document.getElementById("session").value.trim()) ||
            "";
          var pin =
            (document.getElementById("pin") &&
              document.getElementById("pin").value.trim()) ||
            "";
          var pin2 =
            (document.getElementById("pin2") &&
              document.getElementById("pin2").value.trim()) ||
            "";
          if (!prenom) {
            showAccessError(
              "Le prénom est obligatoire : il fait partie de l’identifiant de votre parcours (avec le code session et le PIN)."
            );
            return;
          }
          if (!session) {
            showAccessError(
              "Indiquez le code session de votre formateur, ou ESSAI pour la démo (découverte courte + 1ʳᵉ île)."
            );
            return;
          }
          if (pin.length < 4 || pin.length > 6 || !/^\d+$/.test(pin)) {
            showAccessError("PIN : 4 à 6 chiffres uniquement.");
            return;
          }
          if (pin !== pin2) {
            showAccessError("La confirmation du PIN ne correspond pas.");
            return;
          }
          if (!window.FirebaseLayer) {
            showAccessError("Module de sécurité indisponible. Rechargez la page.");
            return;
          }
          session = FirebaseLayer.normalizeSessionCode(session) || session;
          var validation = await FirebaseLayer.validateSessionForLearner(session);
          if (!validation.ok) {
            showAccessError(validation.error || "Code session invalide.");
            return;
          }
          var accessKey = await FirebaseLayer.hashAccessKey(prenom, session, pin);
          var pinHash = await FirebaseLayer.hashPin(pin);
          if (FirebaseLayer.status() === "cloud") {
            try {
              var existing = await FirebaseLayer.cloudLoadByAccessKey(accessKey);
              if (existing) {
                if (
                  !confirm(
                    "Un parcours existe déjà pour " +
                      prenom +
                      " / session « " +
                      session +
                      " ». Le rouvrir ?"
                  )
                ) {
                  return;
                }
                state = Object.assign({}, defaultState, existing, {
                  consented: true,
                  accessKey: accessKey,
                  pinHash: pinHash,
                  sessionId: session,
                  sessionMeta: validation.session,
                  profile: Object.assign({}, existing.profile || {}, {
                    prenom: prenom
                  })
                });
                await persist();
                navigate(
                  state.discoveryDone ||
                    (state.discoveryTurns && state.discoveryTurns.length)
                    ? "dashboard"
                    : "discovery"
                );
                return;
              }
            } catch (ex) {
              console.warn("create-access lookup", ex);
            }
          }
          state.profile.prenom = prenom;
          state.sessionId = session;
          state.sessionMeta = validation.session;
          if (validation.session && validation.session.isDemo && !state.demoStartedAt) {
            state.demoStartedAt = new Date().toISOString();
          }
          state.consented = true;
          state.accessKey = accessKey;
          state.pinHash = pinHash;
          state.code = FirebaseLayer.shortCodeFromAccessKey(accessKey);
          state.discoveryTurns = [];
          state.discoveryItemsCovered = [];
          state.discoveryDone = false;
          await persist();
          navigate("discovery");
        } catch (err) {
          console.error("create-access", err);
          showAccessError(
            "Impossible de créer le parcours : " +
              (err && err.message ? err.message : String(err))
          );
        }
        break;
      }
      case "open-access": {
        var btnOpen =
          e.currentTarget || document.querySelector('[data-action="open-access"]');
        var prevLabel = btnOpen ? btnOpen.textContent : "";
        try {
          clearAccessError();
          if (btnOpen) {
            btnOpen.disabled = true;
            btnOpen.textContent = "Ouverture…";
          }
          var prenomO =
            (document.getElementById("prenom") &&
              document.getElementById("prenom").value.trim()) ||
            "";
          var sessionO =
            (document.getElementById("session") &&
              document.getElementById("session").value.trim()) ||
            "";
          var pinO =
            (document.getElementById("pin") &&
              document.getElementById("pin").value.trim()) ||
            "";
          if (!prenomO) {
            showAccessError("Indiquez le prénom utilisé à la création du parcours.");
            return;
          }
          if (!sessionO) {
            showAccessError("Indiquez le code session (ou ESSAI pour la démo).");
            return;
          }
          if (pinO.length < 4 || pinO.length > 6 || !/^\d+$/.test(pinO)) {
            showAccessError("PIN : 4 à 6 chiffres requis.");
            return;
          }
          if (!window.FirebaseLayer) {
            showAccessError("Module de sécurité indisponible. Rechargez la page.");
            return;
          }
          sessionO = FirebaseLayer.normalizeSessionCode(sessionO) || sessionO;
          var validationO = await FirebaseLayer.validateSessionForLearner(sessionO);
          if (!validationO.ok) {
            showAccessError(validationO.error || "Code session invalide.");
            return;
          }
          var accessKeyO = await FirebaseLayer.hashAccessKey(
            prenomO,
            sessionO,
            pinO
          );
          var pinHashO = await FirebaseLayer.hashPin(pinO);
          var found = null;
          var cloudTried = false;
          var cloudError = null;
          if (FirebaseLayer.status() === "cloud") {
            cloudTried = true;
            try {
              found = await FirebaseLayer.cloudLoadByAccessKey(accessKeyO);
            } catch (ce) {
              cloudError = ce;
              console.warn("cloudLoadByAccessKey", ce);
            }
          }
          // Reprise locale (même navigateur)
          if (
            !found &&
            state.accessKey &&
            state.accessKey === accessKeyO
          ) {
            found = participantPayload();
          }
          // Ancien schéma local : code + pinHash seulement
          if (
            !found &&
            state.pinHash === pinHashO &&
            state.profile &&
            FirebaseLayer.normalizePart(state.profile.prenom) ===
              FirebaseLayer.normalizePart(prenomO) &&
            FirebaseLayer.normalizePart(state.sessionId || "demo") ===
              FirebaseLayer.normalizePart(sessionO)
          ) {
            found = participantPayload();
          }
          if (!found) {
            var msg =
              "Parcours introuvable pour ce prénom + code session + PIN.";
            if (cloudError) {
              msg +=
                "\n\nCloud inaccessible : " +
                (cloudError.message || String(cloudError));
            } else if (cloudTried) {
              msg +=
                "\n\nVérifiez l’orthographe du prénom, le code session et le PIN. Si le parcours n’a jamais été synchronisé, rouvrez-le sur le même appareil.";
            } else {
              msg +=
                "\n\nMode local uniquement : rouvrez sur le même navigateur, ou activez le cloud Firebase.";
            }
            showAccessError(msg);
            return;
          }
          state = Object.assign({}, defaultState, found, {
            consented: true,
            accessKey: found.accessKey || accessKeyO,
            pinHash: found.pinHash || pinHashO,
            sessionId: found.sessionId || sessionO,
            sessionMeta: validationO.session || found.sessionMeta || null,
            discoveryDone: !!found.discoveryDone,
            discoveryTurns: found.discoveryTurns || [],
            discoveryItemsCovered: found.discoveryItemsCovered || [],
            profile: Object.assign({}, found.profile || {}, {
              prenom: (found.profile && found.profile.prenom) || prenomO
            })
          });
          await persist();
          navigate(
            state.discoveryDone ||
              (state.discoveryTurns && state.discoveryTurns.length)
              ? "dashboard"
              : "discovery"
          );
        } catch (err) {
          console.error("open-access", err);
          showAccessError(
            "Erreur à l'ouverture : " +
              (err && err.message ? err.message : String(err))
          );
        } finally {
          if (btnOpen) {
            btnOpen.disabled = false;
            btnOpen.textContent = prevLabel || "Ouvrir";
          }
        }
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
      case "go-islands":
        navigate("islands");
        break;
      case "resume-island-dialogue": {
        var pid = currentIslandId;
        if (pid && state.islandProgress[pid]) {
          state.islandProgress[pid].status = "in-progress";
        }
        await persist();
        render();
        break;
      }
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
        if (isIslandLockedInDemo(id)) {
          alert("Mode démo ESSAI : seule la première île (Comprendre) est accessible. Demandez un code session formateur pour le parcours complet.");
          break;
        }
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
      case "trainer-show-login":
        trainerUi.mode = "login";
        trainerUi.error = "";
        render();
        break;
      case "trainer-show-register":
        trainerUi.mode = "register";
        trainerUi.error = "";
        render();
        break;
      case "trainer-register": {
        trainerUi.error = "";
        try {
          var nameR = (document.getElementById("t-name") && document.getElementById("t-name").value.trim()) || "";
          var emailR = (document.getElementById("t-email") && document.getElementById("t-email").value.trim()) || "";
          var passR = (document.getElementById("t-pass") && document.getElementById("t-pass").value) || "";
          var pass2R = (document.getElementById("t-pass2") && document.getElementById("t-pass2").value) || "";
          if (!emailR || !passR) {
            trainerUi.error = "Email et mot de passe obligatoires.";
            render();
            return;
          }
          if (passR.length < 6) {
            trainerUi.error = "Mot de passe : 6 caractères minimum.";
            render();
            return;
          }
          if (passR !== pass2R) {
            trainerUi.error = "Les mots de passe ne correspondent pas.";
            render();
            return;
          }
          trainerUi.profile = await FirebaseLayer.registerTrainer(emailR, passR, nameR);
          trainerUi.mode = "workspace";
          trainerUi.sessions = [];
          trainerUi.sessionsLoaded = false;
          formateurCache.list = null;
          state.role = "trainer";
          await persist();
          render();
        } catch (errR) {
          trainerUi.error = errR && errR.message ? errR.message : String(errR);
          render();
        }
        break;
      }
      case "trainer-login": {
        trainerUi.error = "";
        try {
          var emailL = (document.getElementById("t-email") && document.getElementById("t-email").value.trim()) || "";
          var passL = (document.getElementById("t-pass") && document.getElementById("t-pass").value) || "";
          if (!emailL || !passL) {
            trainerUi.error = "Email et mot de passe obligatoires.";
            render();
            return;
          }
          trainerUi.profile = await FirebaseLayer.loginTrainer(emailL, passL);
          trainerUi.mode = "workspace";
          trainerUi.sessions = [];
          trainerUi.sessionsLoaded = false;
          formateurCache.list = null;
          state.role = "trainer";
          await persist();
          render();
        } catch (errL) {
          var msgL = errL && errL.message ? errL.message : String(errL);
          if (/user-not-found|wrong-password|invalid-credential/i.test(msgL)) {
            msgL = "Email ou mot de passe incorrect.";
          }
          trainerUi.error = msgL;
          render();
        }
        break;
      }
      case "trainer-logout": {
        await FirebaseLayer.logoutTrainer();
        trainerUi.mode = "login";
        trainerUi.profile = null;
        trainerUi.sessions = [];
        trainerUi.sessionsLoaded = false;
        formateurCache.list = null;
        render();
        break;
      }
      case "trainer-create-session": {
        try {
          var labelS = (document.getElementById("f-new-label") && document.getElementById("f-new-label").value.trim()) || "";
          var codeS = (document.getElementById("f-new-code") && document.getElementById("f-new-code").value.trim()) || "";
          var created = await FirebaseLayer.createSession({ label: labelS, code: codeS });
          trainerUi.sessions = await FirebaseLayer.listMySessions();
          state.sessionId = created.code;
          formateurCache.list = null;
          formateurCache.report = null;
          await persist();
          alert("Session créée. Code à donner aux apprenants : " + created.code);
          await loadFormateurParticipants();
          render();
        } catch (errS) {
          alert(errS && errS.message ? errS.message : String(errS));
        }
        break;
      }
      case "f-use-session": {
        if (id) {
          state.sessionId = id;
          formateurCache.list = null;
          formateurCache.report = null;
          formateurCache.geminiText = null;
          await persist();
          await loadFormateurParticipants();
          render();
        }
        break;
      }
    }
  }

  function saveIslandAnswers(markDone) {
    var isle = getIslandById(currentIslandId);
    if (!isle) return;
    if (!state.islandProgress[isle.id]) {
      state.islandProgress[isle.id] = { turns: [], status: "todo", level: 0 };
    }
    var prev = state.islandProgress[isle.id];
    prev.status = markDone ? "done" : prev.status || "in-progress";
    prev.updatedAt = new Date().toISOString();
    if (!prev.turns) prev.turns = [];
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
