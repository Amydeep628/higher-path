import { createRemoteJWKSet, jwtVerify } from 'jose';
import { randomInt, webcrypto } from 'node:crypto';

// Node 18 has no global Web Crypto, which jose needs.
globalThis.crypto ??= webcrypto;
import { codeHash, equal } from './session.js';

// Three ways to verify a student's mobile number:
// - "msg91": the server sends and checks the code through MSG91 (cheapest per SMS in India, needs DLT registration).
// - "firebase": the browser sends the code through Firebase Phone Auth and the server checks the signed result.
// - "demo" (default): mock OTP. No SMS is sent and the code is shown on screen.
export function otpMode(env) {
  const mode = (env.OTP_PROVIDER || 'demo').toLowerCase();
  if (mode === 'msg91') return env.MSG91_AUTH_KEY && env.MSG91_TEMPLATE_ID ? 'msg91' : 'unconfigured';
  if (mode === 'firebase') return env.FIREBASE_PROJECT_ID && env.FIREBASE_API_KEY ? 'firebase' : 'unconfigured';
  return 'demo';
}

export function firebaseClientConfig(env) {
  return {
    apiKey: env.FIREBASE_API_KEY,
    authDomain: env.FIREBASE_AUTH_DOMAIN || `${env.FIREBASE_PROJECT_ID}.firebaseapp.com`,
    projectId: env.FIREBASE_PROJECT_ID,
    appId: env.FIREBASE_APP_ID
  };
}

const msg91Base = 'https://control.msg91.com/api/v5/otp';

export async function sendMsg91(env, mobile, fetchImpl = fetch) {
  const url = `${msg91Base}?${new URLSearchParams({ template_id: env.MSG91_TEMPLATE_ID, mobile: `91${mobile}`, otp_length: '6', otp_expiry: '5' })}`;
  const response = await fetchImpl(url, { method: 'POST', headers: { authkey: env.MSG91_AUTH_KEY, 'content-type': 'application/json' }, body: '{}' });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.type !== 'success') {
    console.error('MSG91 send failed', response.status, result.message);
    throw Object.assign(new Error('We couldn’t send the code. Try again in a moment.'), { status: 502 });
  }
}

export async function verifyMsg91(env, mobile, code, fetchImpl = fetch) {
  const url = `${msg91Base}/verify?${new URLSearchParams({ otp: code, mobile: `91${mobile}` })}`;
  const response = await fetchImpl(url, { headers: { authkey: env.MSG91_AUTH_KEY } });
  const result = await response.json().catch(() => ({}));
  return response.ok && result.type === 'success';
}

export function createDemoCode(mobile, secret) {
  const code = String(randomInt(100_000, 1_000_000));
  return { code, hash: codeHash(code, mobile, secret) };
}

export const checkDemoCode = (code, mobile, hash, secret) => equal(codeHash(String(code), mobile, secret), hash);

const firebaseKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));

// Returns the verified 10-digit Indian mobile number from a Firebase ID token.
export async function verifyFirebaseToken(env, idToken, keys = firebaseKeys) {
  const projectId = env.FIREBASE_PROJECT_ID;
  const { payload } = await jwtVerify(String(idToken), keys, {
    issuer: `https://securetoken.google.com/${projectId}`, audience: projectId, algorithms: ['RS256']
  });
  if (!payload.sub || Date.now() / 1000 - Number(payload.auth_time) > 600) throw new Error('stale');
  const phone = /^\+91([6-9]\d{9})$/.exec(String(payload.phone_number || ''))?.[1];
  if (!phone) throw new Error('phone');
  return phone;
}
