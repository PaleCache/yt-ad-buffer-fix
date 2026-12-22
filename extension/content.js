(function () {
    'use strict';

    const api = globalThis.browser ?? globalThis.chrome;

    const DEFAULTS = {
        enabled: true,
        debug: false,
        showToast: true,
        newTab: true,
        shuffle: false,
        queue: true,
        notify: false,
        serverUrl: 'https://palecache.github.io/yt-ad-buffer-fix/',
    };

    let settings = { ...DEFAULTS };
    let hasPlayer = false;
    api.storage.local.get('activePlayer').then((s) => { hasPlayer = !!s.activePlayer; });
    api.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && changes.activePlayer) hasPlayer = !!changes.activePlayer.newValue;
    });

    function notice(text) {
        document.getElementById('ytabf-notice')?.remove();
        const el = document.createElement('div');
        el.id = 'ytabf-notice';
        el.textContent = text;
        el.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#17171b;color:#2dd4bf;border:1px solid #2a2a30;border-radius:4px;padding:10px 16px;font:13px system-ui,sans-serif';
        document.documentElement.append(el);
        setTimeout(() => el.remove(), 2500);
    }

    api.storage.local.get(DEFAULTS).then((s) => {
        settings = { ...DEFAULTS, ...s };
        dbg('content script loaded', { enabled: settings.enabled });
    });

    api.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local') return;
        for (const [key, { newValue }] of Object.entries(changes)) {
            if (key in DEFAULTS) settings[key] = newValue;
        }
    });

    let writeChain = Promise.resolve();

    function dbg(msg, data) {
        if (!settings.debug) return;
        const text = data === undefined ? msg : `${msg} ${JSON.stringify(data)}`;
        console.debug('[YT→Local]', text);

        writeChain = writeChain.then(async () => {
            const { debugLog } = await api.storage.local.get({ debugLog: [] });
            debugLog.push({ t: Date.now(), m: text });
            await api.storage.local.set({ debugLog: debugLog.slice(-100) });
        }).catch(() => {});
    }

    function ancestry(el) {
        const names = [];
        for (let n = el; n && names.length < 8; n = n.parentElement) {
            if (n.tagName?.includes('-')) names.push(n.tagName.toLowerCase());
        }
        return names.join(' < ');
    }

    function isVideoUrl(url) {
        if (!url) return false;
        return (
            url.includes('/watch?v=') ||
            url.includes('/shorts/') ||
            /youtu\.?be(?:\.com)?\/(?:.*[\/=])?[a-zA-Z0-9_-]{11}/.test(url)
        );
    }

    function buildLocalUrl(href) {
        let videoId = null;
        let extra = '';

        try {
            const u = new URL(href);

            if (u.searchParams.has('v')) {
                videoId = u.searchParams.get('v');
            } else if (u.pathname.includes('/shorts/')) {
                videoId = u.pathname.split('/shorts/')[1]?.split('?')[0]?.split('/')[0];
            }

            if (videoId) {
                const list = u.searchParams.get('list');
                const t = u.searchParams.get('t');
                if (list) extra += `&list=${encodeURIComponent(list)}`;
                if (t) extra += `&t=${encodeURIComponent(t)}`;
                if (list) extra += `&shuffle=${settings.shuffle ? 1 : 0}`;
            }
        } catch {}

        if (!videoId) {
            videoId = href.match(/[\/=]([a-zA-Z0-9_-]{11})(?:[&?]|$)/)?.[1] ?? null;
        }

        if (!videoId || !/^[\w-]{11}$/.test(videoId)) return null;

        if (!settings.showToast) extra += '&toast=0';
        if (settings.notify) extra += '&notify=1';

        return `${settings.serverUrl}?v=${videoId}${extra}`;
    }

    const VIDEO_ZONE_QUERY = [
        'ytd-thumbnail',
        'ytd-rich-grid-media',
        'ytd-compact-video-renderer',
        'ytd-video-renderer',
        'ytd-grid-video-renderer',
        'ytd-playlist-panel-video-renderer',
        'ytd-reel-item-renderer',
        'ytd-shorts',
        'ytd-endscreen-video-renderer',
        'ytd-miniplayer',
        'ytd-search ytd-video-renderer',
        'ytd-browse ytd-grid-video-renderer',
        '#secondary ytd-compact-video-renderer',
        'yt-lockup-view-model',
        'ytd-rich-item-renderer',
        'ytd-playlist-video-renderer',
        'ytd-rich-grid-slim-media',
        'ytm-shorts-lockup-view-model',
        'ytm-shorts-lockup-view-model-v2',
        'yt-thumbnail-view-model',
        'ytd-compact-playlist-renderer',
        'ytd-compact-radio-renderer',
        'ytd-playlist-renderer',
        'ytd-video-preview',
    ].join(', ');

    function getLocalUrlForEvent(e, log = false) {
        if (!settings.enabled) return null;
        if (e.button > 1) return null;
        if (!(e.target instanceof Element)) return null;

        const link = e.target.closest('a[href]');
        if (!link) return null;

        const href = link.href || '';
        if (!isVideoUrl(href)) return null;

        if (!e.target.closest(VIDEO_ZONE_QUERY)) {
            if (log) dbg('video link ignored (outside video zone)', { href, where: ancestry(e.target) });
            return null;
        }

        const url = buildLocalUrl(href);
        if (!url && log) dbg('video link ignored (no valid 11-char ID)', { href });
        return url;
    }


    function enqueue(videoId, list) {
        return new Promise((resolve) => {
            const nonce = Date.now() + '-' + Math.random();
            const done = (ok) => {
                clearTimeout(timer);
                api.storage.onChanged.removeListener(onAck);
                resolve(ok);
            };
                const onAck = (changes, area) => {
                const ack = changes.queueAck?.newValue;
                if (area === 'local' && ack?.nonce === nonce) done(ack.added ? 'Added to queue' : 'Already in queue');
            };
            const timer = setTimeout(() => done(false), 600);
            api.storage.onChanged.addListener(onAck);
            api.storage.local.set({ queueRequest: { nonce, videoId, list } }).catch(() => done(false));
        });
    }

    function handleMouseDown(e) {
        if (e.target instanceof Element) {
            dbg('mousedown', {
                tag: e.target.tagName,
                button: e.button,
                link: e.target.closest('a[href]')?.href ?? null,
                where: ancestry(e.target),
            });
        }
        const localUrl = getLocalUrlForEvent(e, true);
        if (!localUrl) return;

        const videoId = new URL(localUrl).searchParams.get('v');
        const hasPlaylist = localUrl.includes('&list=');

        dbg('intercepted', { videoId, hasPlaylist, button: e.button, newTab: settings.newTab });

        e.preventDefault();
        e.stopImmediatePropagation();
        const open = () => {
            if (settings.newTab || e.button === 1) {
                window.open(localUrl, '_blank');
            } else {
                writeChain.then(() => { location.href = localUrl; });
            }
        };

   
        const list = new URL(localUrl).searchParams.get('list');
            if (!settings.queue || !hasPlayer || e.button !== 0 || e.shiftKey) {
            open();
            return;
        }

            enqueue(videoId, list).then((result) => {
            dbg('enqueue', { videoId, result });
            if (result) {
                notice(result);
                return;
            }
          
            hasPlayer = false;
            api.storage.local.remove('activePlayer');
            open();
        });
    }

    function swallowClick(e) {
        if (!getLocalUrlForEvent(e)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
    }

    document.addEventListener('mousedown', handleMouseDown, true);
    document.addEventListener('click', swallowClick, true);
    document.addEventListener('auxclick', swallowClick, true);
})();