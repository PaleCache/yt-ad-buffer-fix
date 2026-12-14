const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (_) { return []; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }
};
const MONTH = 30 * 86400000;
const savedName = params.get('saved');
let dragging = false;


const style = document.createElement('style');
style.textContent = `
  .qrow .qtitle { flex:1; }
  .qgrip { cursor:grab; touch-action:none; color:#888890; padding:8px 4px; }
  .qx, #qsave { background:none; border:0; color:#888890; cursor:pointer; padding:6px; }
  #qlib { max-height:14vh; overflow-y:auto; padding:4px 10px; }
  #qlib a { display:block; color:#2dd4bf; padding:3px 0; }
  #queue #qlist { max-height:24vh; }
  #ach { align-self:center; flex:none; color:#2dd4bf; font:13px system-ui; padding:6px; display:none; }
`;
document.head.append(style);

const sortScript = document.createElement('script');
sortScript.src = 'https://cdn.jsdelivr.net/npm/sortablejs@1/Sortable.min.js';
document.head.append(sortScript);
function go(i) { retries = 0; lastTime = 0; play(i); }
function next() { if (queue.length) go((qi + 1) % queue.length); }
function prev() {
  if (!queue.length) return;
  if (player.getCurrentTime() > 3) player.seekTo(0, true);
  else go((qi - 1 + queue.length) % queue.length);
}


const originalBuildQueue = buildQueue;
buildQueue = async function () {
  const s = store.get('saved').find(x => x.name === savedName);
  if (!s) return originalBuildQueue();
  queue = s.ids.slice();
  qi = Math.max(0, queue.indexOf(videoId));
};

function renumber() {
  rows.forEach((r, i) => r.querySelector('.qnum').textContent = i + 1);
  markCurrent();
}

function move(from, to) {
  queue.splice(to, 0, ...queue.splice(from, 1));
  rows.splice(to, 0, ...rows.splice(from, 1));
  if (from === qi) qi = to;
  else if (from < qi && to >= qi) qi--;
  else if (from > qi && to <= qi) qi++;
  renumber();
}

function removeAt(i) {
  if (queue.length < 2) return;
  const wasCurrent = i === qi;
  queue.splice(i, 1);
  rows.splice(i, 1)[0].remove();
  if (i < qi) qi--;
  if (wasCurrent) go(i % queue.length);
  renumber();
}


function askName(choices = []) {
  return new Promise(resolve => {
    const box = document.getElementById('qlib');
    box.querySelector('form')?.remove();

    const form = document.createElement('form');
    form.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;padding:6px 0';
    const input = document.createElement('input');
    input.placeholder = 'Playlist name';
    input.style.cssText = 'flex:1;min-width:0;background:#0f0f12;color:#fff;border:1px solid #2a2a30;border-radius:4px;padding:6px 8px;font:inherit;outline:none';

    const done = (name) => { form.remove(); resolve(name); };
    const button = (text, onClick) => {
      const b = document.createElement('button');
      b.type = onClick ? 'button' : 'submit';
      b.textContent = text;
      b.style.cssText = 'background:#24242b;color:#2dd4bf;border:0;border-radius:4px;padding:6px 10px;font:inherit;cursor:pointer';
      if (onClick) b.onclick = onClick;
      return b;
    };

    form.append(input, button('Save'), button('Cancel', () => done('')));
    choices.forEach(name => form.append(button(name, () => done(name))));
    form.onsubmit = (e) => { e.preventDefault(); done(input.value.trim()); };
    box.prepend(form);
    box.scrollTop = 0;
    input.focus();
  });
}

async function addToPlaylist(id) {
  const name = await askName(store.get('saved').map(x => x.name));
  if (!name) return;
  const saved = store.get('saved');
  let target = saved.find(x => x.name === name);
  if (!target) saved.unshift(target = { name, ids: [] });
  if (!target.ids.includes(id)) target.ids.push(id);
  store.set('saved', saved);
  renderLibrary(document.getElementById('qlib'));
}

function makeRow(id) {
  const row = document.createElement('div');
  row.className = 'qrow';
  row.dataset.title = '';
  row.innerHTML = '<span class="qgrip">☰</span><span class="qnum"></span>' +
    '<img alt="" loading="lazy"><span class="qtitle">Loading...</span>' +
    '<button type="button" class="qx qadd" aria-label="Add to playlist">＋</button>' +
    '<button type="button" class="qx" aria-label="Remove">✕</button>';
  row.querySelector('img').src = 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg';
  row.addEventListener('click', (e) => {
    if (e.target.closest('.qgrip')) return;
    const i = rows.indexOf(row);
    if (e.target.closest('.qadd')) { e.stopPropagation(); addToPlaylist(id); return; }
    if (e.target.closest('.qx')) { e.stopPropagation(); removeAt(i); return; }
    errStreak = 0;
    go(i);
  });
  getTitle(id).then(name => {
    row.querySelector('.qtitle').textContent = name || id;
    row.dataset.title = (name || id).toLowerCase();
    filterRows();
  });
  return row;
}

function renderLibrary(box) {
  box.textContent = '';
  const save = document.createElement('button');
  save.id = 'qsave';
  save.type = 'button';
  save.textContent = '+ Save this queue';
  save.onclick = async () => {
    const name = await askName();
    if (!name) return;
    const others = store.get('saved').filter(x => x.name !== name);
    store.set('saved', [{ name, ids: queue }, ...others]);
    renderLibrary(box);
  };
  box.append(save);

  const section = (label, items, href, text) => {
    if (!items.length) return;
    const d = document.createElement('details');
    const s = document.createElement('summary');
    s.textContent = label;
    d.append(s);
    items.forEach(x => {
      const a = document.createElement('a');
      let keep = '';
      ['notify', 'toast'].forEach(k => {
        if (params.has(k)) keep += '&' + k + '=' + encodeURIComponent(params.get(k));
      });
      a.href = href(x) + keep;
      a.textContent = text(x);
      d.append(a);
    });
    box.append(d);
  };
  section('Saved playlists', store.get('saved'),
    x => '?v=' + x.ids[0] + '&saved=' + encodeURIComponent(x.name), x => x.name);
  section('Recently played', store.get('recent').filter(x => Date.now() - x.at < MONTH),
    x => '?v=' + x.id, x => x.title || x.id);
  const privacy = document.createElement('a');
  privacy.href = 'privacy.html';
  privacy.target = '_blank';
  privacy.textContent = 'Privacy';
  box.append(privacy);
}


function refreshLibrary() {
  const box = document.getElementById('qlib');
  if (!box || box.querySelector('form')) return; 

  const opened = [...box.querySelectorAll('details[open] summary')].map(s => s.textContent);
  renderLibrary(box);
  box.querySelectorAll('details').forEach(d => {
    d.open = opened.includes(d.querySelector('summary').textContent);
  });
}

function buildPanel() {
  const root = document.getElementById('queue');
  const listEl = document.getElementById('qlist');
  const search = document.getElementById('qsearch');
  const lib = document.createElement('div');
  lib.id = 'qlib';
  search.before(lib);
  let timer, sortable;

  queue.forEach(id => { const r = makeRow(id); rows.push(r); listEl.append(r); });

  const open = () => {
    clearTimeout(timer);
    if (root.classList.contains('open')) return;
    renderLibrary(lib);
    if (!sortable && window.Sortable) {
      sortable = Sortable.create(listEl, {
        handle: '.qgrip',
        animation: 150,
        onStart: () => { dragging = true; },
        onEnd: (e) => { dragging = false; move(e.oldIndex, e.newIndex); }
      });
    }
    root.classList.add('open');
  };
  const close = () => { root.classList.remove('open'); search.blur(); };

  const tab = document.getElementById('qtab');
  tab.addEventListener('mouseenter', open);
  root.addEventListener('mouseenter', () => clearTimeout(timer));
  root.addEventListener('mouseleave', () => {
    timer = setTimeout(() => {
      if (!dragging && document.activeElement.tagName !== 'INPUT') close();
    }, 400);
  });
  tab.addEventListener('click', () => {
    const touch = !matchMedia('(hover: hover)').matches;
    if (touch && root.classList.contains('open')) close();
    else open();
  });
  document.addEventListener('keydown', k => { if (k.key === 'Escape') close(); });
  search.addEventListener('input', filterRows);

  root.style.display = 'flex';
  renumber();
}


const ach = document.createElement('div');
ach.id = 'ach';
document.body.append(ach);
let smooth = 0, buffered = false;
const awards = {
  1: 'One whole video. Incredible.',
  10: 'Survived 10 videos without buffering',
  25: '25 videos. The infrastructure is confused.',
  50: '50 videos. Please go outside.'
};
let titledId = '';
function onExtraState(state) {
  if (state === 1) {
    const d = player.getVideoData();
    const others = store.get('recent').filter(x => x.id !== d.video_id && Date.now() - x.at < MONTH);
    store.set('recent', [{ id: d.video_id, title: d.title, at: Date.now() }, ...others].slice(0, 20));
    refreshLibrary();
  }
  if (state === 3 && player.getCurrentTime() > 3) { buffered = true; smooth = 0; }
  if (state === 0) {
    if (!buffered && awards[++smooth]) {
      ach.textContent = '🏆 ' + awards[smooth];
      ach.style.display = 'block';
      setTimeout(() => ach.style.display = 'none', 6000);
    }
    buffered = false;
  }
}




(function notifications() {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.style.cssText = 'align-self:center;flex:none;background:none;border:0;color:#2dd4bf;font:12px system-ui;cursor:pointer;padding:4px';
  document.body.append(btn);

  if (params.get('notify') !== '1') { btn.textContent = 'Notifications: notify=1 is missing from the address'; return; }
  if (!('Notification' in window)) { btn.textContent = 'Notifications: not supported in this browser'; return; }
  const label = () => {
    if (Notification.permission === 'granted') { btn.remove(); return; }
    btn.textContent = Notification.permission === 'denied'
      ? 'Notifications blocked in browser settings'
      : 'Click to allow notifications';
  };
  label();
  btn.onclick = async () => { await Notification.requestPermission(); label(); };

  function notify(title, body, image) {
    console.log('[notify]', title, Notification.permission);
    if (Notification.permission !== 'granted') return;
    try {
      const n = new Notification(title, { body, icon: image || 'icon-128.png', silent: true });
      n.onerror = () => console.warn('[notify] browser could not show it');
    } catch (e) { console.warn('[notify]', e); }
  }

  let lastId = '';
  const originalState = onExtraState;
  onExtraState = function (state) {
    const before = ach.textContent;
    originalState(state);
    if (ach.textContent !== before) notify('Achievement unlocked', ach.textContent);
    if (state !== 1) return;
    const d = player.getVideoData();
    if (d.video_id !== titledId) {
      titledId = d.video_id;
      document.title = titles[Math.floor(Math.random() * titles.length)];
    }
    if (d.video_id === lastId) return;
    lastId = d.video_id;
    notify(d.title, d.author, 'https://i.ytimg.com/vi/' + d.video_id + '/mqdefault.jpg');
  };
})();

(function remoteQueue() {
  const tell = (msg) => window.postMessage(msg, location.origin);

  const previous = onExtraState;
  onExtraState = function (state) {
    previous(state);
    if (state === 1) tell({ type: 'ytabf:playing' });
  };

  function toast(text) {
    ach.textContent = text;
    ach.style.display = 'block';
    setTimeout(() => ach.style.display = 'none', 3000);
  }

  function append(ids) {
    const fresh = [...new Set(ids)].filter(id => !queue.includes(id));
    if (!fresh.length) return fresh;
    const first = queue.length;
    fresh.forEach(id => {
      queue.push(id);
      const row = makeRow(id);
      rows.push(row);
      document.getElementById('qlist').append(row);
    });
    renumber();
    if (player.getPlayerState() === YT.PlayerState.ENDED) go(first);
    return fresh;
  }

  async function announce(fresh) {
    if (!fresh.length) { toast('Already in queue'); return; }
    const one = fresh.length === 1;
    const text = one ? 'Added to queue' : 'Added ' + fresh.length + ' songs to queue';
    toast(text);
    if (params.get('notify') !== '1' || !('Notification' in window) ||
        Notification.permission !== 'granted') return;
    const body = (await getTitle(fresh[0])) || fresh[0];
    try {
      new Notification(text, {
        body: one ? body : 'Starting with ' + body,
        icon: 'icon-128.png',
        silent: true
      });
    } catch (e) { console.warn('[notify]', e); }
  }


  let chain = Promise.resolve();

  window.addEventListener('message', (e) => {
    if (e.source !== window || e.origin !== location.origin) return;
    const { type, videoId: id, list, nonce } = e.data || {};
    if (type !== 'ytabf:add' || !/^[\w-]{11}$/.test(id) || !rows.length) return;
    const added = !!list || !queue.includes(id);
    tell({ type: 'ytabf:added', nonce, added });

    chain = chain.then(async () => {
      let ids = [id];
      if (list) {
        try {
          const all = await fetchYtPlaylistIds(list, id);
          ids = all.includes(id) ? all : [id, ...all];
        } catch (_) {
          toast('Could not load the list, adding one song');
        }
      }
      await announce(append(ids));
    }).catch(err => console.warn('[queue]', err));
  });
})();