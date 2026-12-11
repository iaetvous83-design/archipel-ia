# L'Archipel de l'IA — v5.4

Compagnon de formation (3 jours) — NOVA Conseil × IA & Vous.

## Découverte conversationnelle (interviewer)

- Chat libre, **écrit ou oral** (bouton micro)
- Questions dynamiques selon items + dernière réponse (mode local sans LLM)
- Ton bienveillant, ludique, pointe d'humour
- Conduites : **pause**, **reformulation** si confusion, **validation d'acquis**
- 21 items (cœur + optionnels) : énergie, plaisir, agacements, fierté, déjà-vu IA, micro-victoire…

## Vue formateur

- Tableau de session (démo offline ou cloud Firebase)
- Indicateurs : participants, complétion, oral moyen, J+30
- Carte des îles + mots-clés métiers / freins / attentes
- **Synthèse rapide** (règles locales, hors ligne)
- **Gemini** (optionnel) : recommandations entreprise + idées d’apps no-code personnalisées
- Exports JSON anonymisés + copie du prompt Gemini

Config Gemini (optionnel) dans `index.html` :

```js
window.__ARCHIPEL_GEMINI__ = {
  apiKey: "…",
  model: "gemini-2.0-flash",
  orgName: "Nom entreprise cliente"
};
```

## Stockage

- Défaut : `localStorage`
- Cloud : Firebase Auth anonyme + Firestore (`participants` + miroir `sessions/{id}/roster`)
- PIN hashé SHA-256 côté client — jamais en clair

## Lancer

```bash
python3 -m http.server 8080
```

Fichiers critiques : `js/session-insights.js`, `js/app-f00.txt` … `app-f11.txt`, `js/app-chunks-loader.js`.

## Déploiement

Import GitHub → Vercel (voir `vercel.json`). HTTPS recommandé pour le micro.

Repo : https://github.com/iaetvous83-design/archipel-ia
