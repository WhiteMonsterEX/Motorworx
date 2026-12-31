// v1.3.1 RC1 staging scope only. No cache mutations.
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
