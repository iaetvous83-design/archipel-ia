# L'Archipel de l'IA

Compagnon numérique de formation (NOVA Conseil × IA & Vous).

## Structure (propre)

```
index.html
vercel.json
api/gemini.js          # proxy Gemini (messages[] + prompt)
css/styles.css
firebase/firestore.rules
js/
  data-core.js         # prompts + items découverte
  data-islands.js      # îles / compétences
  agent.js             # dialogue 100 % Gemini
  firebase-boot.js     # charge firebase.js
  firebase.js
  session-insights.js  # vue formateur
  app-boot.js          # charge app.js
  app.js               # application
```

## Chargement

`index.html` charge dans l'ordre :
data-core → data-islands → agent → firebase-boot → session-insights → app-boot.

Plus de fragments gzip/base64 ni de loaders découpés.

## Déploiement

Vercel : variables `GEMINI_API_KEY`, optionnel `GEMINI_MODEL`, `GEMINI_ORG_NAME`.

## Nettoyage GitHub restant

Si des fragments `app.b64.*` / `app-f*` / `app-c*` restent encore sur `main` :

```bash
bash CLEANUP_GITHUB_OBSOLETE.sh   # nécessite gh auth login
```
