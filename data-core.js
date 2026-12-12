/**
 * L'Archipel de l'IA — Données pédagogiques V5.4
 * Découverte conversationnelle dynamique (écrit / oral)
 * Pas de parcours figé : items de personnalité + dialogue adaptatif
 */

var ARCHIPEL_DATA = {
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
  discoveryMinItems: 7
};
