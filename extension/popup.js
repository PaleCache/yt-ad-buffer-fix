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

const $ = (id) => document.getElementById(id);

let settings = { ...DEFAULTS };
let serverState = 'checking';

function renderStatus() {
    const box = $('status');
    const text = $('statusText');
    box.className = 'status';

    if (!settings.enabled) {
        text.textContent = 'Paused. Clicks go to YouTube as normal';
        return;
    }
    if (serverState === 'ok') {
        box.classList.add('ok');
        text.textContent = 'Active · server reachable';
    } else if (serverState === 'bad') {
        box.classList.add('bad');
        text.textContent = 'Active · server not reachable';
    } else {
        text.textContent = 'Checking server…';
    }
}

function renderLog(entries) {
    const log = $('log');
    log.textContent = '';

    if (!entries.length) {
        const empty = document.createElement('span');
        empty.className = 'empty';
        empty.textContent = 'No entries yet. Click a video on YouTube.';
        log.append(empty);
        return;
    }

    for (const { t, m } of entries) {
        const d = new Date(t);
        const ts = document.createElement('span');
        ts.className = 'ts';
        ts.textContent = `${d.toTimeString().slice(0, 8)}.${String(d.getMilliseconds()).padStart(3, '0')}  `;
        log.append(ts, document.createTextNode(m + '\n'));
    }
    log.scrollTop = log.scrollHeight;
}

function render() {
    document.body.classList.toggle('off', !settings.enabled);
    $('debugPanel').hidden = !settings.debug;
    $('privacy').href = new URL('privacy.html', settings.serverUrl).href;
    renderStatus();
}

async function checkServer() {
    serverState = 'checking';
    renderStatus();

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    try {
        await fetch(settings.serverUrl, { mode: 'no-cors', cache: 'no-store', signal: ctrl.signal });
        serverState = 'ok';
    } catch {
        serverState = 'bad';
    } finally {
        clearTimeout(timer);
    }
    renderStatus();
}

function validUrl(value) {
    try {
        const { protocol } = new URL(value);
        return protocol === 'http:' || protocol === 'https:';
    } catch {
        return false;
    }
}

async function init() {
    settings = { ...DEFAULTS, ...(await api.storage.local.get(DEFAULTS)) };

    for (const id of ['enabled', 'debug', 'showToast', 'newTab', 'shuffle', 'notify', 'queue']) {
        const el = $(id);
        el.checked = settings[id];
        el.addEventListener('change', async () => {
            settings[id] = el.checked;
            await api.storage.local.set({ [id]: el.checked });
            render();
            if (id === 'enabled' && el.checked) checkServer();
        });
    }

    const urlInput = $('serverUrl');
    urlInput.value = settings.serverUrl;
    urlInput.addEventListener('input', () => {
        urlInput.classList.toggle('invalid', !validUrl(urlInput.value.trim()));
    });
    urlInput.addEventListener('change', async () => {
        const value = urlInput.value.trim();
        if (!validUrl(value)) return;
        settings.serverUrl = value;
        await api.storage.local.set({ serverUrl: value });
        checkServer();
    });

    $('check').addEventListener('click', checkServer);    $('check').addEventListener('click', () => {
        const u = new URL(settings.serverUrl);
        if (settings.serverUrl !== DEFAULTS.serverUrl) {
            api.permissions.request({ origins: [`${u.protocol}//${u.hostname}/*`] });
        }
        checkServer();
    });

    $('test').addEventListener('click', () => {
        api.tabs.create({ url: `${settings.serverUrl}?v=dQw4w9WgXcQ` });
    });

    $('reset').addEventListener('click', async () => {
        settings.serverUrl = DEFAULTS.serverUrl;
        urlInput.value = DEFAULTS.serverUrl;
        urlInput.classList.remove('invalid');
        await api.storage.local.set({ serverUrl: DEFAULTS.serverUrl });
        checkServer();
    });

    const { debugLog } = await api.storage.local.get({ debugLog: [] });
    renderLog(debugLog);

    api.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && changes.debugLog) renderLog(changes.debugLog.newValue || []);
    });

    $('clear').addEventListener('click', () => api.storage.local.set({ debugLog: [] }));

    $('copy').addEventListener('click', async () => {
        const { debugLog } = await api.storage.local.get({ debugLog: [] });
        const text = debugLog.map(({ t, m }) => `${new Date(t).toISOString()}  ${m}`).join('\n');
        await navigator.clipboard.writeText(text);
        const btn = $('copy');
        btn.textContent = 'Copied';
        setTimeout(() => (btn.textContent = 'Copy'), 1200);
    });

    render();
    checkServer();
}

init();