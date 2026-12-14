import { randomBytes, scrypt, scryptSync, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import jwt from 'jsonwebtoken';

const scryptAsync = promisify(scrypt);

// ---------- passwords ----------

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

// async, so checking a password doesn't freeze the server for other requests
export async function checkPassword(password, saved) {
  const [salt, hash] = saved.split(':');
  const test = await scryptAsync(password, salt, 64);
  return timingSafeEqual(test, Buffer.from(hash, 'hex'));
}

export function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, phone: user.phone ?? '', role: user.role };
}

// ---------- JWT (same scheme as the task manager backend) ----------
// access token:  { sub: userId }, signed with JWT_ACCESS_SECRET, lives JWT_ACCESS_TTL (15m)
// refresh token: { sub: userId, jti: refresh_tokens.id }, signed with JWT_REFRESH_SECRET, lives JWT_REFRESH_TTL (7d).
//                The DB row makes it revocable (logout) and usable once (rotation on /auth/refresh).

const env = {
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET ?? '',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET ?? '',
  JWT_ACCESS_TTL: process.env.JWT_ACCESS_TTL || '15m',
  JWT_REFRESH_TTL: process.env.JWT_REFRESH_TTL || '7d',
};

// called once when the API starts (not by `npm run seed`): fail fast, like the task manager's config check
export function checkJwtConfig() {
  for (const key of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET']) {
    if (env[key].length < 32) {
      throw new Error(`${key} in server/.env is missing or shorter than 32 characters (see .env.example). `
        + `Make one with: node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"`);
    }
  }
  if (env.JWT_ACCESS_SECRET === env.JWT_REFRESH_SECRET) throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different');
}

// "15m", "7d", "3600" -> seconds
export function ttlSeconds(ttl) {
  const match = /^(\d+)\s*([smhd]?)$/.exec(String(ttl).trim());
  if (!match) throw new Error(`Wrong token lifetime "${ttl}": use 15m, 7d or seconds`);
  return Number(match[1]) * { '': 1, s: 1, m: 60, h: 3600, d: 86400 }[match[2]];
}

export const ACCESS_TTL_SECONDS = ttlSeconds(env.JWT_ACCESS_TTL);
export const REFRESH_TTL_SECONDS = ttlSeconds(env.JWT_REFRESH_TTL);

export function signAccessToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.JWT_ACCESS_SECRET, { expiresIn: ACCESS_TTL_SECONDS });
}

export function signRefreshToken(userId, tokenId) {
  return jwt.sign({ sub: String(userId), jti: tokenId }, env.JWT_REFRESH_SECRET, { expiresIn: REFRESH_TTL_SECONDS });
}

// payload, or null when the token is wrong or expired
export function verifyAccessToken(token) {
  try {
    return jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
}

export function verifyRefreshToken(token) {
  try {
    return jwt.verify(token, env.JWT_REFRESH_SECRET, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
}

// ---------- brute-force limit: 10 tries a minute per key ----------
const hits = new Map();
export function tooManyTries(key, max = 10, windowMs = 60_000) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 10_000) hits.clear(); // keep memory small
  return list.length > max;
}
