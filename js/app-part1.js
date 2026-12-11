window.__ARCHIPEL_APP_PARTS__.push(`        var isUser = t.role === "user";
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
      '<p class="lead">Dialogue libre — écrit ou oral. La machine s\\'adapte à vous.</p></div>' +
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
          '<button type="button" class="btn btn-ghost btn-block" data-action="reopen">J\\'ai déjà un code</button>' +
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
      '<input type="checkbox" id="consent-check" /><span>J\\'accepte l\\'usage pédagogique de mes données de parcours.</span></label></div>' +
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
      '<div class="card"><h3>Plan d\\'action</h3>' +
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
`);
