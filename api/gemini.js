/**
 * API sécurisée Gemini (format OpenAI-compatible)
 * Clé uniquement côté serveur via variables Vercel.
 *
 * Env Vercel :
 *   GEMINI_API_KEY   (obligatoire)
 *   GEMINI_MODEL     (optionnel, défaut: gemini-3.5-flash)
 *   GEMINI_ORG_NAME  (optionnel)
 *
 * Body accepté :
 *   { prompt: string }
 *   { messages: [{ role, content }, ...] }
 *   { temperature?, max_tokens?, orgName?, model? }
 */

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: "GEMINI_API_KEY manquante dans les variables d'environnement Vercel",
    });
  }

  let body;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
  } catch (e) {
    return res.status(400).json({ error: "JSON invalide" });
  }

  // Chaîne de modèles : primaire puis secours si 404 / 503
  const FALLBACKS = [
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.6-flash",
    "gemini-3.8-flash",
  ];

  function normalizeModel(name) {
    if (!name || typeof name !== "string") return FALLBACKS[0];
    const n = name.trim();
    // Anciens IDs retirés / dépréciés
    if (
      n === "gemini-2.0-flash" ||
      n === "gemini-2.0-flash-exp" ||
      n === "gemini-1.5-flash" ||
      n === "gemini-2.5-flash" ||
      n === "gemini-2.5-pro"
    ) {
      return FALLBACKS[0];
    }
    return n;
  }

  const preferred = normalizeModel(
    body.model || process.env.GEMINI_MODEL || FALLBACKS[0]
  );

  // Liste unique : préféré d'abord, puis fallbacks
  const candidates = [preferred].concat(
    FALLBACKS.filter(function (m) {
      return m !== preferred;
    })
  );

  const defaultOrg = process.env.GEMINI_ORG_NAME || "";

  let messages = null;
  if (Array.isArray(body.messages) && body.messages.length) {
    messages = body.messages
      .filter(function (m) {
        return (
          m &&
          m.content &&
          (m.role === "system" || m.role === "user" || m.role === "assistant")
        );
      })
      .map(function (m) {
        return { role: m.role, content: String(m.content) };
      });
  } else if (body.prompt && typeof body.prompt === "string") {
    messages = [{ role: "user", content: body.prompt }];
  }

  if (!messages || !messages.length) {
    return res.status(400).json({
      error: "Champ 'messages' (tableau) ou 'prompt' (string) requis",
    });
  }

  const temperature =
    typeof body.temperature === "number" ? body.temperature : 0.55;
  const max_tokens =
    typeof body.max_tokens === "number" ? body.max_tokens : 1024;

  const url =
    "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

  let lastError = null;
  let lastStatus = 502;
  let usedModel = preferred;

  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    try {
      const geminiRes = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + apiKey,
        },
        body: JSON.stringify({
          model: model,
          messages: messages,
          temperature: temperature,
          max_tokens: max_tokens,
        }),
      });

      if (geminiRes.ok) {
        const data = await geminiRes.json();
        const text =
          data &&
          data.choices &&
          data.choices[0] &&
          data.choices[0].message &&
          data.choices[0].message.content;

        if (!text) {
          lastError = "Réponse Gemini vide";
          lastStatus = 502;
          continue;
        }

        return res.status(200).json({
          text: text,
          source: "gemini",
          model: model,
          orgName: body.orgName || defaultOrg || null,
          generatedAt: new Date().toISOString(),
        });
      }

      const errText = await geminiRes.text();
      lastStatus = geminiRes.status;
      lastError = errText.slice(0, 400);
      usedModel = model;

      // 404 / 503 / 429 → essayer le modèle suivant
      if (
        geminiRes.status === 404 ||
        geminiRes.status === 503 ||
        geminiRes.status === 429
      ) {
        continue;
      }

      // Autre erreur (auth, quota, etc.) : on s'arrête
      return res.status(geminiRes.status).json({
        error: "Gemini HTTP " + geminiRes.status,
        detail: lastError,
        model: model,
      });
    } catch (err) {
      lastStatus = 500;
      lastError = String(err && err.message ? err.message : err).slice(0, 200);
      usedModel = model;
    }
  }

  return res.status(lastStatus).json({
    error: "Gemini indisponible après secours de modèles",
    detail: lastError,
    model: usedModel,
    tried: candidates,
  });
};
