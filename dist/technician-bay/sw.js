// Network-only worker for the standalone technician build. Never touch campaign caches.
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
