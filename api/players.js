// Trimmed, cached copy of Sleeper's NFL player list (Sleeper asks apps to fetch it at most once a day).
const POS = new Set(['QB', 'RB', 'WR', 'TE', 'K', 'DEF']);
const INJ = { Questionable: 'Q', Doubtful: 'D', Out: 'O', IR: 'IR', PUP: 'PUP', Sus: 'SUSP', NA: 'NA', COV: 'O' };
module.exports = async (req, res) => {
  try {
    const r = await fetch('https://api.sleeper.app/v1/players/nfl');
    if (!r.ok) return res.status(502).json({ error: 'Sleeper is not responding. Try again in a minute.' });
    const all = await r.json(), out = {};
    for (const [id, p] of Object.entries(all)) {
      const pos = p.position || (p.fantasy_positions || [])[0];
      if (!POS.has(pos)) continue;
      if (pos !== 'DEF' && !p.team) continue;
      const name = pos === 'DEF' ? `${p.first_name || ''} ${p.last_name || ''}`.trim() : (p.full_name || `${p.first_name || ''} ${p.last_name || ''}`.trim());
      out[id] = [name, pos, p.team || id, INJ[p.injury_status] || ''];
    }
    res.setHeader('Cache-Control', 'public, s-maxage=43200, stale-while-revalidate=86400');
    return res.status(200).json(out);
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: 'Could not load players from Sleeper.' });
  }
};
