const C = ['E0','E1','E2','E3','EC','SC0','SC1','SC2','SC3','D1','D2','I1','I2','SP1','SP2','F1','F2','N1','B1','P1','T1','G1'];
const odd = v => { const x = parseFloat(v); return x > 1 ? x : null; };
const pad = n => String(n % 100).padStart(2, '0');

function parse(text, code, label, since) {
  const ls = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const h = ls.shift().split(',');
  const x = n => h.indexOf(n);
  const out = [];
  for (const l of ls) {
    const c = l.split(',');
    const hm = c[x('HomeTeam')], aw = c[x('AwayTeam')], g1 = c[x('FTHG')], g2 = c[x('FTAG')], d = c[x('Date')];
    if (!hm || !aw || !d || g1 === undefined || g2 === undefined || g1 === '' || g2 === '' || isNaN(+g1) || isNaN(+g2)) continue;
    const p = d.split('/');
    if (p.length < 3) continue;
    const iso = (p[2].length === 2 ? '20' + p[2] : p[2]) + '-' + p[1].padStart(2, '0') + '-' + p[0].padStart(2, '0');
    if (since && iso < since) continue;
    const hh = c[x('HTHG')], ha = c[x('HTAG')];
    const ht = hh !== undefined && ha !== undefined && hh !== '' && ha !== '' && !isNaN(+hh) && !isNaN(+ha);
    const grp = keys => { const v = keys.map(k => odd(c[x(k)])); return v.every(Boolean) ? v : keys.map(() => null); };
    out.push([code, label, iso, hm.trim(), aw.trim(), +g1, +g2, ht ? +hh : null, ht ? +ha : null,
      ...grp(['B365H', 'B365D', 'B365A']), ...grp(['B365CH', 'B365CD', 'B365CA']),
      ...grp(['B365>2.5', 'B365<2.5']), ...grp(['B365C>2.5', 'B365C<2.5'])]);
  }
  return out;
}

export default async function handler(req, res) {
  const since = /^\d{4}-\d{2}-\d{2}$/.test(req.query.since || '') ? req.query.since : '';
  const now = new Date();
  const y = now.getUTCMonth() >= 7 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  const jobs = [];
  [y, y - 1].forEach(s => C.forEach(c => jobs.push([s, c])));
  const rows = [];
  await Promise.all(jobs.map(async ([s, c]) => {
    try {
      const r = await fetch(`https://www.football-data.co.uk/mmz4281/${pad(s)}${pad(s + 1)}/${c}.csv`);
      if (!r.ok) return;
      rows.push(...parse(await r.text(), c, `${s}/${pad(s + 1)}`, since));
    } catch (e) {}
  }));
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=21600');
  res.status(200).json({ n: rows.length, rows });
}
