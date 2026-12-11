Object.assign(ARCHIPEL_DATA, {
  islands: [
    {
      id: "comprendre",
      number: 1,
      name: "Comprendre",
      emoji: "🧭",
      competence: "Comprendre",
      intention: "Expliquer les capacités, les limites et les risques de l'IA générative dans un contexte professionnel.",
      mission: "Analyser une réponse plausible et distinguer produit, supposé et vérifié.",
      preuve: "Explication des limites et risques applicables à votre métier.",
      criteres: [
        "Distingue production plausible et fait vérifié.",
        "Cite au moins deux limites pertinentes pour son métier.",
        "Identifie une situation où l'IA ne doit pas être utilisée sans validation humaine.",
        "Reformule le principe « l'outil s'adapte à la personne, pas l'inverse »."
      ],
      exercice: {
        titre: "Mission : Distinguer le plausible du vérifié",
        consigne: "Voici une réponse générée par une IA. Identifiez ce qui est plausible, vérifiable, et ce qui nécessite une validation humaine.",
        exemple: "« Selon les données 2024, le taux de satisfaction client de votre secteur est de 87 %. Les entreprises qui utilisent l'IA voient une hausse de 34 % de productivité en 3 mois. »",
        questions: [
          { id: "q1", label: "Quels éléments sont vérifiables ?", type: "textarea" },
          { id: "q2", label: "Quels risques si cette réponse est utilisée telle quelle ?", type: "textarea" },
          { id: "q3", label: "Dans votre métier, une situation où l'IA ne doit pas être utilisée sans validation humaine ?", type: "textarea" }
        ]
      }
    },
    {
      id: "dialoguer",
      number: 2,
      name: "Dialoguer",
      emoji: "💬",
      competence: "Dialoguer",
      intention: "Formuler une demande contextualisée et exploitable, puis itérer.",
      mission: "Réécrire une demande vague avec contexte, tâche, contraintes et format.",
      preuve: "Instruction métier réutilisable.",
      criteres: [
        "Produit une demande incluant rôle, contexte, tâche et format attendu.",
        "Reformule après une réponse imparfaite.",
        "Gère le contexte sensible sans saisir de données interdites."
      ],
      exercice: {
        titre: "Mission : Transformer une demande vague",
        consigne: "Réécrivez la demande en version structurée et exploitable.",
        exemple: "« Fais-moi un mail pour le client. »",
        questions: [
          { id: "q1", label: "Rôle + contexte", type: "textarea" },
          { id: "q2", label: "Tâche précise + format attendu", type: "textarea" },
          { id: "q3", label: "Contraintes et points de vigilance", type: "textarea" },
          { id: "q4", label: "Votre instruction complète (prête à coller)", type: "textarea" }
        ]
      }
    },
    {
      id: "produire",
      number: 3,
      name: "Produire",
      emoji: "🛠️",
      competence: "Produire",
      intention: "Utiliser un assistant pour réaliser une tâche réelle ou simulée.",
      mission: "Réaliser une tâche métier avec un outil autorisé et obtenir un livrable daté.",
      preuve: "Livrable métier daté et exploitable.",
      criteres: [
        "Choisit un outil adapté à la tâche.",
        "Produit un livrable utilisable.",
        "Documente le temps passé."
      ],
      exercice: {
        titre: "Mission : Produire un livrable réel",
        consigne: "Choisissez une tâche de votre quotidien et produisez un premier livrable avec l'IA (sans données sensibles).",
        questions: [
          { id: "q1", label: "Quelle tâche avez-vous choisie ?", type: "text" },
          { id: "q2", label: "Temps avant (min)", type: "number" },
          { id: "q3", label: "Temps avec IA (min)", type: "number" },
          { id: "q4", label: "Décrivez le livrable obtenu", type: "textarea" },
          { id: "q5", label: "Qu'avez-vous dû corriger ?", type: "textarea" }
        ]
      }
    },
    {
      id: "controler",
      number: 4,
      name: "Contrôler",
      emoji: "✅",
      competence: "Contrôler",
      intention: "Vérifier, corriger et expliquer les résultats de l'IA.",
      mission: "Repérer une erreur, vérifier, corriger et expliquer.",
      preuve: "Grille de contrôle appliquée.",
      criteres: [
        "Applique une grille de contrôle systématique.",
        "Identifie au moins une erreur ou un risque.",
        "Corrige et documente la correction."
      ],
      exercice: {
        titre: "Mission : Appliquer une grille de contrôle",
        consigne: "Utilisez la grille sur un résultat d'IA (le vôtre ou l'exemple).",
        questions: [
          { id: "q1", label: "Exactitude factuelle — affirmations non vérifiées ?", type: "textarea" },
          { id: "q2", label: "Cohérence métier — adapté à votre contexte ?", type: "textarea" },
          { id: "q3", label: "Données sensibles — informations interdites ?", type: "textarea" },
          { id: "q4", label: "Action corrective réalisée", type: "textarea" }
        ]
      }
    },
    {
      id: "organiser",
      number: 5,
      name: "Organiser",
      emoji: "📋",
      competence: "Décider et organiser",
      intention: "Classer les tâches et décrire les irritants pour prioriser.",
      mission: "Cartographier les tâches et identifier les irritants prioritaires.",
      preuve: "Carte des tâches et matrice d'irritants.",
      criteres: [
        "Classe les tâches selon fréquence, effort et risque.",
        "Identifie au moins un irritant prioritaire.",
        "Propose un ordre de traitement réaliste."
      ],
      exercice: {
        titre: "Mission : Cartographier vos tâches",
        consigne: "Listez 4 à 6 tâches récurrentes et évaluez-les.",
        questions: [
          { id: "q1", label: "Liste des tâches (une par ligne) + fréquence", type: "textarea" },
          { id: "q2", label: "Irritant n°1", type: "textarea" },
          { id: "q3", label: "Pourquoi prioritaire ?", type: "textarea" },
          { id: "q4", label: "Premier petit gain réaliste", type: "textarea" }
        ]
      }
    },
    {
      id: "transformer",
      number: 6,
      name: "Transformer",
      emoji: "🚀",
      competence: "Optimiser et transformer",
      intention: "Proposer une amélioration mesurable avec feuille de route.",
      mission: "Définir une piste, prérequis, risques, responsabilités et indicateurs.",
      preuve: "Plan d'expérimentation + feuille de route 30/60/90.",
      criteres: [
        "Définit une expérimentation claire et bornée.",
        "Identifie les points de contrôle humain.",
        "Propose des indicateurs de gain."
      ],
      exercice: {
        titre: "Mission : Construire votre feuille de route",
        consigne: "Choisissez une amélioration et construisez un plan 30 / 60 / 90 jours.",
        questions: [
          { id: "q1", label: "Piste d'amélioration", type: "textarea" },
          { id: "q2", label: "À 30 jours", type: "textarea" },
          { id: "q3", label: "À 60 jours", type: "textarea" },
          { id: "q4", label: "À 90 jours + indicateurs", type: "textarea" },
          { id: "q5", label: "Points de contrôle humain", type: "textarea" },
          { id: "q6", label: "Freins anticipés", type: "textarea" }
        ]
      }
    }
  ],

  levels: [
    { value: 0, label: "Non réalisé", description: "La compétence n'est pas mobilisée ou le résultat est inutilisable." },
    { value: 1, label: "Réalisé avec assistance", description: "Réussite avec aide de l'intervenant, d'un pair ou d'un exemple fourni." },
    { value: 2, label: "Autonome", description: "Réussite seul(e) sur une situation réelle, avec un livrable exploitable." },
    { value: 3, label: "Maîtrisé", description: "Réussite autonome, capacité à expliquer, adapter et transmettre la méthode." }
  ],

  competenceSelfEval: [
    { id: "comprendre", label: "Comprendre les capacités, limites et risques de l'IA" },
    { id: "dialoguer", label: "Formuler une demande claire et itérer" },
    { id: "produire", label: "Produire un livrable métier avec l'IA" },
    { id: "controler", label: "Vérifier et corriger les résultats" },
    { id: "organiser", label: "Classer les tâches et prioriser les irritants" },
    { id: "transformer", label: "Proposer une amélioration mesurable" }
  ],

  j30Questions: [
    { id: "actions", label: "Statut des 3 actions du plan", type: "actions" },
    { id: "temps_reel", label: "Temps réel sur la tâche suivie (min)", type: "number" },
    { id: "frequence", label: "Fréquence mensuelle de cette tâche", type: "number" },
    { id: "usage", label: "Utilisez-vous les méthodes apprises ?", type: "radio", options: [
      { value: "jamais", label: "Jamais" },
      { value: "une_fois", label: "Une fois" },
      { value: "regulierement", label: "Régulièrement" }
    ]},
    { id: "freins", label: "Freins rencontrés", type: "checkbox", options: [
      { value: "technique", label: "Technique" },
      { value: "organisationnel", label: "Organisationnel" },
      { value: "confiance", label: "Confiance" },
      { value: "temps", label: "Manque de temps" },
      { value: "aucun", label: "Aucun" }
    ]},
    { id: "commentaire", label: "Commentaire libre", type: "textarea" }
  ]
});

function buildAdaptationProfile(stateLike) {
  var turns = stateLike.turns || [];
  var channelUsage = stateLike.channelUsage || { written: 0, oral: 0 };
  var itemsCovered = stateLike.itemsCovered || [];
  var profile = {};
  var humanLines = [];
  var writtenTexts = [];
  var oralTexts = [];

  for (var i = 0; i < turns.length; i++) {
    var t = turns[i];
    if (t.role !== "user") continue;
    var text = String(t.text || "").trim();
    if (!text) continue;
    humanLines.push((t.itemId || "tour") + " [" + (t.channel || "written") + "] : " + text);
    if (t.channel === "oral") oralTexts.push(text);
    else writtenTexts.push(text);
    if (t.itemId) {
      profile[t.itemId] = {
        value: text,
        label: text.length > 120 ? text.slice(0, 117) + "..." : text,
        profile: text.length > 80 ? text.slice(0, 77) + "..." : text,
        channel: t.channel || "written"
      };
    }
  }

  function roughStats(texts) {
    if (!texts.length) return null;
    var joined = texts.join("\n");
    var words = joined.split(/\s+/).filter(Boolean);
    var sentences = joined.split(/[.!?]+/).filter(function (s) {
      return s.trim().length > 2;
    });
    var avg =
      words.length && sentences.length
        ? Math.round(words.length / sentences.length)
        : words.length;
    return {
      wordCount: words.length,
      sentenceCount: sentences.length,
      avgWordsPerSentence: avg,
      longForm: words.length > 120,
      shortForm: words.length > 0 && words.length < 40
    };
  }

  var sw = roughStats(writtenTexts);
  var so = roughStats(oralTexts);
  var totalCh = (channelUsage.written || 0) + (channelUsage.oral || 0);
  var oralShare = totalCh ? Math.round((100 * (channelUsage.oral || 0)) / totalCh) : 0;

  var observations = [];
  if (sw) {
    observations.push(
      "Ecrit : ~" + sw.wordCount + " mots, ~" + sw.avgWordsPerSentence + " m/phrase"
    );
  }
  if (so) {
    observations.push(
      "Oral : ~" + so.wordCount + " mots, ~" + so.avgWordsPerSentence + " m/phrase"
    );
  }
  observations.push(
    "Usage canaux : " +
      (channelUsage.written || 0) +
      " reponse(s) ecrite(s), " +
      (channelUsage.oral || 0) +
      " orale(s) (" +
      oralShare +
      "% oral)."
  );
  if (oralShare >= 60) {
    observations.push("Preference observee : oralite dominante.");
  } else if (oralShare <= 25 && totalCh >= 2) {
    observations.push("Preference observee : ecrit dominant.");
  } else if (totalCh >= 2) {
    observations.push("Preference observee : mixte ecrit/oral.");
  }

  var metier = profile.quotidien_metier || profile.ouverture;
  var objectif = profile.objectif_attente;
  var blocage = profile.rapport_blocage;

  var lines = [
    "Tu es l'agent formateur de L'Archipel de l'IA.",
    "Principe : la machine s'adapte a l'humain. Dialogue dynamique, champ libre ecrit ou oral, pas de QCM.",
    "Ne propose pas de reponses toutes faites. Une question ou micro-mission a la fois.",
    observations.join(" "),
    metier ? "Ancrage (formulation libre) : " + metier.value : null,
    objectif ? "Attente exprimee : " + objectif.value : null,
    blocage ? "Rapport au blocage : " + blocage.value : null,
    "Items de decouverte couverts : " + (itemsCovered.join(", ") || "aucun"),
    "Adapte consignes et exemples au mode d'expression reel. Pas de note ni classement."
  ];

  return {
    profile: profile,
    humanLines: humanLines,
    agentInstructions: lines.filter(Boolean).join("\n"),
    observations: observations,
    channelUsage: channelUsage,
    oralShare: oralShare,
    statsWritten: sw,
    statsOral: so,
    summaryCards: [
      {
        k: "Ecrit",
        v: sw
          ? sw.wordCount + " mots · ~" + sw.avgWordsPerSentence + " m/phrase"
          : "—"
      },
      {
        k: "Oral",
        v: so
          ? so.wordCount + " mots · ~" + so.avgWordsPerSentence + " m/phrase"
          : "—"
      },
      {
        k: "Usage oral",
        v: totalCh ? oralShare + "% des reponses" : "—"
      },
      {
        k: "Items couverts",
        v: String(itemsCovered.length)
      },
      {
        k: "Metier (extrait)",
        v: metier ? metier.profile : "—"
      },
      {
        k: "Attente (extrait)",
        v: objectif ? objectif.profile : "—"
      }
    ],
    discoveryPrompt: ARCHIPEL_DATA.discoveryAgentPrompt,
    trainerPrompt: ARCHIPEL_DATA.trainerAgentPrompt
  };
}
