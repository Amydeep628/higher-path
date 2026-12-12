self.addEventListener('push', event => {
  const { body, path } = event.data.json();
  event.waitUntil(self.registration.showNotification('Higher Path by ReckonIT Edu', {
    body, icon: '/reckonitedu-logo.jpeg', tag: 'higher-path-draft', data: { path }
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const path = event.notification.data?.path;
  const target = typeof path === 'string' && /^\/s\/[a-z0-9%-]+$/i.test(path) ? path : '/';
  event.waitUntil(self.clients.openWindow(target));
});
