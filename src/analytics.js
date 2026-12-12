// Minimal PostHog capture over HTTP: no third-party script, no personal details.
let settings;
let distinctId;

export function startAnalytics(config, school) {
  if (!config?.key) return;
  settings = { ...config, school };
  try {
    distinctId = localStorage.getItem('higher-path-id') || crypto.randomUUID();
    localStorage.setItem('higher-path-id', distinctId);
  } catch {
    distinctId = crypto.randomUUID();
  }
}

export function track(event, properties = {}) {
  if (!settings) return;
  const body = JSON.stringify({
    api_key: settings.key, event, distinct_id: distinctId,
    properties: { ...properties, school: settings.school, $current_url: location.origin + location.pathname, $process_person_profile: false },
    timestamp: new Date().toISOString()
  });
  fetch(`${settings.host.replace(/\/$/, '')}/i/v0/e/`, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {});
}
