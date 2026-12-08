/**
 * Agent conversationnel — découverte & formation
 * Génération dynamique de questions (sans parcours figé)
 * Mesure d'usage écrit / oral
 */
(function (global) {
  "use strict";

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function extractHints(text) {
    var t = (text || "").toLowerCase();
    var hints = [];
    if (/chantier|atelier|usine|terrain|client|équipe|equipe|bureau|open\s*space/.test(t)) {
      hints.push("contexte_pro");
    }
    if (/fatigue|stress|presse|rapid|lent|calme/.test(t)) {
      hints.push("etat_esprit");
    }
    if (/exemple|plutôt|plutot|d'abord|ensuite|principe/.test(t)) {
      hints.push("dialectique_signal");
    }
    if (t.split(/\s+/).length < 12) {
      hints.push("reponse_courte");
    }
    if (t.split(/\s+/).length > 80) {
      hints.push("reponse_longue");
    }
    return hints;
  }

  function nextItem(itemsCovered) {
    var items = ARCHIPEL_DATA.discoveryItems;
    var covered = {};
    (itemsCovered || []).forEach(function (id) {
      covered[id] = true;
    });
    var required = items.filter(function (it) {
      return !it.optional && !covered[it.id];
    });
    if (required.length) {
      if (required.length > 2 && Math.random() > 0.55) {
        return required[1 + Math.floor(Math.random() * Math.min(2, required.length - 1))];
      }
      return required[0];
    }
    var optional = items.filter(function (it) {
      return it.optional && !covered[it.id];
    });
    return optional[0] || null;
  }

  function craftDiscoveryQuestion(item, turns, lastUserText) {
    if (!item) {
      return {
        itemId: null,
        text:
          "Merci. On a assez d'éléments pour tracer votre carte d'adaptation. Voulez-vous ajouter un dernier point libre, ou on clôture la découverte ?"
      };
    }

    var base = pick(item.seeds);
    var hints = extractHints(lastUserText);
    var bridge = "";

    if (lastUserText && lastUserText.trim()) {
      var snippet = lastUserText.trim().replace(/\s+/g, " ");
      if (snippet.length > 90) snippet = snippet.slice(0, 87) + "…";
      if (hints.indexOf("reponse_courte") >= 0 && Math.random() > 0.4) {
        bridge = "Vous avez été bref·ve — c'est noté. ";
      } else if (hints.indexOf("contexte_pro") >= 0) {
        bridge = "Je retiens ce que vous dites de votre contexte. ";
      } else if (hints.indexOf("etat_esprit") >= 0) {
        bridge = "Merci pour cette franchise. ";
      } else {
        bridge = "Merci. ";
      }
    }

    var personal = "";
    if (item.id === "structure_pensee" && lastUserText && /métier|metier|travail|atelier|client/.test(lastUserText.toLowerCase())) {
      personal = " Ancrez-vous dans quelque chose que vous faites vraiment, pas dans un exemple inventé.";
    }
    if (item.id === "dialectique" && hints.indexOf("dialectique_signal") >= 0) {
      personal = " Partez d'un cas réel récent, même modeste.";
    }

    return {
      itemId: item.id,
      text: bridge + base + personal
    };
  }

  function discoveryNext(state) {
    var turns = state.turns || [];
    var itemsCovered = state.itemsCovered || [];
    var lastUser = null;
    for (var i = turns.length - 1; i >= 0; i--) {
      if (turns[i].role === "user") {
        lastUser = turns[i];
        break;
      }
    }
    var lastText = lastUser ? lastUser.text : "";
    var minItems = ARCHIPEL_DATA.discoveryMinItems || 6;

    var requiredLeft = ARCHIPEL_DATA.discoveryItems.filter(function (it) {
      return !it.optional && itemsCovered.indexOf(it.id) < 0;
    });

    if (itemsCovered.length >= minItems && requiredLeft.length === 0) {
      return {
        done: true,
        itemId: null,
        text:
          "On a parcouru l'essentiel de la découverte. Je vais assembler votre carte d'adaptation (ton, canaux, façon de penser) à partir de ce que vous avez vraiment dit — à l'écrit et à l'oral. Vous pourrez la modifier ensuite."
      };
    }

    var item = nextItem(itemsCovered);
    var q = craftDiscoveryQuestion(item, turns, lastText);
    return {
      done: false,
      itemId: q.itemId,
      text: q.text
    };
  }

  function discoveryOpening() {
    var item = ARCHIPEL_DATA.discoveryItems[0];
    return {
      done: false,
      itemId: item.id,
      text:
        "Bonjour. Je suis l'agent de découverte de l'Archipel. " +
        "Ici, pas de cases à cocher : vous répondez librement à l'écrit ou à l'oral (bouton micro). " +
        "Les questions changent selon ce que vous dites — pas de parcours identique pour tout le monde.\n\n" +
        pick(item.seeds)
    };
  }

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
      channelNote = " Vous pouvez répondre à l'oral si c'est plus naturel.";
    } else if (adaptation.oralShare <= 25 && adaptation.channelUsage) {
      channelNote = " Prenez le temps d'écrire si vous préférez.";
    }

    var prompts = [
      "Sur l'île « " +
        target.name +
        " » : " +
        target.mission +
        " " +
        (metierHint
          ? "Ancrez-vous dans votre réalité (" + metierHint.slice(0, 60) + "…)."
          : "Ancrez-vous dans une situation réelle de votre travail.") +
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
    if (lastUserText && lastUserText.split(/\s+/).length < 15) {
      text =
        "Je note votre réponse. Pouvez-vous développer un peu avec un exemple concret de votre quotidien ? " +
        text;
    } else if (lastUserText) {
      text = "Merci. On enchaîne. " + text;
    }

    return {
      islandId: target.id,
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
