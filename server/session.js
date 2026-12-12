import { createHmac, timingSafeEqual, randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const cookieName = 'higher';
const maxAge = 8 * 60 * 60;

const sign = (value, secret) => createHmac('sha256', secret).update(value).digest('base64url');

export function equal(a, b) {
  const left = createHmac('sha256', 'compare').update(String(a)).digest();
  const right = createHmac('sha256', 'compare').update(String(b)).digest();
  return timingSafeEqual(left, right);
}

// The session is a signed cookie, so functions stay stateless between requests.
export function readSession(request, secret) {
  const raw = request.headers.get('cookie')?.match(/(?:^|;\s*)higher=([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)/)?.[1];
  if (!raw) return {};
  const [body, signature] = raw.split('.');
  if (!equal(signature, sign(body, secret))) return {};
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    return data.exp > Date.now() ? data : {};
  } catch {
    return {};
  }
}

export function sessionCookie(data, secret, secure) {
  const body = Buffer.from(JSON.stringify({ ...data, exp: Date.now() + maxAge * 1000 })).toString('base64url');
  return `${cookieName}=${body}.${sign(body, secret)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}

export const codeHash = (code, mobile, secret) => sign(`otp:${mobile}:${code}`, secret);

export async function hashAccessCode(code) {
  const salt = randomBytes(16).toString('base64url');
  const key = await scrypt(code, salt, 32);
  return `scrypt$${salt}$${key.toString('base64url')}`;
}

export async function checkAccessCode(code, stored) {
  const [scheme, salt, expected] = String(stored).split('$');
  if (scheme !== 'scrypt' || !salt || !expected) return false;
  const key = await scrypt(String(code), salt, 32);
  return equal(key.toString('base64url'), expected);
}
