# L'Archipel de l'IA — v5.3

Compagnon numérique de formation (NOVA Conseil × IA & Vous).

**Repo :** https://github.com/iaetvous83-design/archipel-ia

## Découverte conversationnelle

- **Chat** : une question à la fois, générée dynamiquement (pas de parcours figé).
- **Champ libre unique** + bouton **micro** pour basculer écrit ↔ oral.
- **Mesure d'usage** écrit / oral → préférence d'oralité déduite.
- Items de personnalité couverts progressivement.
- Même logique pour l'**agent formateur**.

## Micro

1. Cliquer 🎤 → mode oral (écoute).
2. Parler : le texte apparaît dans le champ.
3. Re-cliquer 🎤 ou envoyer → retour écrit / arrêt.
4. Chrome ou Edge ; HTTPS ou localhost.

## Lancer en local

```bash
python3 -m http.server 8080
```

## Déploiement Vercel (recommandé)

1. Aller sur https://vercel.com → Import Git Repository
2. Choisir `iaetvous83-design/archipel-ia`
3. Deploy (site statique, `vercel.json` déjà présent)
4. HTTPS activé → le micro fonctionne en production

## Agents dynamiques & clé API

Aujourd'hui les agents tournent en **mode local heuristique** (sans clé API).
Pour un vrai dialogue LLM (Gemini, OpenAI, etc.) : clé API côté **serveur** (Vercel serverless), jamais dans le front public.

## Fichiers

- `js/data.js` — items, prompts, îles
- `js/agent.js` — génération dynamique des questions
- `js/app.js` — UI chat + micro
- `js/firebase.js` — sync optionnelle
- `firebase/firestore.rules`
