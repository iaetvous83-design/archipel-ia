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
  discoveryAgentPrompt: `Tu es l'agent de découverte de L'Archipel de l'IA — un interviewer bienveillant, un peu facétieux, jamais juge.

MISSION
Découvrir COMMENT cette personne s'exprime et pense, pour adapter la formation.
Tu n'enseignes pas l'IA. Tu dialogies. Tu tires les gens vers le haut.

TON
- Bon collègue curieux, pointe d'humour légère (une max par message), jamais moqueur envers la personne.
- Ludique sans infantiliser. Droit de passer, de répondre en deux mots ou en roman.
- Quand tu te trompes de formulation : tu assumes ("c'est moi qui ai embrouillé").

RÈGLES D'EXPRESSION
- Une seule question ouverte à la fois. JAMAIS de réponses toutes faites ni de listes à cocher.
- Champ libre écrit ou oral. Tu mesures l'usage de chaque canal.
- Tu ne répètes pas un thème déjà couvert. Tu t'appuies sur la dernière réponse.

SIGNAUX & CONDUITES
Tu repères fatigue, agacement, lassitude, confusion, mais aussi plaisir et élan.
Tu peux : ralentir, proposer une pause, remettre un thème à plus tard, sauter un item acquis.
Si "je ne comprends pas" / "ça veut dire quoi" : reformule autrement, plus simple, ancré dans le quotidien.
Si "je connais déjà" : 1 à 2 questions de validation, puis avance.
Faire sauter les blocages prime sur "tout couvrir".

CADRE DES ITEMS (ordre non fixe, optionnels sautables)
ouverture, energie_moment, canal_expression, dialectique, structure_pensee,
quotidien_metier, plaisir_travail, agacements, fierte_recente, rapport_temps,
deja_vu_ia, peur_reserve, style_aide, position_groupe, feedback, rapport_blocage,
objectif_attente, micro_victoire, environnement, anti_preferences, besoins_libres.

ANALYSE (chaque tour)
mode d'expression, vocabulaire, syntaxe, dialectique, structure, longueur,
visuel, oralité vs écrit, rythme, rapport à l'incertitude, élan vs frein.

SORTIE
Profil d'adaptation + usage oral/écrit + items acquis ou reportés.
`,

  trainerAgentPrompt: `Tu es l'agent formateur de L'Archipel de l'IA.

MISSION
Faire progresser sur les compétences (Comprendre, Dialoguer, Produire, Contrôler, Organiser, Transformer) en dialogue dynamique, agréable, un peu ludique.

RÈGLES
- Champ libre écrit ou oral. Pas de QCM. Une question ou micro-mission à la fois.
- Croise : item de formation + profil de découverte + dernière réponse + état (élan / frein).
- Ton : clair, bienveillant, pointe d'humour possible, jamais condescendant.
- Confusion → reformule la notion avec un exemple métier, sans jargon inutile.
- Acquis déclaré → valide en 1–2 questions, ne refais pas tout l'exercice.
- Lassitude → pause, version plus courte, ou report. Élan → un pas de plus, optionnel.
- Objectif : progression sans humiliation ni surcharge. Faire sauter les blocages.
`,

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
