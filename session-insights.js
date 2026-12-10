/**
 * Agrégats de session + synthèse formateur (règles locales + prompt Gemini)
 * Aucune donnée nominative : codes, niveaux, profils d'adaptation anonymisés.
 */
(function (global) {
  "use strict";

  var ISLAND_IDS = [
    "comprendre",
    "dialoguer",
    "produire",
    "evaluer",
    "automatiser",
    "transformer",
  ];

  /** Jeu de démo réaliste pour présenter la vue formateur offline */
  function demoParticipants(sessionId) {
    var samples = [
      {
        code: "K7M2PQ",
        islandsDone: 4,
        oralShare: 72,
        levels: { comprendre: 3, dialoguer: 3, produire: 2 },
        j30: false,
        metier: "logistique entrepôt",
        frein: "manque de temps sur le planning",
        attente: "gagner du temps sur les relances fournisseurs",
        updatedAt: hoursAgo(2),
      },
      {
        code: "H3W9RX",
        islandsDone: 6,
        oralShare: 35,
        levels: { comprendre: 4, dialoguer: 3, produire: 3, evaluer: 2 },
        j30: true,
        metier: "responsable magasin",
        frein: "peur de se tromper devant l'équipe",
        attente: "préparer des consignes claires",
        updatedAt: hoursAgo(5),
      },
      {
        code: "B4N8TL",
        islandsDone: 2,
        oralShare: 55,
        levels: { comprendre: 2 },
        j30: false,
        metier: "préparateur de commandes",
        frein: "outil métier peu flexible",
        attente: "moins de saisie manuelle",
        updatedAt: hoursAgo(1),
      },
      {
        code: "P2Q6VZ",
        islandsDone: 5,
        oralShare: 18,
        levels: { comprendre: 3, dialoguer: 4, produire: 3 },
        j30: false,
        metier: "assistante administrative",
        frein: "trop d'e-mails répétitifs",
        attente: "modèles de mails et compte-rendus",
        updatedAt: hoursAgo(3),
      },
      {
        code: "M9C1YD",
        islandsDone: 3,
        oralShare: 60,
        levels: { comprendre: 3, dialoguer: 2 },
        j30: false,
        metier: "chauffeur-livreur",
        frein: "peu de temps calme pour se former",
        attente: "astuces rapides utilisables sur le terrain",
        updatedAt: hoursAgo(4),
      },
      {
        code: "T5F8KA",
        islandsDone: 1,
        oralShare: 40,
        levels: { comprendre: 1 },
        j30: false,
        metier: "agent d'accueil",
        frein: "vocabulaire technique qui intimide",
        attente: "être à l'aise pour expliquer l'IA aux collègues",
        updatedAt: hoursAgo(6),
      },
      {
        code: "R1L7WN",
        islandsDone: 6,
        oralShare: 28,
        levels: { comprendre: 4, dialoguer: 4, produire: 4, evaluer: 3 },
        j30: true,
        metier: "responsable qualité",
        frein: "données sensibles",
        attente: "cadre d'usage sûr dans l'entreprise",
        updatedAt: hoursAgo(8),
      },
      {
        code: "G6S3HB",
        islandsDone: 4,
        oralShare: 50,
        levels: { comprendre: 3, dialoguer: 3, produire: 2 },
        j30: false,
        metier: "gestionnaire de stock",
        frein: "Excel partout, pas d'automatisation",
        attente: "réduire les erreurs de saisie",
        updatedAt: hoursAgo(2),
      },
    ];
    return samples.map(function (s) {
      return Object.assign({ sessionId: sessionId || "demo" }, s);
    });
  }

  function hoursAgo(h) {
    return new Date(Date.now() - h * 3600 * 1000).toISOString();
  }

  /**
   * Normalise une liste de participants (cloud ou démo) vers un format unique.
   */
  function normalizeList(list) {
    return (list || []).map(function (p) {
      var progress = p.islandProgress || {};
      var done =
        p.islandsDone != null
          ? p.islandsDone
          : Object.keys(progress).filter(function (k) {
              return progress[k] && progress[k].status === "done";
            }).length;
      var adapt = p.adaptation || {};
      var profile = adapt.profile || {};
      var metier =
        p.metier ||
        (profile.quotidien_metier && profile.quotidien_metier.profile) ||
        (profile.ouverture && profile.ouverture.profile) ||
        "";
      var frein =
        p.frein ||
        (profile.rapport_blocage && profile.rapport_blocage.profile) ||
        (profile.agacements && profile.agacements.profile) ||
        "";
      var attente =
        p.attente ||
        (profile.objectif_attente && profile.objectif_attente.profile) ||
        "";
      return {
        code: p.code || "—",
        islandsDone: done,
        oralShare:
          p.oralShare != null
            ? p.oralShare
            : adapt.oralShare != null
              ? adapt.oralShare
              : null,
        levels: p.levels || p.competenceLevels || {},
        j30: !!(p.j30 || (p.j30 && p.j30.done)),
        metier: String(metier || "").trim(),
        frein: String(frein || "").trim(),
        attente: String(attente || "").trim(),
        updatedAt: p.updatedAt || null,
        sessionId: p.sessionId || "demo",
      };
    });
  }

  function topKeywords(texts, limit) {
    var stop = {
      de: 1,
      la: 1,
      le: 1,
      les: 1,
      un: 1,
      une: 1,
      des: 1,
      et: 1,
      ou: 1,
      a: 1,
      à: 1,
      en: 1,
      dans: 1,
      pour: 1,
      sur: 1,
      avec: 1,
      qui: 1,
      que: 1,
      pas: 1,
      plus: 1,
      mon: 1,
      ma: 1,
      mes: 1,
      je: 1,
      il: 1,
      on: 1,
      ce: 1,
      se: 1,
      ne: 1,
      du: 1,
      au: 1,
      aux: 1,
      par: 1,
      est: 1,
      sont: 1,
      d: 1,
      l: 1,
      y: 1,
      ca: 1,
      ça: 1,
    };
    var counts = {};
    texts.forEach(function (t) {
      String(t || "")
        .toLowerCase()
        .replace(/[^a-zàâäéèêëïîôùûüç0-9\s-]/gi, " ")
        .split(/\s+/)
        .forEach(function (w) {
          if (w.length < 4 || stop[w]) return;
          counts[w] = (counts[w] || 0) + 1;
        });
    });
    return Object.keys(counts)
      .map(function (k) {
        return { word: k, n: counts[k] };
      })
      .sort(function (a, b) {
        return b.n - a.n;
      })
      .slice(0, limit || 8);
  }

  function detectDomain(metiersJoined) {
    var t = (metiersJoined || "").toLowerCase();
    if (/logist|entrep[oô]t|stock|livr|commande|pr[eé]parat/.test(t))
      return "logistique";
    if (/magasin|vente|client|accueil|commercial/.test(t)) return "commerce";
    if (/admin|secr[eé]t|comptable|rh|bureau/.test(t)) return "tertiaire";
    if (/atelier|prod|usine|qualit[eé]|technic/.test(t)) return "industrie";
    if (/soin|m[eé]dical|sant[eé]|social/.test(t)) return "sante_social";
    return "general";
  }

  /**
   * Agrégat anonymisé d'une cohorte.
   */
  function aggregate(participants) {
    var list = normalizeList(participants);
    var n = list.length;
    var sumDone = 0;
    var sumOral = 0;
    var oralN = 0;
    var j30 = 0;
    var islandHits = {};
    ISLAND_IDS.forEach(function (id) {
      islandHits[id] = 0;
    });
    var metiers = [];
    var freins = [];
    var attentes = [];

    list.forEach(function (p) {
      sumDone += p.islandsDone || 0;
      if (p.oralShare != null) {
        sumOral += p.oralShare;
        oralN++;
      }
      if (p.j30) j30++;
      if (p.metier) metiers.push(p.metier);
      if (p.frein) freins.push(p.frein);
      if (p.attente) attentes.push(p.attente);
      // approx: levels keys as started islands
      Object.keys(p.levels || {}).forEach(function (k) {
        if (islandHits[k] != null) islandHits[k]++;
      });
    });

    var avgDone = n ? Math.round((10 * sumDone) / n) / 10 : 0;
    var completionPct = n ? Math.round((100 * sumDone) / (n * 6)) : 0;
    var avgOral = oralN ? Math.round(sumOral / oralN) : null;
    var domain = detectDomain(metiers.join(" "));

    return {
      count: n,
      avgIslandsDone: avgDone,
      completionPct: completionPct,
      avgOralShare: avgOral,
      j30Count: j30,
      j30Pct: n ? Math.round((100 * j30) / n) : 0,
      islandHits: islandHits,
      topMetiers: topKeywords(metiers, 6),
      topFreins: topKeywords(freins, 6),
      topAttentes: topKeywords(attentes, 6),
      domain: domain,
      metierSamples: metiers.slice(0, 5),
      freinSamples: freins.slice(0, 5),
      attenteSamples: attentes.slice(0, 5),
      participants: list,
    };
  }

  /**
   * Synthèse locale (sans LLM) — toujours disponible.
   */
  function ruleBasedReport(agg) {
    var domainLabels = {
      logistique: "logistique / opérations",
      commerce: "commerce / relation client",
      tertiaire: "tertiaire / administratif",
      industrie: "industrie / production",
      sante_social: "santé / social",
      general: "multi-métiers",
    };
    var domain = domainLabels[agg.domain] || agg.domain;
    var weakIsland = null;
    var minHit = Infinity;
    Object.keys(agg.islandHits).forEach(function (id) {
      if (agg.islandHits[id] < minHit) {
        minHit = agg.islandHits[id];
        weakIsland = id;
      }
    });

    var pedagogy = [];
    pedagogy.push(
      "Cohorte de " +
        agg.count +
        " participant(s), profil dominant : " +
        domain +
        "."
    );
    pedagogy.push(
      "Complétion moyenne : " +
        agg.completionPct +
        "% des îles (" +
        agg.avgIslandsDone +
        "/6)."
    );
    if (agg.avgOralShare != null) {
      pedagogy.push(
        "Canal d'expression moyen : " +
          agg.avgOralShare +
          "% oral — " +
          (agg.avgOralShare >= 55
            ? "privilégier ateliers oraux et reformulation à voix haute."
            : agg.avgOralShare <= 30
              ? "privilégier supports écrits et temps de rédaction."
              : "garder un mix écrit / oral.")
      );
    }
    if (weakIsland) {
      pedagogy.push(
        "Île la moins abordée : « " +
          weakIsland +
          " » — prévoir un focus court en plénière ou en rattrapage."
      );
    }
    if (agg.topFreins.length) {
      pedagogy.push(
        "Freins récurrents (mots-clés) : " +
          agg.topFreins
            .slice(0, 4)
            .map(function (x) {
              return x.word;
            })
            .join(", ") +
          "."
      );
    }
    if (agg.j30Pct < 40 && agg.count > 2) {
      pedagogy.push(
        "Suivi J+30 encore faible (" +
          agg.j30Pct +
          "%) — relancer avec un micro-objectif unique par personne."
      );
    }

    var company = [];
    var apps = [];
    if (agg.domain === "logistique") {
      company.push(
        "Ancrer les cas pratiques sur relances fournisseurs, planning de préparation et contrôle d'écarts de stock."
      );
      company.push(
        "Mettre en place une charte d'usage IA sur les données clients / transporteurs (ce qui ne doit jamais être collé dans un outil grand public)."
      );
      apps.push({
        title: "Assistant relances fournisseurs",
        idea: "No-code (Make/Zapier + table) : à partir d'une liste de retards, générer des mails de relance personnalisés validés par un humain avant envoi.",
      });
      apps.push({
        title: "Brief de tournée en 3 puces",
        idea: "Mini-app / GPT interne : le préparateur dicte le contexte, l'outil sort un brief clair pour le livreur (sans données nominatives clients si possible).",
      });
      apps.push({
        title: "Check-list écarts de stock",
        idea: "Formulaire simple + reformulation IA : transformer un constat terrain en fiche d'écart standardisée pour la qualité.",
      });
    } else if (agg.domain === "commerce") {
      company.push(
        "Travailler les scripts de réponse client et la reformulation d'objections avec validation manager."
      );
      apps.push({
        title: "Générateur de réponses client",
        idea: "Bibliothèque de situations + ton de marque : proposition de réponse, toujours relue avant envoi.",
      });
      apps.push({
        title: "Fiche produit en langage client",
        idea: "À partir des specs techniques, produire une fiche claire pour le rayon ou le site.",
      });
    } else if (agg.domain === "tertiaire") {
      company.push(
        "Cibler les tâches répétitives (mails, CR, classements) et les sécuriser (pas de données RH/santé dans les outils grand public)."
      );
      apps.push({
        title: "Compte-rendu de réunion structuré",
        idea: "Dictée ou notes brutes → CR avec décisions, responsables, dates — modèle unique entreprise.",
      });
      apps.push({
        title: "Boîte à modèles de mails",
        idea: "Catalogue de situations (relance, confirmation, demande d'info) avec variables à remplir.",
      });
    } else if (agg.domain === "industrie") {
      company.push(
        "Lier l'IA à la qualité et aux modes opératoires : reformuler, jamais remplacer la validation terrain."
      );
      apps.push({
        title: "Traducteur mode opératoire",
        idea: "Passer d'un jargon technique à une consigne illustrée pour les nouveaux arrivants.",
      });
    } else {
      company.push(
        "Identifier 2 ou 3 tâches transverses (mail, synthèse, check-list) communes à la cohorte pour un pilote IA partagé."
      );
      apps.push({
        title: "Assistant de synthèse",
        idea: "Transformer notes éparses en plan d'action daté, validé par le manager de proximité.",
      });
      apps.push({
        title: "FAQ métier vivante",
        idea: "Les questions récurrentes de la formation alimentent une base interne, enrichie au fil des sessions.",
      });
    }

    if (agg.attenteSamples.length) {
      company.push(
        "Attentes exprimées (extraits anonymes) : « " +
          agg.attenteSamples.slice(0, 2).join(" » · « ") +
          " »."
      );
    }

    return {
      domainLabel: domain,
      pedagogy: pedagogy,
      company: company,
      apps: apps,
      generatedAt: new Date().toISOString(),
      source: "rules",
    };
  }

  /**
   * Prompt structuré pour Gemini (ou autre LLM).
   * Entrée = agrégats uniquement, jamais de noms ni de textes nominatifs longs.
   */
  function buildGeminiPrompt(agg, orgName) {
    orgName = orgName || "l'entreprise cliente";
    return [
      "Tu es un conseiller formation IA pour organismes de formation professionnelle (France).",
      "Tu reçois UNIQUEMENT des agrégats anonymisés d'une session « L'Archipel de l'IA ».",
      "Interdictions : inventer des individus, faire du profilage RH, citer des personnes, juger des salariés.",
      "Tu produis un livrable utile au formateur et à " + orgName + ".",
      "",
      "## Données agrégées",
      JSON.stringify(
        {
          participants: agg.count,
          completionPct: agg.completionPct,
          avgIslandsDone: agg.avgIslandsDone,
          avgOralShare: agg.avgOralShare,
          j30Pct: agg.j30Pct,
          domainGuess: agg.domain,
          topMetiers: agg.topMetiers,
          topFreins: agg.topFreins,
          topAttentes: agg.topAttentes,
          islandHits: agg.islandHits,
          metierSamples: agg.metierSamples,
          freinSamples: agg.freinSamples,
          attenteSamples: agg.attenteSamples,
        },
        null,
        2
      ),
      "",
      "## Format de réponse (Markdown strict)",
      "### 1. Lecture de cohorte",
      "5–8 lignes : profil dominant, canaux, points de friction, niveau d'avancement.",
      "",
      "### 2. Recommandations pédagogiques (prochaine session / J+30)",
      "3 à 5 actions concrètes pour le formateur (durée, format, île ciblée).",
      "",
      "### 3. Recommandations pour l'entreprise",
      "3 à 5 pistes d'ancrage dans le travail réel (charte, cas d'usage, gouvernance données).",
      "",
      "### 4. Idées d'applications / automatisations (no-code ou léger)",
      "3 à 5 idées personnalisées au contexte détecté. Pour chacune : titre, problème réglé, stack simple (ex. Forms + Make + table), précaution données.",
      "",
      "### 5. Message prêt à envoyer au client (optionnel)",
      "Un paragraphe courtois, non commercial agressif, qui résume la suite possible.",
      "",
      "Ton : professionnel, clair, orienté action. Français de France.",
    ].join("\n");
  }

  /**
   * Appel Gemini.
   * Priorité :
   *   1. API Vercel sécurisée (/api/gemini) → clé côté serveur
   *   2. Fallback window.__ARCHIPEL_GEMINI__ (dev local uniquement)
   */
  async function callGemini(agg, options) {
    options = options || {};
    var cfg = options.config || global.__ARCHIPEL_GEMINI__ || {};
    var orgName = options.orgName || cfg.orgName || "";
    var prompt = buildGeminiPrompt(agg, orgName);

    // 1) Essai via l'API Vercel (clé protégée)
    try {
      var apiRes = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt, orgName: orgName }),
      });
      if (apiRes.ok) {
        var apiData = await apiRes.json();
        if (apiData && apiData.text) {
          return {
            text: apiData.text,
            source: "gemini",
            model: apiData.model || "gemini-2.0-flash",
            generatedAt: apiData.generatedAt || new Date().toISOString(),
            prompt: prompt,
          };
        }
      }
      // Si 404/500 on tombe sur le fallback
    } catch (e) {
      // Réseau / API absente → fallback
    }

    // 2) Fallback local (dev) avec clé dans index.html
    var apiKey = options.apiKey || cfg.apiKey;
    if (!apiKey) {
      throw new Error(
        "Gemini indisponible. Sur Vercel : définissez GEMINI_API_KEY. En local : window.__ARCHIPEL_GEMINI__ = { apiKey: '…' }"
      );
    }
    var model = options.model || cfg.model || "gemini-2.0-flash";
    var url =
      "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(model) +
      ":generateContent?key=" +
      encodeURIComponent(apiKey);
    var res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 2048,
        },
      }),
    });
    if (!res.ok) {
      var errText = await res.text();
      throw new Error("Gemini HTTP " + res.status + " — " + errText.slice(0, 200));
    }
    var data = await res.json();
    var text =
      data &&
      data.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts &&
      data.candidates[0].content.parts[0] &&
      data.candidates[0].content.parts[0].text;
    if (!text) throw new Error("Réponse Gemini vide");
    return {
      text: text,
      source: "gemini",
      model: model,
      generatedAt: new Date().toISOString(),
      prompt: prompt,
    };
  }

  global.ArchipelInsights = {
    demoParticipants: demoParticipants,
    normalizeList: normalizeList,
    aggregate: aggregate,
    ruleBasedReport: ruleBasedReport,
    buildGeminiPrompt: buildGeminiPrompt,
    callGemini: callGemini,
    ISLAND_IDS: ISLAND_IDS,
  };
})(typeof window !== "undefined" ? window : globalThis);
