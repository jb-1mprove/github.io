// Registers the service worker. Separate from the app, which never depends on it.
try {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    const offer = (worker) => {
      if (!worker || !navigator.serviceWorker.controller) return;
      dispatchEvent(new CustomEvent('prayer:release', { detail: () => worker.postMessage('activate') }));
    };
    offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing;
      worker.addEventListener('statechange', () => worker.state === 'installed' && offer(worker));
    });
    document.addEventListener('visibilitychange', () => !document.hidden && reg.update().catch(() => {}));
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => hadController && location.reload());
} catch { /* not available here; the app works without */ }
