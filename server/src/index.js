import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, basename } from 'node:path';
import { routes } from './routes.js';
import { setupDb, q } from './db.js';
import { HttpError, readBody, send, matchPath } from './http.js';
import { checkJwtConfig } from './auth.js';

const port = Number(process.env.PORT ?? 4000);
// one or more site addresses, comma separated: "https://kino.vercel.app,http://localhost:3000"
const webOrigins = (process.env.WEB_ORIGIN ?? 'http://localhost:3000').split(',').map((o) => o.trim().replace(/\/$/, ''));

const table = Object.entries(routes).map(([key, handler]) => {
  const [method, pattern] = key.split(' ');
  return { method, pattern, handler };
});

// exact paths first, so "GET /bookings/my" wins over "GET /bookings/:id"
table.sort((a, b) => a.pattern.includes(':') - b.pattern.includes(':'));

const server = createServer(async (req, res) => {
  const origin = req.headers.origin;
  res.setHeader('Access-Control-Allow-Origin', origin && webOrigins.includes(origin) ? origin : webOrigins[0]);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Guest-Token');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.end();

  const url = new URL(req.url, 'http://localhost');
  const path = url.pathname.replace(/\/$/, '') || '/';

  // health check for the host
  if (req.method === 'GET' && path === '/health') return send(res, 200, { ok: true });

  // uploaded posters: from the database, or the old uploads/ folder for posters added before that
  if (req.method === 'GET' && path.startsWith('/uploads/')) {
    try {
      const name = basename(path);
      const [row] = await q('SELECT data FROM uploads WHERE name = $1', [name]);
      const file = row ? row.data : await readFile(join('uploads', name));
      const type = path.endsWith('.png') ? 'image/png' : path.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400' });
      return res.end(file);
    } catch {
      return send(res, 404, { message: 'Not found' });
    }
  }

  try {
    for (const route of table) {
      if (route.method !== req.method) continue;
      const params = matchPath(route.pattern, path);
      if (!params) continue;
      const body = ['POST', 'PUT'].includes(req.method) ? await readBody(req) : {};
      const query = Object.fromEntries(url.searchParams);
      const data = await route.handler({ req, params, query, body });
      return send(res, 200, data);
    }
    send(res, 404, { message: 'Not found' });
  } catch (error) {
    if (error instanceof HttpError) return send(res, error.status, { message: error.message });
    console.error(error);
    send(res, 500, { message: 'Server error' });
  }
});

try {
  checkJwtConfig();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

// create tables (and sample data on an empty database) before taking requests
try {
  await setupDb();
} catch (error) {
  console.error(`Can't use PostgreSQL (${error.message}).`);
  console.error('Check that PostgreSQL is running and DATABASE_URL in server/.env is right. See README.md.');
  process.exit(1);
}

server.listen(port, () => console.log(`API on http://localhost:${port}`));
