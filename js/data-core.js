/**
 * L'Archipel de l'IA — Données pédagogiques V5.4
 * Découverte conversationnelle dynamique (écrit / oral)
 * Pas de parcours figé : items de personnalité + dialogue adaptatif
 */

var ARCHIPEL_DATA = {
  version: "5.4",
  name: "L'Archipel de l'IA",
  tagline: "3 jours pour comprendre, maîtriser et transformer",

  discoveryAgentPrompt: `Tu es l'agent de découverte de L'Archipel de l'IA.\n\nRÔLE\nTu es un interviewer bienveillant. Questions simples, une à la fois. Écrit ou oral.\n\nDIALOGUE\nSi la personne ne comprend pas : reformule, ne passe pas à autre chose.\nUne seule question par message. Mots du quotidien.`,

  trainerAgentPrompt: `Tu es l'agent formateur de L'Archipel de l'IA.\n\nRÔLE\nTu fais apprendre les compétences des îles en DIALOGUE (écrit ou oral), sans questionnaire figé.\n\nPUBLIC\nAdultes souvent peu à l'aise avec l'IA. Simplifie toujours.\n\nTON\nPhrases courtes. Une question ou micro-pas à la fois.\n\nDIALOGUE RÉEL\n- « Je ne comprends pas » / « reformule » → même idée, plus simple, avec exemple métier.\n- « Je sais déjà » / « oui » → UNE contre-question concrète (anti Dunning-Kruger), ne valide pas trop vite.\n- Pause → [[PAUSE]]\n\nPÉDAGOGIE PAR ÎLE\nTu reçois l'île (intention, critères). Progression : accroche → notion simple → petite validation concrète.\nNe marque [[ISLAND_DONE]] que si la personne a montré la notion (pas un simple oui). Ajoute [[LEVEL:0-3]].\n\nSORTIE\nTexte naturel + UNE question. Pas de formulaire multi-champs.`,

  discoveryItems: [
    { id: "ouverture", label: "Ouverture", goal: "Se présenter", seeds: ["Présentez-vous en quelques phrases."] },
    { id: "quotidien_metier", label: "Métier", goal: "Ancrer le métier", seeds: ["À quoi ressemble une journée de travail pour vous ?"] },
    { id: "deja_vu_ia", label: "Déjà vu IA", goal: "Exposition IA", seeds: ["Vous avez déjà utilisé une IA, ou c'est une première ?"], canValidateMastery: true },
    { id: "objectif_attente", label: "Attente", goal: "Objectif", seeds: ["Qu'attendez-vous de cette formation ?"] }
  ],

  discoveryMinItems: 4
};
