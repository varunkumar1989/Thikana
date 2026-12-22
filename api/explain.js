// Vercel serverless function: an LLM writes the "why it fits" text for stays the RULES already ranked.
// It never changes the order. Needs GROQ_API_KEY in Vercel's environment variables (free tier is enough).
// Without a key it returns 501 and the app shows its rule-written text instead.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const key = process.env.GROQ_API_KEY;
  if (!key) return res.status(501).json({ error: 'AI explanations are not switched on' });
  const { trip, stays } = req.body || {};
  if (!Array.isArray(stays) || !stays.length || stays.length > 6) return res.status(400).json({ error: 'Send 1 to 6 stays' });
  const prompt = `You write short, honest reasons for a stay shortlist. Use ONLY the facts given. Never invent amenities, reviews, distances or prices.
Trip: ${JSON.stringify(trip)}
Stays (already ranked by rules, do not reorder): ${JSON.stringify(stays)}
Reply as JSON: {"items":[{"id":"<id>","why":"<one sentence, max 22 words>","consider":["<point>","<point>","<point>"]}]} with one item per stay, same ids.`;
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b', temperature: 0.2, response_format: { type: 'json_object' }, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!r.ok) return res.status(502).json({ error: 'AI service error' });
    const data = await r.json();
    const out = JSON.parse(data.choices?.[0]?.message?.content || '{}');
    return res.status(200).json(out);
  } catch {
    return res.status(502).json({ error: 'AI service error' });
  }
}
