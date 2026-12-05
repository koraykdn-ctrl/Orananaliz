export default async function handler(req, res) {
  try {
    const r = await fetch('https://football-data.co.uk/fixtures.csv');
    if (!r.ok) throw new Error('kaynak ' + r.status);
    const t = await r.text();
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
    res.status(200).send(t);
  } catch (e) {
    res.status(502).send('fixtures alinamadi');
  }
}
