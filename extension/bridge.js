(function () {
    'use strict';
    const api = globalThis.browser ?? globalThis.chrome;
    const me = Date.now() + '-' + Math.random();
    let active = false;
    let closing = false;
    async function claim() {
        if (closing || !new URL(location.href).searchParams.get('v')) return;
        const { activePlayer } = await api.storage.local.get('activePlayer');
        if (!activePlayer) await api.storage.local.set({ activePlayer: me });
    }
    if (document.readyState === 'complete') claim();
    else window.addEventListener('load', claim);

    window.addEventListener('message', (e) => {
        if (e.source !== window || e.origin !== location.origin) return;
        if (e.data?.type === 'ytabf:playing') {
            active = true;
            api.storage.local.set({ activePlayer: me });
        }
        if (e.data?.type === 'ytabf:added') {
            api.storage.local.set({ queueAck: { nonce: e.data.nonce, added: e.data.added } });
        }
    });

    window.addEventListener('load', () => {
        const url = new URL(location.href);
        if (!url.searchParams.has('notify') && !url.searchParams.has('toast')) return;
        url.searchParams.delete('notify');
        url.searchParams.delete('toast');
        history.replaceState(history.state, '', url.href);
    });

    window.addEventListener('pageshow', () => { closing = false; });

    window.addEventListener('pagehide', () => {
        closing = true;
        if (active) api.storage.local.remove('activePlayer');
    });

    api.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local') return;
        if (changes.activePlayer) {
            active = changes.activePlayer.newValue === me;
            if (!changes.activePlayer.newValue && document.readyState === 'complete') claim();
        }
        const req = changes.queueRequest?.newValue;
        if (req && active) window.postMessage({ type: 'ytabf:add', ...req }, location.origin);
    });
})();