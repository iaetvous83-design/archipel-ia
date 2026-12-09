# L'Archipel de l'IA — v5.3

## Découverte conversationnelle

- **Chat** : une question à la fois, générée dynamiquement (pas de parcours figé).
- **Champ libre unique** + bouton **micro** pour basculer écrit ↔ oral.
- Le texte dicté s'inscrit dans le même champ ; envoi via → ou Entrée.
- **Mesure d'usage** écrit / oral → préférence d'oralité déduite.
- Items de personnalité couverts progressivement (ouverture, canal, dialectique, métier, blocage…).
- Même logique pour l'**agent formateur** (dialogue de formation).

## Micro

1. Cliquer 🎤 → mode oral (écoute).
2. Parler : le texte apparaît dans le champ.
3. Re-cliquer 🎤 ou envoyer → retour écrit / arrêt.
4. Chrome ou Edge recommandés ; autoriser le micro. HTTPS ou localhost.

```bash
cd archipel-ia && python3 -m http.server 8080
```

## Déploiement

- GitHub : https://github.com/iaetvous83-design/archipel-ia
- Vercel recommandé pour le site statique (voir DEPLOY.md)

## Fichiers

- `js/data.js` — items, prompts agents, îles
- `js/agent.js` — génération dynamique des questions
- `js/app.js` — UI chat + micro
- `js/firebase.js` — sync optionnelle
