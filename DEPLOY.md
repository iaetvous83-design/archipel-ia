# Déploiement & agents dynamiques

## Vercel (recommandé)

1. https://vercel.com → Add New → Project
2. Importer `iaetvous83-design/archipel-ia`
3. Framework : Other / static — Build command vide, Output `.`
4. Deploy → URL HTTPS (nécessaire pour le micro)

Le fichier `vercel.json` gère le routage SPA.

Alternatives : Netlify, Cloudflare Pages, GitHub Pages (moins idéal pour SPA + micro).

## Agents dynamiques : faut-il une clé API ?

**Aujourd’hui : non.** Les agents découverte / formateur tournent en **mode local heuristique** (`js/agent.js`) : questions adaptées selon items couverts + dernière réponse, sans appel réseau.

**Pour un vrai dialogue LLM** (Gemini, GPT, Claude, etc.) : **oui, une clé API** est nécessaire.

### Configuration sécurisée (recommandée)

Ne jamais mettre la clé dans le front (`index.html` / JS public).

1. Créer une **Vercel Serverless Function** `api/chat.js`
2. Stocker la clé dans **Vercel → Settings → Environment Variables**
   - ex. `GEMINI_API_KEY` ou `OPENAI_API_KEY`
3. Le front appelle `/api/chat` avec l’historique + item de découverte
4. Le serveur appelle Gemini/OpenAI et renvoie le texte

### Gemini (exemple)

1. https://aistudio.google.com/apikey → créer une clé
2. Variable Vercel : `GEMINI_API_KEY`
3. Endpoint serveur : `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent`

### Mode hybride

- Sans clé → agent local (actuel)
- Avec `/api/chat` dispo → agent LLM

Les prompts système sont déjà dans `js/data.js` (`discoveryAgentPrompt`, `trainerAgentPrompt`).
