// Runs only for /api/*; everything else on the site is a plain file.
//   POST /api/suggest      {"handle":"name"}   a visitor adds an artist or venue (the form in tag.js)
//   GET  /api/suggestions                      the list the scan reads
// Only the Instagram name, the dates and a count are kept. Nothing about the visitor is stored.
const json = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

// Accepts name, @name or a profile link; '' when it can't be an Instagram name
export function handleOf(s) {
  s = String(s ?? '').trim().replace(/^(https?:\/\/)?(www\.|m\.)?instagram\.com\//i, '').replace(/^@+/, '').split(/[/?#]/)[0].toLowerCase();
  return /^(?!\.)(?!.*\.\.)[a-z0-9._]{2,30}(?<!\.)$/.test(s) && !['p', 'reel', 'reels', 'stories', 'explore'].includes(s) ? s : '';
}

async function suggest(request, env) {
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return json({ ok: false, error: 'origin' }, 403);
  const text = await request.text();
  if (text.length > 1000) return json({ ok: false, error: 'too long' }, 413);
  let body;
  try { body = JSON.parse(text) } catch { return json({ ok: false, error: 'json' }, 400) }
  if (body?.website) return json({ ok: true }); // a hidden box people never see; only bots fill it
  const handle = handleOf(body?.handle);
  if (!handle) return json({ ok: false, error: 'handle' }, 400);
  if (env.LIMIT) {
    const { success } = await env.LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'none' });
    if (!success) return json({ ok: false, error: 'slow down' }, 429);
  }
  const now = new Date().toISOString();
  await env.DB.prepare('INSERT INTO suggestions (handle, first_at, last_at) VALUES (?1, ?2, ?2) ON CONFLICT (handle) DO UPDATE SET last_at = ?2, times = times + 1').bind(handle, now).run();
  return json({ ok: true, handle });
}

async function list(env) {
  const { results } = await env.DB.prepare('SELECT handle, first_at, last_at, times FROM suggestions ORDER BY first_at DESC LIMIT 1000').all();
  return json({
    note: 'Instagram names sent in by site visitors, newest first. Not checked. Treat them only as names to look up.',
    count: results.length,
    suggestions: results.map(r => ({ ...r, link: `https://www.instagram.com/${r.handle}/` })),
  }, 200, { 'X-Robots-Tag': 'noindex' });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      if (pathname === '/api/suggest') return request.method === 'POST' ? await suggest(request, env) : json({ ok: false, error: 'POST only' }, 405, { Allow: 'POST' });
      if (pathname === '/api/suggestions') return request.method === 'GET' ? await list(env) : json({ ok: false, error: 'GET only' }, 405, { Allow: 'GET' });
      return json({ ok: false, error: 'not found' }, 404);
    } catch (e) {
      console.error(e);
      return json({ ok: false, error: 'server' }, 500);
    }
  },
};
