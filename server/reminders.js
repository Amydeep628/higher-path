import * as webPush from 'web-push';

const supportedPushHost = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)?push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/i;
const base64Url = /^[A-Za-z0-9_-]+$/;

export function validSubscription(subscription) {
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

// Sends the "continue your plan" reminders that are due. Run on a schedule.
export async function sendDueReminders(db, env, send = webPush.sendNotification) {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return 0;
  webPush.setVapidDetails(env.VAPID_SUBJECT || 'mailto:hello@example.com', env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
  await db.query('delete from reminders where expires < now()');
  const due = await db.query(`update reminders set due = now() + interval '1 hour'
    where endpoint in (select endpoint from reminders where due <= now() order by due limit 50)
    returning endpoint, auth, subscription, school_slug, locale`);
  let sent = 0;
  for (const item of due) {
    try {
      await send(item.subscription, JSON.stringify({
        body: item.locale === 'hi' ? 'विदेश में पढ़ाई की अपनी योजना जारी रखें।' : 'Continue your study abroad plan.',
        path: `/s/${encodeURIComponent(item.school_slug)}`
      }), { TTL: 3600, timeout: 5000, topic: 'higher-path-draft' });
      sent++;
      await db.query('delete from reminders where endpoint = $1 and auth = $2', [item.endpoint, item.auth]);
    } catch (error) {
      if ([400, 404, 410].includes(error.statusCode)) await db.query('delete from reminders where endpoint = $1 and auth = $2', [item.endpoint, item.auth]);
    }
  }
  return sent;
}
