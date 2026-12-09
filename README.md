# L'Archipel de l'IA — v5.4

Compagnon de formation (3 jours) — découverte conversationnelle + parcours des 6 îles.

## Découverte (interviewer)

- Dialogue libre écrit / oral (bouton micro)
- **21 items** de personnalité (énergie, plaisir, agacements, acquis IA, micro-victoire…)
- Signaux : confusion → reformulation ; lassitude → pause ; déjà-vu → validation 1–2 questions
- Ton bienveillant, pointe d'humour, droit de passer
- Mode local sans clé API (heuristiques + banque de seeds)

## Lancer

```bash
python3 -m http.server 8080
```

## GitHub

https://github.com/iaetvous83-design/archipel-ia

## Fichiers clés

- `js/data.js` — items, prompts agents, îles
- `js/agent.js` — interviewer + conduites
- `js/app.js` — UI chat
- `js/firebase.js` — sync optionnelle
