(() => {
  'use strict';

  const ENDPOINT_PATTERN = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/;
  const HEARTBEAT_MS = 1_000;

  function init(endpoint) {
    if (!ENDPOINT_PATTERN.test(endpoint)) return;

    const shareBox = document.getElementById('shareBox');
    const shareToggle = document.getElementById('shareToggle');

    let isSharing = false;
    let sessionId = '';
    let sequence = 0;
    let heartbeatTimer;
    let pending = 0;

    function report(state, { heartbeat = false, accepted = false } = {}) {
      if (!isSharing || (heartbeat && pending > 0)) return;

      const page = document.querySelector('.page:not([hidden])');
      const payload = JSON.stringify({
        session: sessionId,
        page: page.id,
        progress: Number(page.dataset.progress ?? 0),
        accepted,
        state,
        seq: ++sequence,
      });

      pending += 1;
      fetch(endpoint, {
        method: 'POST',
        mode: 'no-cors',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        keepalive: true,
        body: payload,
      }).catch(() => {}).finally(() => { pending -= 1; });
    }

    const visibilityState = () => (document.hidden ? 'hidden' : 'visible');

    function startSharing() {
      sessionId = crypto.randomUUID();
      sequence = 0;
      isSharing = true;
      report('visible');
      heartbeatTimer = setInterval(() => {
        if (!document.hidden) report('visible', { heartbeat: true });
      }, HEARTBEAT_MS);
    }

    function stopSharing() {
      report('off');
      isSharing = false;
      clearInterval(heartbeatTimer);
    }

    shareBox.hidden = false;
    shareToggle.addEventListener('change', () => {
      if (shareToggle.checked) startSharing();
      else stopSharing();
    });

    document.addEventListener('pagechange', () => report(visibilityState()));
    document.addEventListener('letteraccepted', () => report(visibilityState(), { accepted: true }));
    document.addEventListener('visibilitychange', () => report(visibilityState()));
    window.addEventListener('pagehide', () => report('hidden'));
  }

  window.SheetTracker = { init };
})();
