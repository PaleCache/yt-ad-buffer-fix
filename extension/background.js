const api = globalThis.browser ?? globalThis.chrome;
const DEFAULT_URL = 'https://palecache.github.io/yt-ad-buffer-fix/';

let chain = Promise.resolve();
const sync = () => { chain = chain.then(register).catch((e) => console.warn('[bridge]', e)); };

async function register() {
    const { serverUrl } = await api.storage.local.get({ serverUrl: DEFAULT_URL });
    const old = await api.scripting.getRegisteredContentScripts({ ids: ['custom-bridge'] });
    if (old.length) await api.scripting.unregisterContentScripts({ ids: ['custom-bridge'] });
    if (serverUrl === DEFAULT_URL) return; 

    const u = new URL(serverUrl);
    const origin = `${u.protocol}//${u.hostname}/*`;
    if (!(await api.permissions.contains({ origins: [origin] }))) return;

    await api.scripting.registerContentScripts([{
        id: 'custom-bridge',
        matches: [`${u.protocol}//${u.hostname}${u.pathname}*`],
        js: ['bridge.js'],
        runAt: 'document_start',
    }]);
}

api.runtime.onInstalled.addListener(sync);
api.runtime.onStartup.addListener(sync);
api.permissions.onAdded.addListener(sync);
api.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.serverUrl) sync();
});


async function attachOpenPlayers() {
    await api.storage.local.remove('activePlayer');
    const { serverUrl } = await api.storage.local.get({ serverUrl: DEFAULT_URL });
    const u = new URL(serverUrl);
    const tabs = await api.tabs.query({ url: `${u.protocol}//${u.hostname}/*` });
    for (const tab of tabs) {
        if (!tab.url.startsWith(serverUrl)) continue;
        await api.scripting.executeScript({ target: { tabId: tab.id }, files: ['bridge.js'] })
            .catch((e) => console.warn('[bridge]', e));
    }
}

api.runtime.onInstalled.addListener(attachOpenPlayers);
api.runtime.onStartup.addListener(() => api.storage.local.remove('activePlayer'));