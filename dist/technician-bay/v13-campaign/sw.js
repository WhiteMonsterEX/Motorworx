// Scope only this staging directory. No cache mutations.
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
