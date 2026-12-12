import { createServer } from 'node:http';
import { routes } from './routes.js';
import { HttpError, readBody, send, matchPath } from './http.js';

const port = Number(process.env.PORT ?? 4000);
const webOrigin = process.env.WEB_ORIGIN ?? 'http://localhost:3000';

const table = Object.entries(routes).map(([key, handler]) => {
  const [method, pattern] = key.split(' ');
  return { method, pattern, handler };
});

// exact paths first, so "GET /bookings/my" wins over "GET /bookings/:id"
table.sort((a, b) => a.pattern.includes(':') - b.pattern.includes(':'));

const server = createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', webOrigin);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.end();

  const url = new URL(req.url, 'http://localhost');
  const path = url.pathname.replace(/\/$/, '') || '/';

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

server.listen(port, () => console.log(`API on http://localhost:${port}`));
