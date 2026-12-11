/**
 * Agent conversationnel — 100 % Gemini (plus de mode offline local)
 * Découverte + formateur : chaque tour passe par /api/gemini
 */
(function (global) {
  "use strict";

  var GEMINI_ENDPOINT = "/api/gemini";

  /**
   * Appel Gemini chat (messages OpenAI-compatible).
   */
  async function callGeminiChat(opts) {
    var payload = {
      messages: opts.messages || [],
      temperature: typeof opts.temperature === "number" ? opts.temperature : 0.55,
      max_tokens: typeof opts.max_tokens === "number" ? opts.max_tokens : 900
    };
    var res = await fetch(GEMINI_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    var data = null;
    try {
      data = await res.json();
    } catch (e) {
      data = null;
    }
    if (!res.ok) {
      var errMsg =
        (data && (data.error || data.detail)) ||
        "Erreur Gemini HTTP " + res.status;
      throw new Error(typeof errMsg === "string" ? errMsg : JSON.stringify(errMsg));
    }
    if (!data || !data.text) {
      throw new Error("Réponse Gemini vide");
    }
    return data;
  }

  function turnsToMessages(turns, limit) {
    var list = turns || [];
    if (limit && list.length > limit) list = list.slice(list.length - limit);
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      if (!t || !t.text) continue;
      if (t.role === "user") {
        out.push({ role: "user", content: String(t.text) });
      } else if (t.role === "agent" || t.role === "assistant") {
        out.push({ role: "assistant", content: String(t.text) });
      }
    }
    return out;
  }

  function discoverySystemPrompt() {
    return (
      (global.ARCHIPEL_DATA && ARCHIPEL_DATA.discoveryAgentPrompt) ||
      "Tu es l'agent de découverte de L'Archipel de l'IA. Questions simples, une à la fois."
    );
  }

  function trainerSystemPrompt() {
    return (
      (global.ARCHIPEL_DATA && ARCHIPEL_DATA.trainerAgentPrompt) ||
      "Tu es l'agent formateur de L'Archipel de l'IA. Une question ou micro-mission simple à la fois."
    );
  }

  function buildDiscoveryContext(state) {
    var covered = (state && state.itemsCovered) || [];
    var usage = (state && state.channelUsage) || {};
    var nTurns = ((state && state.turns) || []).filter(function (t) {
      return t.role === "user";
    }).length;
    var demo = state && state.isDemo;
    var lines = [
      "Contexte technique (ne pas afficher tel quel à l'utilisateur) :",
      "- Échanges utilisateur déjà faits : " + nTurns,
      "- Canaux : écrit=" + (usage.written || 0) + ", oral=" + (usage.oral || 0),
      "- Mode démo ESSAI : " + (demo ? "oui (découverte courte, conclure plus tôt)" : "non")
    ];
    if (covered.length) {
      lines.push("- Thèmes déjà abordés côté app : " + covered.join(", "));
    }
    if (demo) {
      lines.push(
        "- En démo, après 3 à 4 réponses utiles de l'utilisateur, propose de conclure la découverte."
      );
    }
    lines.push(
      "- Si tu proposes de conclure, termine ton message par la ligne exacte : [[DONE]]"
    );
    lines.push(
      "- Si tu proposes une pause et attends un retour plus tard, termine par : [[PAUSE]]"
    );
    return lines.join("\n");
  }

  function buildTrainerContext(state) {
    var progress = (state && state.islandProgress) || {};
    var adaptation = (state && state.adaptation) || {};
    var islands = (global.ARCHIPEL_DATA && ARCHIPEL_DATA.islands) || [];
    var islandLines = islands
      .map(function (isl) {
        var p = progress[isl.id] || {};
        return (
          "  · " +
          (isl.title || isl.id) +
          " [" +
          isl.id +
          "] statut=" +
          (p.status || "todo")
        );
      })
      .join("\n");
    var profileHint = "";
    if (adaptation && adaptation.agentInstructions) {
      profileHint = String(adaptation.agentInstructions).slice(0, 800);
    } else if (adaptation && adaptation.summaryCards) {
      profileHint = (adaptation.summaryCards || [])
        .map(function (c) {
          return (c.k || "") + ": " + (c.v || "");
        })
        .join(" | ")
        .slice(0, 600);
    }
    var lines = [
      "Contexte technique (ne pas afficher tel quel) :",
      "- Îles / progression :\n" + (islandLines || "  (aucune)"),
      profileHint
        ? "- Profil découverte :\n" + profileHint
        : "- Profil découverte : pas encore renseigné",
      "- Termine par [[PAUSE]] si tu proposes une pause."
    ];
    return lines.join("\n");
  }

  function stripMarkers(text) {
    var t = String(text || "");
    var meta = { done: false, pause: false };
    if (/\[\[DONE\]\]/i.test(t)) {
      meta.done = true;
      t = t.replace(/\[\[DONE\]\]/gi, "").trim();
    }
    if (/\[\[PAUSE\]\]/i.test(t)) {
      meta.pause = true;
      t = t.replace(/\[\[PAUSE\]\]/gi, "").trim();
    }
    return { text: t, meta: meta };
  }

  async function discoveryOpening() {
    var messages = [
      { role: "system", content: discoverySystemPrompt() },
      {
        role: "system",
        content:
          "La conversation commence maintenant. Salue brièvement, explique en une phrase qu'il n'y a pas de cases à cocher, que l'écrit et l'oral sont OK, puis pose UNE première question très simple pour se présenter (travail, moment présent). Pas de métaphore compliquée."
      },
      { role: "user", content: "Bonjour, on commence." }
    ];
    var res = await callGeminiChat({ messages: messages, temperature: 0.6 });
    var parsed = stripMarkers(res.text);
    return {
      done: false,
      itemId: "ouverture",
      conduct: "opening",
      text: parsed.text,
      source: "gemini"
    };
  }

  async function discoveryNext(state) {
    var history = turnsToMessages(state.turns, 24);
    var messages = [
      { role: "system", content: discoverySystemPrompt() },
      { role: "system", content: buildDiscoveryContext(state) }
    ].concat(history);

    var res = await callGeminiChat({ messages: messages, temperature: 0.55 });
    var parsed = stripMarkers(res.text);
    return {
      done: !!parsed.meta.done,
      itemId: state.discoveryCurrentItemId || null,
      conduct: parsed.meta.done ? "done" : parsed.meta.pause ? "pause" : "question",
      text: parsed.text,
      source: "gemini"
    };
  }

  async function trainerNext(state) {
    var history = turnsToMessages(state.trainerTurns || state.turns, 24);
    var messages = [
      { role: "system", content: trainerSystemPrompt() },
      { role: "system", content: buildTrainerContext(state) }
    ].concat(history);

    if (!history.length) {
      messages.push({
        role: "user",
        content:
          "On démarre le dialogue formateur. Propose un premier pas simple lié à la formation IA, adapté au profil si disponible."
      });
    }

    var res = await callGeminiChat({ messages: messages, temperature: 0.55 });
    var parsed = stripMarkers(res.text);
    return {
      islandId: null,
      conduct: parsed.meta.pause ? "pause" : "question",
      text: parsed.text,
      source: "gemini"
    };
  }

  global.ArchipelAgent = {
    callGeminiChat: callGeminiChat,
    discoveryOpening: discoveryOpening,
    discoveryNext: discoveryNext,
    trainerNext: trainerNext,
    extractHints: function () {
      return [];
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
