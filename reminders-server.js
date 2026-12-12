import { setVapidDetails, sendNotification } from 'web-push';

const oneDay = 86_400_000;
const fiveMinutes = 300_000;
const supportedPushHost = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)?push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/i;
const base64Url = /^[A-Za-z0-9_-]+$/;

function validSubscription(subscription) {
  const { endpoint, keys } = subscription || {};
  if (typeof endpoint !== 'string' || endpoint.length > 2048 ||
      typeof keys?.auth !== 'string' || typeof keys?.p256dh !== 'string' ||
      !base64Url.test(keys.auth) || !base64Url.test(keys.p256dh) ||
      keys.auth.length !== 22 || keys.p256dh.length !== 87) return false;
  try {
    const url = new URL(endpoint);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port && supportedPushHost.test(url.hostname);
  } catch {
    return false;
  }
}

export function createReminders(db, school) {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  const publicKey = VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY && VAPID_SUBJECT ? VAPID_PUBLIC_KEY : '';
  if (!publicKey) return { publicKey };
  setVapidDetails(VAPID_SUBJECT, publicKey, VAPID_PRIVATE_KEY);
  db.exec(`CREATE TABLE IF NOT EXISTS reminders (
    endpoint TEXT PRIMARY KEY, auth TEXT NOT NULL, subscription TEXT NOT NULL,
    due INTEGER NOT NULL, expires INTEGER NOT NULL, locale TEXT NOT NULL
  )`);
  const save = db.prepare(`INSERT INTO reminders (endpoint, auth, subscription, due, expires, locale)
    VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (endpoint) DO UPDATE SET
      subscription = excluded.subscription, due = excluded.due, expires = excluded.expires, locale = excluded.locale
    WHERE auth = excluded.auth`);
  const remove = db.prepare('DELETE FROM reminders WHERE endpoint = ? AND auth = ?');
  const expired = db.prepare('DELETE FROM reminders WHERE expires < ?');
  const due = db.prepare('SELECT endpoint, auth, subscription, locale FROM reminders WHERE due <= ? ORDER BY due LIMIT 25');
  const defer = db.prepare('UPDATE reminders SET due = ? WHERE endpoint = ? AND auth = ? AND due <= ?');

  let running = false;
  const timer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      const current = Date.now();
      expired.run(current);
      for (const item of due.all(current)) {
        const reservedUntil = Date.now() + fiveMinutes;
        if (!defer.run(reservedUntil, item.endpoint, item.auth, current).changes) continue;
        try {
          await sendNotification(JSON.parse(item.subscription), JSON.stringify({
            body: item.locale === 'hi' ? 'विदेश में पढ़ाई की अपनी योजना जारी रखें।' : 'Continue your study abroad plan.',
            path: `/s/${encodeURIComponent(school.slug)}`
          }), { TTL: 3600, timeout: 5000, topic: 'higher-path-draft' });
          remove.run(item.endpoint, item.auth);
        } catch (error) {
          if ([400, 404, 410].includes(error.statusCode)) remove.run(item.endpoint, item.auth);
        }
      }
    } finally {
      running = false;
    }
  }, 30_000);
  timer.unref();

  return {
    publicKey,
    handle(body, fail) {
      const { subscription, action } = body;
      if (!validSubscription(subscription)) fail(400, 'This browser’s notification subscription could not be used.');
      const { endpoint, keys } = subscription;
      if (action === 'cancel') {
        remove.run(endpoint, keys.auth);
        return { scheduled: false };
      }
      if (action !== 'schedule') fail(400, 'Choose a reminder action.');
      const starts = Date.now() + oneDay;
      if (!save.run(endpoint, keys.auth, JSON.stringify(subscription), starts, starts + 7 * oneDay, body.locale === 'hi' ? 'hi' : 'en').changes) {
        fail(400, 'This browser’s notification subscription could not be used.');
      }
      return { scheduled: true };
    }
  };
}
