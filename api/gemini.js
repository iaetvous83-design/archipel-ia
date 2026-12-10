/**
 * API sécurisée Gemini (format OpenAI-compatible)
 * Clé uniquement côté serveur via variables Vercel.
 *
 * Env Vercel :
 *   GEMINI_API_KEY   (obligatoire)
 *   GEMINI_MODEL     (optionnel, défaut: gemini-2.0-flash)
 *   GEMINI_ORG_NAME  (optionnel)
 *
 * Endpoint :
 *   https://generativelanguage.googleapis.com/v1beta/openai/chat/completions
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

  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const defaultOrg = process.env.GEMINI_ORG_NAME || "";

  let body;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
  } catch (e) {
    return res.status(400).json({ error: "JSON invalide" });
  }

  const prompt = body.prompt;
  if (!prompt || typeof prompt !== "string") {
    return res.status(400).json({ error: "Champ 'prompt' requis" });
  }

  const url =
    "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

  try {
    const geminiRes = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + apiKey,
      },
      body: JSON.stringify({
        model: model,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.4,
        max_tokens: 2048,
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return res.status(geminiRes.status).json({
        error: "Gemini HTTP " + geminiRes.status,
        detail: errText.slice(0, 400),
      });
    }

    const data = await geminiRes.json();
    const text =
      data &&
      data.choices &&
      data.choices[0] &&
      data.choices[0].message &&
      data.choices[0].message.content;

    if (!text) {
      return res.status(502).json({ error: "Réponse Gemini vide", raw: data });
    }

    return res.status(200).json({
      text: text,
      source: "gemini",
      model: model,
      orgName: body.orgName || defaultOrg || null,
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(500).json({
      error: "Erreur appel Gemini",
      detail: String(err && err.message ? err.message : err).slice(0, 200),
    });
  }
};
