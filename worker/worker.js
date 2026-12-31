const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, x-api-key',
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
    },
  });
}

function isAuthorized(req, env) {
  if (!env.ADMIN_KEY) return false;
  return req.headers.get('x-api-key') === env.ADMIN_KEY;
}

function normalizeSong(raw, nowIso) {
  if (!raw || typeof raw.title !== 'string' || typeof raw.body !== 'string') {
    return null;
  }
  const title = raw.title.trim();
  const body = raw.body.trim();
  if (!title || !body) return null;

  const fallbackId = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || ('song-' + Date.now());

  return {
    id: (typeof raw.id === 'string' && raw.id.trim()) ? raw.id.trim() : fallbackId,
    title,
    artist: (typeof raw.artist === 'string' && raw.artist.trim()) ? raw.artist.trim() : 'Unknown',
    key: (typeof raw.key === 'string' && raw.key.trim()) ? raw.key.trim() : 'G',
    category: (typeof raw.category === 'string' && raw.category.trim()) ? raw.category.trim() : 'Custom',
    bpm: Number.isFinite(Number(raw.bpm)) ? Math.min(220, Math.max(40, Number(raw.bpm))) : 90,
    capo: Number.isFinite(Number(raw.capo)) ? Math.min(11, Math.max(0, Number(raw.capo))) : 0,
    scrollSpeed: Number.isFinite(Number(raw.scrollSpeed)) ? Math.min(120, Math.max(8, Number(raw.scrollSpeed))) : 24,
    body,
    updated_at: nowIso,
  };
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    try {
      if (path === '/api/health' && req.method === 'GET') {
        return jsonResponse({ ok: true, service: 'chordstand-cf-worker', time: new Date().toISOString() });
      }

      if (path === '/api/songs' && req.method === 'GET') {
        const since = url.searchParams.get('since') || '1970-01-01T00:00:00.000Z';
        const { results } = await env.DB
          .prepare(
            `SELECT id, title, artist, key, category, bpm, capo, scrollSpeed, body, deleted, updated_at
             FROM songs
             WHERE updated_at > ?
             ORDER BY updated_at DESC`
          )
          .bind(since)
          .all();

        const songs = [];
        const deletedIds = [];
        for (const row of results || []) {
          if (row.deleted) {
            deletedIds.push(row.id);
          } else {
            songs.push({
              id: row.id,
              title: row.title,
              artist: row.artist,
              key: row.key,
              category: row.category,
              bpm: row.bpm,
              capo: row.capo,
              scrollSpeed: row.scrollSpeed,
              body: row.body,
              updated_at: row.updated_at,
            });
          }
        }

        return jsonResponse({
          songs,
          deletedIds,
          serverTime: new Date().toISOString(),
        });
      }

      if (path === '/api/songs' && req.method === 'POST') {
        if (!isAuthorized(req, env)) {
          return jsonResponse({ error: 'Unauthorized: invalid or missing x-api-key' }, 401);
        }

        const payload = await req.json();
        const items = Array.isArray(payload) ? payload : [payload];
        const nowIso = new Date().toISOString();
        const normalized = items.map((item) => normalizeSong(item, nowIso)).filter(Boolean);

        if (!normalized.length) {
          return jsonResponse({ error: 'No valid songs provided (title and body are required)' }, 400);
        }

        const stmt = env.DB.prepare(
          `INSERT INTO songs (id, title, artist, key, category, bpm, capo, scrollSpeed, body, deleted, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
           ON CONFLICT(id) DO UPDATE SET
             title = excluded.title,
             artist = excluded.artist,
             key = excluded.key,
             category = excluded.category,
             bpm = excluded.bpm,
             capo = excluded.capo,
             scrollSpeed = excluded.scrollSpeed,
             body = excluded.body,
             deleted = 0,
             updated_at = excluded.updated_at`
        );

        await env.DB.batch(
          normalized.map((s) =>
            stmt.bind(s.id, s.title, s.artist, s.key, s.category, s.bpm, s.capo, s.scrollSpeed, s.body, s.updated_at)
          )
        );

        return jsonResponse({
          ok: true,
          count: normalized.length,
          ids: normalized.map((s) => s.id),
          updated_at: nowIso,
        });
      }

      if (path.startsWith('/api/songs/') && req.method === 'DELETE') {
        if (!isAuthorized(req, env)) {
          return jsonResponse({ error: 'Unauthorized: invalid or missing x-api-key' }, 401);
        }

        const id = decodeURIComponent(path.slice('/api/songs/'.length)).trim();
        if (!id) {
          return jsonResponse({ error: 'Missing song id' }, 400);
        }

        const nowIso = new Date().toISOString();
        const res = await env.DB
          .prepare('UPDATE songs SET deleted = 1, updated_at = ? WHERE id = ?')
          .bind(nowIso, id)
          .run();

        return jsonResponse({ ok: true, id, deleted: (res.meta?.changes || 0) > 0, updated_at: nowIso });
      }

      return jsonResponse({ error: 'Not Found' }, 404);
    } catch (err) {
      return jsonResponse({ error: err?.message || 'Internal Server Error' }, 500);
    }
  },
};


