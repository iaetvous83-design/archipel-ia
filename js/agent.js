/**
 * Agent conversationnel — interviewer découverte & formateur
 * Mode local (sans LLM) : items + seeds + signaux + conduites
 * Ton : bienveillant, ludique, pointe d'humour
 */
(function (global) {
  "use strict";

  function pick(arr) {
    if (!arr || !arr.length) return "";
    return arr[Math.floor(Math.random() * arr.length)];
  }

  /**
   * Signaux extraits de la dernière réponse (heuristiques locales).
   */
  function extractHints(text) {
    var t = (text || "").toLowerCase().trim();
    var words = t ? t.split(/\s+/).filter(Boolean) : [];
    var hints = [];

    if (!t) {
      hints.push("vide");
      return hints;
    }

    // Confusion / demande de reformulation
    if (
      /je\s+ne\s+comprends?\s+pas|j'ai\s+pas\s+compris|pas\s+compris|ça\s+veut\s+dire\s+quoi|ca\s+veut\s+dire\s+quoi|c'est\s+quoi\s+(ça|ca)|question\s+(floue|obscure|bizarre)|tu\s+peux\s+(répéter|rephraser|reformuler)|vous\s+pouvez\s+(répéter|reformuler)/i.test(
        t
      )
    ) {
      hints.push("confusion");
    }

    // Acquis / déjà vu
    if (
      /je\s+(connais|sais)\s+déjà|déjà\s+(vu|fait|utilisé|touché)|on\s+m'a\s+déjà|je\s+pratique\s+déjà|je\s+m'en\s+sers\s+déjà|pas\s+besoin\s+de\s+(re)?faire/i.test(
        t
      )
    ) {
      hints.push("acquis_declare");
    }

    // Freins / lassitude / agacement
    if (
      /marre|énerv|enerv|agace|fatigue|épuis|epuis|lass|trop\s+(long|lourd|compliqué)|j'en\s+peux\s+plus|pas\s+le\s+courage|plus\s+tard|on\s+peut\s+(arrêter|pauzer|pause)|stop/i.test(
        t
      )
    ) {
      hints.push("frein");
    }
    if (/batterie\s*(faible|basse)|mode\s+économie|economie\s+d.énergie|épuisé|epuise|crevé|creve/i.test(t)) {
      hints.push("energie_basse");
    }

    // Élan / plaisir
    if (
      /j'adore|j.aime\s+bien|intéressant|interessant|motiv|content|plaisir|super|genial|génial|hâte|hate\s+de|cool|top\b/i.test(
        t
      )
    ) {
      hints.push("elan");
    }

    // Contexte
    if (/chantier|atelier|usine|terrain|client|équipe|equipe|bureau|open\s*space|voiture|déplacement|deplacement/i.test(t)) {
      hints.push("contexte_pro");
    }
    if (/exemple|plutôt|plutot|d'abord|ensuite|principe/i.test(t)) {
      hints.push("dialectique_signal");
    }

    if (words.length < 8) hints.push("reponse_courte");
    if (words.length > 80) hints.push("reponse_longue");
    if (/^(bof|rien|non|oui|ok|aucune\s+idée|je\s+sais\s+pas)\.?$/i.test(t)) {
      hints.push("reponse_minimale");
    }

    // Demande explicite de pause
    if (/pause|plus\s+tard|on\s+arrête|on\s+arrete|reprendre\s+(après|apres)/i.test(t)) {
      hints.push("demande_pause");
    }

    return hints;
  }

  function has(hints, key) {
    return hints.indexOf(key) >= 0;
  }

  /**
   * Prochain item non couvert (priorité, optionnels en dernier).
   * Si energie basse : privilégier items courts / optionnels limités.
   */
  function nextItem(itemsCovered, hints) {
    var items = ARCHIPEL_DATA.discoveryItems;
    var covered = {};
    (itemsCovered || []).forEach(function (id) {
      covered[id] = true;
    });

    var required = items.filter(function (it) {
      return !it.optional && !covered[it.id];
    });

    // Énergie basse : rester sur thèmes légers si possible
    var lightIds = {
      energie_moment: 1,
      plaisir_travail: 1,
      micro_victoire: 1,
      environnement: 1,
      anti_preferences: 1,
      besoins_libres: 1
    };
    if ((has(hints, "energie_basse") || has(hints, "frein")) && required.length) {
      var light = required.filter(function (it) {
        return lightIds[it.id];
      });
      if (light.length) return pick(light);
    }

    if (required.length) {
      if (required.length > 2 && Math.random() > 0.5) {
        return required[1 + Math.floor(Math.random() * Math.min(2, required.length - 1))];
      }
      return required[0];
    }

    var optional = items.filter(function (it) {
      return it.optional && !covered[it.id];
    });
    return optional[0] || null;
  }

  function findItem(id) {
    var items = ARCHIPEL_DATA.discoveryItems || [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) return items[i];
    }
    return null;
  }

  /**
   * Messages de conduite (pause, reformulation, validation acquis).
   */
  function conductMessages(conduct, item, lastUserText) {
    if (conduct === "pause") {
      return {
        itemId: item ? item.id : null,
        conduct: "pause",
        text: pick([
          "On marque une pause — le fil est sauvegardé. Reprenez quand vous voulez, sans pression.",
          "Batterie à recharger : on stoppe ici un moment. Tout reste en mémoire pour la suite.",
          "Pause café virtuelle autorisée. Dites « j'y suis » quand vous revenez, on reprend sans drame."
        ])
      };
    }

    if (conduct === "reformulate" && item) {
      var alt = pick(item.seeds);
      return {
        itemId: item.id,
        conduct: "reformulate",
        text:
          pick([
            "La question n'était pas claire — c'est de mon côté. Je recommence autrement : ",
            "J'ai embrouillé le truc. Version plus simple : ",
            "Reprise en français de tous les jours : "
          ]) + alt
      };
    }

    if (conduct === "validate_mastery" && item) {
      return {
        itemId: item.id,
        conduct: "validate_mastery",
        text: pick([
          "Terrain déjà foulé, noté. Une question rapide pour ne pas vous refaire le film : en une phrase, à quoi ça vous sert déjà au quotidien — et où ça coince encore, même un peu ?",
          "OK, pas de redite inutile. Juste pour calibrer : qu'est-ce que vous faites déjà concrètement avec ça, et qu'est-ce qui reste flou ?",
          "Acquis en vue. Deux mots sur ce que vous maîtrisez, et un sur ce qui reste savonneux ?"
        ])
      };
    }

    if (conduct === "slow") {
      return {
        itemId: item ? item.id : null,
        conduct: "slow",
        text: null // craft will add a short question
      };
    }

    return null;
  }

  /**
   * Formule une question unique (seed + pont d'écoute + ton ludique).
   */
  function craftDiscoveryQuestion(item, lastUserText, hints) {
    if (!item) {
      return {
        itemId: null,
        conduct: "wrap",
        text: pick([
          "On a de quoi tracer votre carte d'adaptation. Un dernier point libre si le cœur vous en dit — sinon on clôture et on assemble le portrait.",
          "L'essentiel est là. Vous ajoutez quelque chose, ou on passe à la synthèse (sans copy de bulletin scolaire, promis) ?"
        ])
      };
    }

    var base = pick(item.seeds);
    var bridge = "";

    if (lastUserText && lastUserText.trim()) {
      if (has(hints, "elan")) {
        bridge = pick([
          "Ça, c'est de l'élan — j'aime bien. ",
          "Merci, c'est vivant. ",
          "Noté, et ça donne envie d'approfondir. "
        ]);
      } else if (has(hints, "reponse_courte") || has(hints, "reponse_minimale")) {
        bridge = pick([
          "Version minimaliste, reçu. ",
          "OK, on reste sobre. ",
          "Court et clair, noté. "
        ]);
      } else if (has(hints, "contexte_pro")) {
        bridge = pick([
          "Je retiens ce décor de travail. ",
          "Contexte bien posé, merci. "
        ]);
      } else if (has(hints, "frein")) {
        bridge = pick([
          "Merci d'avoir posé ça franchement. ",
          "C'est utile de le dire. "
        ]);
      } else {
        bridge = pick(["Merci. ", "OK. ", "C'est noté. "]);
      }
    }

    var personal = "";
    if (item.id === "structure_pensee" && lastUserText && /métier|metier|travail|atelier|client/i.test(lastUserText)) {
      personal = " Ancrez-vous dans un geste que vous faites vraiment.";
    }
    if (has(hints, "elan") && (item.id === "plaisir_travail" || item.id === "micro_victoire")) {
      personal = " On reste sur ce fil, si vous voulez.";
    }

    return {
      itemId: item.id,
      conduct: "question",
      text: bridge + base + personal
    };
  }

  /**
   * Tour agent découverte.
   * state: { turns, itemsCovered, channelUsage, masteryChecks, pendingConduct }
   */
  function discoveryNext(state) {
    var turns = state.turns || [];
    var itemsCovered = state.itemsCovered || [];
    var masteryChecks = state.masteryChecks || {};
    var lastUser = null;
    for (var i = turns.length - 1; i >= 0; i--) {
      if (turns[i].role === "user") {
        lastUser = turns[i];
        break;
      }
    }
    var lastText = lastUser ? lastUser.text || "" : "";
    var lastItemId = lastUser ? lastUser.itemId : null;
    var hints = extractHints(lastText);
    var minItems = ARCHIPEL_DATA.discoveryMinItems || 7;

    // —— Conduites prioritaires ——
    if (has(hints, "demande_pause") || (has(hints, "frein") && has(hints, "energie_basse"))) {
      return conductMessages("pause", findItem(lastItemId), lastText);
    }

    if (has(hints, "confusion") && lastItemId) {
      var confItem = findItem(lastItemId);
      if (confItem) return conductMessages("reformulate", confItem, lastText);
    }

    // Acquis déclaré sur item validable, ou déjà en cours de check
    if (has(hints, "acquis_declare") && lastItemId) {
      var mItem = findItem(lastItemId);
      if (mItem && mItem.canValidateMastery && !masteryChecks[lastItemId]) {
        return conductMessages("validate_mastery", mItem, lastText);
      }
    }

    // Après une validation : si réponse non vide, marquer acquis (côté app) et enchaîner
    // (l'app peut passer masteryChecks[id]=true au tour suivant)

    var requiredLeft = ARCHIPEL_DATA.discoveryItems.filter(function (it) {
      return !it.optional && itemsCovered.indexOf(it.id) < 0;
    });

    if (itemsCovered.length >= minItems && requiredLeft.length === 0) {
      return {
        done: true,
        itemId: null,
        conduct: "done",
        text: pick([
          "On a parcouru l'essentiel. Je assemble votre carte d'adaptation — ton, canaux, façon de penser, ce qui vous tire vers le haut — à partir de ce que vous avez vraiment dit. Vous pourrez la modifier ensuite.",
          "Voilà de quoi calibrer la suite sans bulletin de notes. Direction la synthèse : un portrait utile, pas un dossier RH."
        ])
      };
    }

    // Lassitude : proposer pause une fois si beaucoup d'items déjà faits
    if (has(hints, "frein") && itemsCovered.length >= 3 && Math.random() > 0.4) {
      return conductMessages("pause", null, lastText);
    }

    var item = nextItem(itemsCovered, hints);
    var q = craftDiscoveryQuestion(item, lastText, hints);
    if (has(hints, "reponse_courte") && has(hints, "frein")) {
      q.conduct = "slow";
    }
    return {
      done: false,
      itemId: q.itemId,
      conduct: q.conduct || "question",
      text: q.text
    };
  }

  function discoveryOpening() {
    var item = ARCHIPEL_DATA.discoveryItems[0];
    return {
      done: false,
      itemId: item.id,
      conduct: "opening",
      text:
        "Bonjour — agent de découverte de l'Archipel ici. " +
        "Pas de cases à cocher, pas de piège : vous répondez librement à l'écrit ou à l'oral (bouton micro). " +
        "Les questions bougent selon ce que vous dites. Pause, « je passe », ou « je ne comprends pas » : tout est permis.\n\n" +
        pick(item.seeds)
    };
  }

  /**
   * Agent formateur — même esprit, ancré compétences / îles.
   */
  function trainerNext(state) {
    var islands = ARCHIPEL_DATA.islands;
    var progress = state.islandProgress || {};
    var adaptation = state.adaptation || {};
    var lastUserText = "";
    var turns = state.trainerTurns || [];
    for (var i = turns.length - 1; i >= 0; i--) {
      if (turns[i].role === "user") {
        lastUserText = turns[i].text || "";
        break;
      }
    }
    var hints = extractHints(lastUserText);

    if (has(hints, "demande_pause") || has(hints, "energie_basse")) {
      return {
        islandId: null,
        conduct: "pause",
        text: pick([
          "On freine. Pause autorisée — on reprend la mission quand vous voulez.",
          "Signal reçu : on met la mission en veille. Revenez quand la batterie le dit."
        ])
      };
    }

    if (has(hints, "confusion")) {
      return {
        islandId: null,
        conduct: "reformulate",
        text: pick([
          "Je reformule sans jargon : l'idée, c'est d'essayer sur un cas simple de votre métier, puis de dire ce qui a marché et ce qui reste flou. Vous tentez un mini-exemple ?",
          "Version claire : prenez une petite tâche réelle, décrivez-la en deux phrases, on avance dessus ensemble. OK pour vous ?"
        ])
      };
    }

    var target =
      islands.find(function (isl) {
        return !progress[isl.id] || progress[isl.id].status !== "done";
      }) || islands[0];

    var metierHint = "";
    if (adaptation.profile && adaptation.profile.quotidien_metier) {
      metierHint = adaptation.profile.quotidien_metier.profile;
    }

    var channelNote = "";
    if (adaptation.oralShare >= 60) {
      channelNote = " Répondez à l'oral si c'est plus naturel.";
    } else if (adaptation.oralShare <= 25 && adaptation.channelUsage) {
      channelNote = " Prenez le temps d'écrire si vous préférez.";
    }

    if (has(hints, "acquis_declare")) {
      return {
        islandId: target.id,
        conduct: "validate_mastery",
        text:
          "Vous connaissez déjà une partie du terrain. En une phrase : ce que vous maîtrisez sur « " +
          target.name +
          " », et ce qui reste savonneux ? Ensuite on ne refait pas le film."
      };
    }

    var prompts = [
      "Île « " +
        target.name +
        " » — " +
        target.mission +
        " " +
        (metierHint
          ? "Ancrez-vous dans votre réalité (" + metierHint.slice(0, 70) + "…)."
          : "Ancrez-vous dans une situation réelle.") +
        channelNote,
      "Compétence « " +
        target.competence +
        " ». " +
        (target.exercice && target.exercice.consigne
          ? target.exercice.consigne
          : target.intention) +
        " Répondez librement, sans modèle de phrase." +
        channelNote
    ];

    var text = pick(prompts);
    if (has(hints, "elan")) {
      text = "Bel élan. " + text;
    } else if (lastUserText && lastUserText.split(/\s+/).length < 12) {
      text =
        "Je note. Un exemple concret de votre quotidien, même minuscule, aiderait. " + text;
    } else if (lastUserText) {
      text = pick(["Merci. On enchaîne. ", "OK. Suite. "]) + text;
    }

    return {
      islandId: target.id,
      conduct: "question",
      text: text
    };
  }

  global.ArchipelAgent = {
    discoveryOpening: discoveryOpening,
    discoveryNext: discoveryNext,
    trainerNext: trainerNext,
    extractHints: extractHints
  };
})(typeof window !== "undefined" ? window : globalThis);
