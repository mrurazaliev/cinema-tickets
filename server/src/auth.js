import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function checkPassword(password, saved) {
  const [salt, hash] = saved.split(':');
  const test = scryptSync(password, salt, 64);
  return timingSafeEqual(test, Buffer.from(hash, 'hex'));
}

export function newToken() {
  return randomBytes(32).toString('hex');
}

export function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
