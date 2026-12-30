// Only the cached v1.1 campaign shell references this relative module.
// Install the existing, more specific network worker before navigating again.
const bay = new URL('../', import.meta.url);
const status = document.querySelector('main');
status.textContent = 'Opening Technician Bay…';
async function recover() {
  const reg = await navigator.serviceWorker.register(new URL('sw.js', bay), { scope: bay.href });
  const worker = reg.installing || reg.waiting || reg.active;
  if (!worker || reg.scope !== bay.href) throw Error('Unexpected worker scope');
  if (worker.state !== 'activated') await new Promise((resolve, reject) => {
    worker.addEventListener('statechange', () => {
      if (worker.state === 'activated') resolve();
      if (worker.state === 'redundant') reject();
    });
  });
  location.replace(new URL('index.html', bay));
}
const timeout = new Promise((_, reject) => setTimeout(reject, 15000));
Promise.race([recover(), timeout]).catch(() => {
  status.textContent = 'Close other Motorworks tabs and refresh Technician Bay. Your saves are still on this device.';
});
