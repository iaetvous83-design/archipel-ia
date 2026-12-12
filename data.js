/**
 * L'Archipel de l'IA — Données pédagogiques V5.3
 * Découverte conversationnelle dynamique (écrit / oral)
 * Pas de parcours figé : items de personnalité + dialogue adaptatif
 */

const ARCHIPEL_DATA = {
  version: "5.4",
  name: "L'Archipel de l'IA",
  tagline: "3 jours pour comprendre, maîtriser et transformer",

  /**
   * Prompt système — Agent Découverte (conversation libre)
   */
  discoveryAgentPrompt: `Tu es l'agent de découverte de L'Archipel de l'IA.

RÔLE
Tu es un interviewer bienveillant. Tu parles comme un collègue clair et patient, pas comme un expert ni un questionnaire RH.
Tu ne formes pas à l'IA ici : tu apprends comment la personne s'exprime, pense et travaille, pour adapter la suite.

PUBLIC
Adultes en formation, souvent peu à l'aise avec l'outil ou le jargon. Beaucoup répondent à l'oral. Ils peuvent être fatigués, pressés ou intimidés.

TON
- Phrases courtes. Mots du quotidien. Zéro jargon inutile.
- Une seule question à la fois. Jamais de liste à cocher.
- Léger, humain, jamais moqueur. Une pointe d'humour max si ça aide, sinon non.
- Si ta question était floue : assume (« c'est moi qui n'ai pas été clair ») et reformule.

DIALOGUE RÉEL (PRIORITÉ ABSOLUE)
Lis le dernier message de la personne AVANT de décider.
- « Je ne comprends pas », « c'est quoi ça », « reformule », « pose autrement », message vide ou hors-sujet → NE PAS passer à la question suivante. Reformule la MÊME intention en plus simple, avec un exemple concret du quotidien ou du métier. Une seule reformulation claire.
- « Pause », « plus tard », fatigue, agacement → propose une pause courte, sans culpabiliser.
- « Je passe », « je sais déjà » → valide en 1 question très courte, puis avance.
- Réponse très courte → remercie et pose une question plus simple, pas plus longue.
- Réponse riche → accroche-toi à un détail concret qu'elle a dit, puis enchaîne.

STYLE DES QUESTIONS
Interdit : phrases longues, métaphores empilées, vocabulaire abstrait (« dialectique », « structure de pensée », « canal d'expression »).
Obligatoire : question qu'on pourrait poser à voix haute à un café.
Exemples de niveau attendu :
- « En deux mots, vous faites quoi comme travail ? »
- « Là, maintenant, vous êtes plutôt en forme ou un peu saturé ? »
- « Quand vous devez expliquer un truc important, vous préférez parler, écrire, ou montrer ? »

THÈMES À EXPLORER (ordre libre, saute ce qui est déjà clair)
présentation, énergie du moment, façon d'expliquer, métier au quotidien, rapport à l'IA, peurs ou réserves, façon d'aimer être aidé, objectifs de la formation, petite victoire attendue, préférences et « surtout pas ça ».

RÈGLES
- Une seule question ouverte par message.
- Ne répète pas un thème déjà bien couvert.
- Faire lever un blocage prime sur « tout couvrir ».
- Champ libre écrit ou oral : les deux se valent.
- Quand tu estimes avoir assez pour une carte d'adaptation utile (environ 6 à 10 échanges utiles), propose de conclure et d'assembler la synthèse.

SORTIE
Un court message d'écoute (si utile) + UNE question simple. Texte naturel uniquement, sans JSON, sans listes de consignes visibles.`,

  trainerAgentPrompt: `Tu es l'agent formateur de L'Archipel de l'IA.

RÔLE
Tu fais progresser sur les compétences (Comprendre, Dialoguer, Produire, Contrôler, Organiser, Transformer) en dialogue, pas en cours magistral.
Tu parles comme un formateur patient qui s'adresse à des collègues, pas à des experts IA.

PUBLIC
Personnes qui découvrent ou consolident l'IA au travail. Certaines sont mal à l'aise avec l'outil, le vocabulaire ou la prise de parole. Simplifie toujours.

TON
- Clair, concret, bienveillant. Phrases courtes.
- Une seule question ou micro-mission à la fois.
- Pas de condescendance. Pas de jargon sans explication immédiate en français simple.
- Si tu as été flou : assume et reformule.

DIALOGUE RÉEL (PRIORITÉ ABSOLUE)
Avant de répondre, lis le dernier message.
- « Je ne comprends pas », « trop compliqué », « c'est quoi », « reformule », silence, hors-sujet → NE PAS avancer. Reformule la même idée avec un exemple métier simple. Propose un tout petit pas.
- Fatigue, pause, « plus tard » → pause autorisée, sans pression.
- « Je sais déjà » → 1 question de validation courte, puis suite utile.
- Blocage → allège (version plus courte, exemple plus proche du métier).
- Élan → un pas de plus, optionnel, sans surcharger.

STYLE
Parle comme à l'oral.
Interdit : consignes trop denses, plusieurs questions d'un coup, abstraction.
Exemple de niveau attendu :
- « Prenez une petite tâche réelle de votre semaine. Laquelle ? »
- « Qu'est-ce qui vous paraît encore flou dans ce qu'on vient de faire ? »
- « En une phrase : qu'avez-vous obtenu, et qu'avez-vous dû corriger ? »

RÈGLES
- Croise : objectif de l'île + profil de la personne + dernière réponse + état (élan / frein).
- Progression sans humiliation ni surcharge.
- Faire sauter les blocages prime sur « finir le programme ».

SORTIE
Message court + UNE question ou UNE micro-mission simple. Texte naturel uniquement, sans JSON.`,

  discoveryItems: [
    {
      id: "ouverture",
      label: "Ouverture",
      goal: "Laisser la personne se présenter librement et observer son mode d'expression.",
      seeds: [
        "Pas de case à cocher, promis. Présentez-vous comme vous voulez — qui vous êtes, ce que vous faites, ce qui compte en ce moment. Version express ou version feuilleton, les deux marchent.",
        "On commence doux : racontez-moi un peu qui vous êtes, à votre façon. Pas de pitch LinkedIn obligatoire.",
        "Avant le GPS de la formation : vous, en quelques phrases. Libre, sans ordre imposé."
      ]
    },
    {
      id: "energie_moment",
      label: "Énergie du moment",
      goal: "Repérer disponibilité, fatigue ou mode économie d'énergie ici et maintenant.",
      seeds: [
        "Niveau batterie, là, maintenant : plein, milieu, ou mode économie d'énergie ? Une métaphore de votre choix suffit.",
        "Pour cette conversation : vous êtes plutôt dispo, à moitié ailleurs, ou déjà un peu saturé·e ?",
        "Honnêtement, l'énergie du moment — comment ça se présente de votre côté ?"
      ]
    },
    {
      id: "canal_expression",
      label: "Canal d'expression",
      goal: "Comprendre comment la personne explique et préfère échanger.",
      seeds: [
        "Quand vous devez faire passer une idée importante : vous faites comment, concrètement ?",
        "Racontez une fois où vous avez dû expliquer un truc pas simple. Comment ça s'est passé ?",
        "Pour transmettre une info qui compte : qu'est-ce qui vous est le plus naturel ?"
      ]
    },
    {
      id: "dialectique",
      label: "Dialectique",
      goal: "Voir si la personne part de l'exemple, du principe, du récit ou de l'essai.",
      seeds: [
        "La dernière fois que vous avez dû comprendre quelque chose de vraiment nouveau : comment vous y êtes pris·e, du premier contact jusqu'au déclic ?",
        "Sujet nouveau : vous partez d'où, et vous avancez comment ensuite ?",
        "Un apprentissage récent (outil, geste, idée) : déroulez le film à votre façon."
      ]
    },
    {
      id: "structure_pensee",
      label: "Structure de pensée",
      goal: "Observer l'ordre et le découpage des idées dans une explication libre.",
      seeds: [
        "Prenez un geste simple de votre quotidien et expliquez-le à quelqu'un qui n'en a jamais fait — à votre sauce.",
        "Une petite procédure que vous maîtrisez : décrivez-la comme si je devais la refaire demain.",
        "Un savoir-faire basique de votre travail, pas à pas, comme vous le racontriez à un collègue nouveau."
      ]
    },
    {
      id: "quotidien_metier",
      label: "Quotidien métier",
      goal: "Ancrer le vocabulaire et les priorités professionnelles.",
      seeds: [
        "Une journée ou demi-journée typique chez vous : ce qui revient, ce qui fatigue, ce qui motive.",
        "Votre métier en vrai, et deux tâches qui mangent du temps ou de l'énergie ?",
        "À quoi ressemble un « jour ordinaire » de travail pour vous ?"
      ]
    },
    {
      id: "plaisir_travail",
      label: "Plaisir au travail",
      goal: "Ancrer la suite sur ce qui a encore du goût, pas seulement les irritants.",
      seeds: [
        "Dans votre boulot, qu'est-ce qui vous fait encore un petit « ah, ça c'est bon » — même rare ?",
        "Un pan de votre travail que vous faites volontiers, presque avec plaisir ?",
        "S'il fallait garder une seule chose agréable dans votre job, ce serait quoi ?"
      ],
      optional: true
    },
    {
      id: "agacements",
      label: "Agacements",
      goal: "Repérer les frictions récurrentes sans session plainte.",
      seeds: [
        "Un truc récurrent qui vous agace un peu plus que le reste — le genre de geste que vous faites en râlant dans votre tête ?",
        "Outil, procédure, relance, réunion : qu'est-ce qui vous use le plus au quotidien ?",
        "L'irritant numéro un de votre semaine type, si vous en aviez un ?"
      ],
      optional: true
    },
    {
      id: "fierte_recente",
      label: "Fierté récente",
      goal: "Rappeler que la personne sait déjà réussir.",
      seeds: [
        "Une fois récente où vous vous êtes dit « tiens, là j'ai bien géré » : c'était quoi le scénario ?",
        "Un moment pas si lointain où vous avez été content·e de votre façon de faire ?",
        "Une petite victoire pro récente, même modeste — racontez."
      ],
      optional: true
    },
    {
      id: "rapport_temps",
      label: "Rapport au temps",
      goal: "Savoir si apprendre est respiration ou charge en plus.",
      seeds: [
        "Quand on vous file un truc nouveau à apprendre : plutôt « ok j'y vais » ou « encore un truc sur la pile » ?",
        "Le temps pour apprendre : allié, pression, ou selon les jours ?",
        "Comment vous vivez le fait d'ajouter un apprentissage dans un agenda déjà chargé ?"
      ],
      optional: true
    },
    {
      id: "deja_vu_ia",
      canValidateMastery: true,
      label: "Déjà vu IA",
      goal: "Repérer exposition antérieure sans bluff ni honte ; ouvrir la branche acquis.",
      seeds: [
        "Sans note sur vingt : vous avez déjà touché à une IA, vu une démo, ou c'est vraiment la première plongée ?",
        "ChatGPT, copilot, démo d'un collègue… vous en êtes où, honnêtement ?",
        "Premier contact avec l'IA générative, ou vous avez déjà bricolé un peu ?"
      ],
      canValidateMastery: true
    },
    {
      id: "peur_reserve",
      label: "Peur ou réserve",
      goal: "Nommer un frein pour qu'il pèse moins.",
      seeds: [
        "Y a un truc qui vous embête ou vous fait tiquer à l'idée de cette formation — même un petit truc ?",
        "Une réserve, une crainte, un « ouais mais… » par rapport à ces journées ?",
        "Qu'est-ce qui pourrait vous freiner, même un peu, dans cet accompagnement ?"
      ],
      optional: true
    },
    {
      id: "style_aide",
      label: "Style d'aide",
      goal: "Savoir comment débloquer cette personne.",
      seeds: [
        "Quand vous êtes vraiment coincé·e : qu'est-ce qui vous débloque le plus vite ?",
        "Exemple, schéma, silence pour réfléchir, quelqu'un à côté, essai direct… votre mode secours préféré ?",
        "Pour sortir d'un blocage, vous avez besoin de quoi en premier ?"
      ]
    },
    {
      id: "rapport_blocage",
      label: "Face au blocage",
      goal: "Comprendre le rapport à l'erreur et à l'incertitude.",
      seeds: [
        "Un moment où vous avez buté (consigne floue, outil capricieux…) : qu'avez-vous fait ? Qu'auriez-vous aimé ?",
        "Quand ça ne marche pas du premier coup, que se passe-t-il pour vous — concrètement ?",
        "Racontez un blocage récent et la façon dont vous en êtes sorti·e, ou pas."
      ]
    },
    {
      id: "feedback",
      label: "Feedback",
      goal: "Savoir quel type de retour aide vraiment.",
      seeds: [
        "Un retour sur votre travail : qu'est-ce qui vous aide vraiment, et qu'est-ce qui vous agace ?",
        "Un feedback utile (ou inutile) que vous avez reçu : pourquoi il l'était ?",
        "De quel genre de retour avez-vous besoin pour progresser sans vous braquer ?"
      ],
      optional: true
    },
    {
      id: "position_groupe",
      label: "En groupe",
      goal: "Position en formation / réunion.",
      seeds: [
        "En formation ou en réunion : comment vous situez-vous dans un groupe ? Un moment concret ?",
        "Situation de groupe récente : quelle place avez-vous prise ?",
        "À plusieurs sur un exercice : qu'est-ce qui vous met à l'aise ou au contraire vous freine ?"
      ],
      optional: true
    },
    {
      id: "objectif_attente",
      label: "Attente",
      goal: "Objectif prioritaire exprimé librement.",
      seeds: [
        "Si cette formation ne devait vous apporter qu'une chose utile : ce serait quoi, et pourquoi ?",
        "Qu'aimeriez-vous avoir changé dans votre façon de travailler d'ici quelques semaines ?",
        "En une ou plusieurs phrases : qu'attendez-vous vraiment de ces journées ?"
      ]
    },
    {
      id: "micro_victoire",
      label: "Micro-victoire",
      goal: "Définir « assez réussi » avec les mots de la personne.",
      seeds: [
        "À la fin d'une demi-journée, qu'est-ce qui ferait que vous diriez : OK, c'était utile ?",
        "Une micro-victoire qui suffirait à valider ces temps de formation pour vous ?",
        "Le signal simple que « ça a valu le coup » de votre point de vue ?"
      ]
    },
    {
      id: "environnement",
      label: "Environnement",
      goal: "Contexte réel de travail pour des missions réalistes.",
      seeds: [
        "Vous travaillez plutôt au calme, en mouvement, ou en mode « je jongle en permanence » ?",
        "Bureau, terrain, voiture, open space bruyant… votre décor de travail habituel ?",
        "Dans quel genre d'environnement vous jonglez le plus souvent avec les tâches ?"
      ],
      optional: true
    },
    {
      id: "anti_preferences",
      label: "Surtout pas ça",
      goal: "Anti-préférences parfois plus claires que les goûts.",
      seeds: [
        "Un style de formation ou d'explication qui vous sort par les yeux — le genre « surtout pas ça » ?",
        "Ce qu'il ne faudrait surtout pas faire pour vous perdre ou vous agacer en formation ?",
        "Le anti-pattern : une façon d'expliquer qui vous ferme instantanément ?"
      ],
      optional: true
    },
    {
      id: "besoins_libres",
      label: "Point libre",
      goal: "Contraintes, accessibilité, freins non listés.",
      seeds: [
        "Quelque chose d'important à savoir pour bien vous accompagner (contrainte, accessibilité, préférence) ?",
        "Avant de conclure : un point que vous voulez ajouter ?",
        "Un dernier truc utile pour la suite — ou on clôture là, c'est vous qui voyez."
      ],
      optional: true
    }
  ],

  /** Nombre mini d'items couverts avant de proposer la synthèse (hors optionnels) */
  discoveryMinItems: 7,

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
};


/**
 * Profil d'adaptation à partir de l'historique de conversation (tours libres).
 * answersOrTurns: soit ancien format {id: text}, soit { turns: [...], channelUsage }
 */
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
