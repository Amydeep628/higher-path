const prefix = 'higher-path-draft:';
const draftFields = ['guidanceGoal', 'course', 'timeline', 'budget', 'funding', 'passport', 'destinations', 'referral'];

export function readDraft(school) {
  try {
    return JSON.parse(localStorage.getItem(prefix + school) || 'null');
  } catch {
    return null;
  }
}

export function saveDraft(school, model) {
  const draft = Object.fromEntries(draftFields.map(field => [field, model[field]]));
  try {
    localStorage.setItem(prefix + school, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft(school) {
  try {
    localStorage.removeItem(prefix + school);
  } catch {
    // Storage may be disabled for this browser session.
  }
}

export function downloadText(name, text, type = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadReminder(link) {
  const stamp = date => date.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const now = new Date();
  const resume = new Date(now);
  resume.setDate(resume.getDate() + 1);
  resume.setHours(18, 0, 0, 0);
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Higher Path//Study Planner//EN',
    'BEGIN:VEVENT', `UID:${crypto.randomUUID()}@higher-path.local`, `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(resume)}`, `DTEND:${stamp(new Date(resume.getTime() + 900000))}`,
    'SUMMARY:Continue your study abroad plan', `URL:${link}`, 'BEGIN:VALARM', 'ACTION:DISPLAY',
    'DESCRIPTION:Continue your study abroad plan', 'TRIGGER:-PT15M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'
  ];
  downloadText('higher-path-reminder.ics', lines.join('\r\n') + '\r\n', 'text/calendar;charset=utf-8');
}

export const canNotify = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export async function schedulePush(post, key, locale, school) {
  if (await Notification.requestPermission() !== 'granted') throw new Error('Allow notifications in your browser to set this reminder.');
  await navigator.serviceWorker.register('/sw.js');
  const worker = await navigator.serviceWorker.ready;
  const subscription = await worker.pushManager.getSubscription() || await worker.pushManager.subscribe({
    userVisibleOnly: true, applicationServerKey: key
  });
  await post('/api/reminder', { action: 'schedule', subscription, locale, school });
}

export async function cancelPush(post) {
  if (!canNotify()) return;
  const worker = await navigator.serviceWorker.getRegistration();
  const subscription = await worker?.pushManager.getSubscription();
  if (!subscription) return;
  await post('/api/reminder', { action: 'cancel', subscription });
}
