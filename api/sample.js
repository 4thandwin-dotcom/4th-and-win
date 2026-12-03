// Vercel serverless function: the only place the Anthropic API key is used. Never put the key in index.html.
const MODEL = process.env.OCTO_MODEL || 'claude-sonnet-5-5';
const VISION_MODEL = process.env.OCTO_VISION_MODEL || MODEL;
const CODES = (process.env.ACCESS_CODES || '').split(',').map(s => s.trim()).filter(Boolean);
const PER_HOUR = parseInt(process.env.MAX_CALLS_PER_HOUR || '40', 10);
const hits = new Map(); // best-effort per-code limit (resets when the function restarts)

function parseJson(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('no json');
  return JSON.parse(text.slice(a, b + 1));
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const code = String(req.headers['x-access-code'] || '').trim();
  if (CODES.length && !CODES.includes(code)) return res.status(401).json({ error: 'Invalid tester code' });

  const who = code || String(req.headers['x-forwarded-for'] || 'anon').split(',')[0];
  const now = Date.now(), list = (hits.get(who) || []).filter(t => now - t < 3600e3);
  if (list.length >= PER_HOUR) return res.status(429).json({ error: 'Too many requests' });
  list.push(now); hits.set(who, list);

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const prompt = String(body.prompt || '').slice(0, 60000);
  const images = Array.isArray(body.images) ? body.images.slice(0, 4) : [];
  if (!prompt) return res.status(400).json({ error: 'Empty prompt' });

  const content = [
    ...images.map(i => ({ type: 'image', source: { type: 'base64', media_type: i.media_type || 'image/jpeg', data: String(i.data || '') } })),
    { type: 'text', text: prompt }
  ];
  const call = async (extra) => {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: images.length ? VISION_MODEL : MODEL,
        max_tokens: 8192,
        system: 'You are Octo, the analyst inside the 4th & Win fantasy football app. Reply with one valid JSON object only: no markdown fences, no text before or after it. Keep every string short and escape any double quotes inside strings.' + (extra || ''),
        messages: [{ role: 'user', content }]
      })
    });
    const j = await r.json();
    return { r, j, text: (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('') };
  };
  try {
    let { r, j, text } = await call();
    if (r.status === 429) return res.status(429).json({ error: 'Busy, try again in a minute' });
    if (!r.ok) { console.error('anthropic', r.status, JSON.stringify(j).slice(0, 500)); return res.status(502).json({ error: 'Octo is offline right now. Try again in a minute.' }); }
    console.log('usage', JSON.stringify(j.usage || {}), 'stop', j.stop_reason);
    try { return res.status(200).json({ result: parseJson(text) }); }
    catch (e) {
      console.error('bad json, retrying. stop:', j.stop_reason, 'head:', text.slice(0, 200), 'tail:', text.slice(-200));
      ({ r, j, text } = await call(' Your previous answer was not valid JSON. Be brief.'));
      if (!r.ok) return res.status(502).json({ error: 'Octo fumbled that one. Try again.' });
      console.log('usage-retry', JSON.stringify(j.usage || {}), 'stop', j.stop_reason);
      return res.status(200).json({ result: parseJson(text) });
    }
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: 'Octo fumbled that one. Try again.' });
  }
};
