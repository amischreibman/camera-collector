import './player.js';

// ---------------------------------------------------------------------------
// Layouts: CSS grid template + list of slot areas
// ---------------------------------------------------------------------------

const LAYOUTS = {
  '1': { label: '1', cols: 1, rows: 1, areas: [[1, 1, 1, 1]] },
  '1x2': { label: '2', cols: 2, rows: 1, areas: [[1, 1, 1, 1], [1, 2, 1, 1]] },
  '2x2': { label: '4', cols: 2, rows: 2, areas: grid(2, 2) },
  '1+3': {
    label: '1+3', cols: 3, rows: 3,
    areas: [[1, 1, 2, 3], [3, 1, 1, 1], [3, 2, 1, 1], [3, 3, 1, 1]],
  },
  '1+5': {
    label: '1+5', cols: 3, rows: 3,
    areas: [[1, 1, 2, 2], [1, 3, 1, 1], [2, 3, 1, 1], [3, 1, 1, 1], [3, 2, 1, 1], [3, 3, 1, 1]],
  },
  '2x3': { label: '6', cols: 3, rows: 2, areas: grid(2, 3) },
  '3x3': { label: '9', cols: 3, rows: 3, areas: grid(3, 3) },
  // Portrait layouts for a vertical (rotated) monitor
  'v2': { label: '2 לאורך', vertical: true, cols: 1, rows: 2, areas: grid(2, 1) },
  'v3': { label: '3 לאורך', vertical: true, cols: 1, rows: 3, areas: grid(3, 1) },
  'v1+2': {
    label: '1+2 לאורך', vertical: true, cols: 2, rows: 3,
    areas: [[1, 1, 2, 2], [3, 1, 1, 1], [3, 2, 1, 1]],
  },
  'v1+4': {
    label: '1+4 לאורך', vertical: true, cols: 2, rows: 4,
    areas: [[1, 1, 2, 2], [3, 1, 1, 1], [3, 2, 1, 1], [4, 1, 1, 1], [4, 2, 1, 1]],
  },
  'v4': { label: '4 לאורך', vertical: true, cols: 1, rows: 4, areas: grid(4, 1) },
  'v2x3': { label: '6 לאורך', vertical: true, cols: 2, rows: 3, areas: grid(3, 2) },
};

// Areas are [row, col, rowSpan, colSpan]
function grid(rows, cols) {
  const areas = [];
  for (let r = 1; r <= rows; r++) for (let c = 1; c <= cols; c++) areas.push([r, c, 1, 1]);
  return areas;
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

const state = {
  port: 11984,
  config: { cameras: [], layout: '2x2', slots: [] },
  maximized: null, // slot index shown alone in high quality
};

const $ = (sel) => document.querySelector(sel);

function camById(id) {
  return state.config.cameras.find((c) => c.id === id);
}

function streamUrl(name) {
  return `ws://127.0.0.1:${state.port}/api/ws?src=${encodeURIComponent(name)}`;
}

function saveView() {
  window.api.saveView({ layout: state.config.layout, slots: state.config.slots });
}

function showError(message) {
  const el = $('#error');
  el.hidden = !message;
  el.textContent = message || '';
}

// ---------------------------------------------------------------------------
// Toolbar
// ---------------------------------------------------------------------------

function renderToolbar() {
  const box = $('#layouts');
  box.innerHTML = '';
  let wasVertical = false;
  for (const [key, layout] of Object.entries(LAYOUTS)) {
    if (layout.vertical && !wasVertical) {
      // Visual separator before the portrait layouts
      const sep = document.createElement('span');
      sep.className = 'layout-sep';
      sep.title = 'תצוגות למסך לאורך';
      box.appendChild(sep);
    }
    wasVertical = Boolean(layout.vertical);
    const btn = document.createElement('button');
    btn.className = 'layout-btn' + (key === state.config.layout ? ' active' : '');
    btn.title = `תצוגה: ${layout.label}`;
    btn.appendChild(layoutIcon(layout));
    btn.addEventListener('click', () => {
      state.config.layout = key;
      state.maximized = null;
      saveView();
      renderToolbar();
      renderGrid();
    });
    box.appendChild(btn);
  }
}

// Small preview of the layout shape
function layoutIcon(layout) {
  const icon = document.createElement('span');
  icon.className = layout.vertical ? 'layout-icon vertical' : 'layout-icon';
  icon.style.gridTemplateColumns = `repeat(${layout.cols}, 1fr)`;
  icon.style.gridTemplateRows = `repeat(${layout.rows}, 1fr)`;
  for (const [r, c, rs, cs] of layout.areas) {
    const cell = document.createElement('i');
    cell.style.gridArea = `${r} / ${c} / span ${rs} / span ${cs}`;
    icon.appendChild(cell);
  }
  return icon;
}

$('#btn-fullscreen').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen();
});

// ---------------------------------------------------------------------------
// Grid of tiles
// ---------------------------------------------------------------------------

function renderGrid() {
  const gridEl = $('#grid');
  gridEl.innerHTML = '';
  const layout = LAYOUTS[state.config.layout] || LAYOUTS['2x2'];

  // Fill empty slots with cameras in order the first time
  const slots = state.config.slots;
  const cams = state.config.cameras;
  for (let i = 0; i < layout.areas.length; i++) {
    if (slots[i] === undefined) slots[i] = cams[i] ? cams[i].id : null;
  }

  if (state.maximized !== null) {
    gridEl.style.gridTemplateColumns = '1fr';
    gridEl.style.gridTemplateRows = '1fr';
    gridEl.appendChild(createTile(state.maximized, [1, 1, 1, 1], true));
    return;
  }

  gridEl.style.gridTemplateColumns = `repeat(${layout.cols}, 1fr)`;
  gridEl.style.gridTemplateRows = `repeat(${layout.rows}, 1fr)`;
  layout.areas.forEach((area, i) => gridEl.appendChild(createTile(i, area, false)));
}

function createTile(slotIndex, [r, c, rs, cs], hd) {
  const tile = document.createElement('div');
  tile.className = 'tile';
  tile.style.gridArea = `${r} / ${c} / span ${rs} / span ${cs}`;
  tile.dataset.slot = slotIndex;

  const cam = camById(state.config.slots[slotIndex]);

  // Video
  if (cam) {
    const player = document.createElement('cam-player');
    player.src = streamUrl(hd ? `${cam.id}_hd` : cam.id);
    tile.appendChild(player);
  } else {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = state.config.cameras.length ? 'בחר מצלמה' : 'אין מצלמות. לחץ על "הגדרות מצלמות"';
    tile.appendChild(empty);
  }

  // Camera name, shown while the mouse is not over the tile
  if (cam) {
    const name = document.createElement('div');
    name.className = 'tile-name';
    name.textContent = cam.name || cam.id;
    tile.appendChild(name);
  }

  // Status line
  const status = document.createElement('div');
  status.className = 'tile-status';
  if (cam) status.textContent = 'מתחבר…';
  tile.appendChild(status);
  tile.addEventListener('cam-status', (ev) => {
    const { state: s, message } = ev.detail;
    status.textContent = s === 'loading' ? 'מתחבר…' : s === 'error' ? `אין חיבור למצלמה (${message})` : '';
    status.classList.toggle('is-error', s === 'error');
  });

  // Top bar: camera picker + maximize
  const bar = document.createElement('div');
  bar.className = 'tile-bar';
  const select = document.createElement('select');
  select.innerHTML = '<option value="">— ללא —</option>' +
    state.config.cameras.map((c) => `<option value="${c.id}">${escapeHtml(c.name || c.id)}</option>`).join('');
  select.value = cam ? cam.id : '';
  select.addEventListener('change', () => {
    state.config.slots[slotIndex] = select.value || null;
    saveView();
    renderGrid();
  });
  bar.appendChild(select);

  const maxBtn = document.createElement('button');
  maxBtn.textContent = hd ? '⤡' : '⤢';
  maxBtn.title = hd ? 'חזרה לתצוגה' : 'הגדל (איכות גבוהה)';
  maxBtn.addEventListener('click', () => toggleMaximize(slotIndex));
  bar.appendChild(maxBtn);
  tile.appendChild(bar);

  tile.addEventListener('dblclick', (ev) => {
    if (ev.target.closest('.tile-bar, .ptz')) return;
    toggleMaximize(slotIndex);
  });

  // Drag a tile onto another to swap them
  if (!hd) {
    tile.draggable = true;
    tile.addEventListener('dragstart', (ev) => ev.dataTransfer.setData('text/slot', String(slotIndex)));
    tile.addEventListener('dragover', (ev) => ev.preventDefault());
    tile.addEventListener('drop', (ev) => {
      ev.preventDefault();
      const from = Number(ev.dataTransfer.getData('text/slot'));
      if (Number.isNaN(from) || from === slotIndex) return;
      const slots = state.config.slots;
      [slots[from], slots[slotIndex]] = [slots[slotIndex], slots[from]];
      saveView();
      renderGrid();
    });
  }

  if (cam && cam.ptz) tile.appendChild(createPtz(cam, hd, status));
  return tile;
}

function toggleMaximize(slotIndex) {
  state.maximized = state.maximized === null ? slotIndex : null;
  renderGrid();
}

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && state.maximized !== null && !$('dialog[open]')) {
    state.maximized = null;
    renderGrid();
  }
});

// ---------------------------------------------------------------------------
// PTZ arrows (Xiaomi). Click = one step, hold = keep moving.
// ---------------------------------------------------------------------------

function createPtz(cam, hd, statusEl) {
  const box = document.createElement('div');
  box.className = 'ptz';
  const arrows = { up: '▲', left: '◀', right: '▶', down: '▼' };
  for (const [direction, symbol] of Object.entries(arrows)) {
    const btn = document.createElement('button');
    btn.className = `ptz-${direction}`;
    btn.textContent = symbol;
    let timer = null;
    let busy = false;
    const step = async () => {
      if (busy) return;
      busy = true;
      try {
        await window.api.ptz({ cameraId: cam.id, direction, playingHd: hd });
      } catch (err) {
        statusEl.textContent = `הזזה נכשלה: ${cleanError(err)}`;
        statusEl.classList.add('is-error');
        stop();
      } finally {
        busy = false;
      }
    };
    const stop = () => {
      clearInterval(timer);
      timer = null;
    };
    btn.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      step();
      stop();
      timer = setInterval(step, 350);
    });
    btn.addEventListener('pointerup', stop);
    btn.addEventListener('pointerleave', stop);
    box.appendChild(btn);
  }
  return box;
}

function cleanError(err) {
  return String(err && err.message ? err.message : err).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

// ---------------------------------------------------------------------------
// Settings dialog
// ---------------------------------------------------------------------------

const TYPE_LABELS = {
  reolink: 'ריולינק',
  'reolink-battery': 'ריולינק סוללה',
  xiaomi: 'שיומי',
  rtsp: 'RTSP',
  remote: 'אתר מרוחק',
};

// Field definitions per camera type: [key, label, input type, extra]
const FIELDS = {
  reolink: [
    ['name', 'שם', 'text'],
    ['host', 'כתובת ה-NVR / המצלמה (IP או שם)', 'text', { ltr: true, placeholder: '192.168.1.50' }],
    ['port', 'פורט RTSP', 'number', { placeholder: '554' }],
    ['channel', 'ערוץ ב-NVR (מספר אחד, הערוץ הראשון הוא 1). למצלמה בודדת: 1', 'number', { placeholder: '1' }],
    ['username', 'שם משתמש', 'text', { ltr: true, placeholder: 'admin' }],
    ['password', 'סיסמה', 'password', { ltr: true }],
    ['pathPrefix', 'תחילית נתיב (מתקדם)', 'text', { ltr: true, placeholder: 'h264Preview' }],
  ],
  'reolink-battery': [
    ['name', 'שם', 'text'],
    ['uid', 'UID של המצלמה (באפליקציית Reolink: Device Info)', 'text', { ltr: true, placeholder: '9527000XXXXXXXXX' }],
    ['host', 'כתובת IP (רק אם אין UID)', 'text', { ltr: true, placeholder: '192.168.1.70' }],
    ['username', 'שם משתמש', 'text', { ltr: true, placeholder: 'admin' }],
    ['password', 'סיסמה של המצלמה', 'password', { ltr: true }],
  ],
  xiaomi: [
    ['name', 'שם', 'text'],
    ['url', 'כתובת המצלמה (ממלא אוטומטית בבחירה מהחשבון)', 'text', { ltr: true }],
    ['remote', 'המצלמה נמצאת ברשת אחרת (בית אחר)', 'checkbox'],
    ['lens', 'עדשה', 'select', { options: [['1', 'עדשה 1 (עליונה / ראשית)'], ['2', 'עדשה 2 (תחתונה)']] }],
    ['ptz', 'הצג חיצי הזזה (PTZ)', 'checkbox'],
    ['ptzSwapPan', 'הפוך ימין/שמאל', 'checkbox'],
    ['ptzSwapTilt', 'הפוך למעלה/למטה', 'checkbox'],
  ],
  rtsp: [
    ['name', 'שם', 'text'],
    ['url', 'כתובת RTSP (איכות נמוכה / ראשית)', 'text', { ltr: true, placeholder: 'rtsp://user:pass@192.168.1.60:554/...' }],
    ['urlHd', 'כתובת RTSP באיכות גבוהה (לא חובה)', 'text', { ltr: true }],
  ],
  remote: [
    ['name', 'שם', 'text'],
    ['server', 'כתובת go2rtc באתר המרוחק', 'text', { ltr: true, placeholder: 'http://100.64.0.10:1984' }],
    ['stream', 'שם הזרם באתר המרוחק', 'text', { ltr: true }],
    ['streamHd', 'שם הזרם באיכות גבוהה (לא חובה)', 'text', { ltr: true }],
    ['rtspPort', 'פורט RTSP של האתר המרוחק', 'number', { placeholder: '8554' }],
    ['username', 'שם משתמש (אם הוגדר)', 'text', { ltr: true }],
    ['password', 'סיסמה (אם הוגדרה)', 'password', { ltr: true }],
    ['ptz', 'מצלמת שיומי עם הזזה (PTZ)', 'checkbox'],
    ['ptzSwapPan', 'הפוך ימין/שמאל', 'checkbox'],
    ['ptzSwapTilt', 'הפוך למעלה/למטה', 'checkbox'],
  ],
};

let draft = []; // cameras being edited
let selectedId = null;

function newId() {
  return 'cam' + Math.random().toString(36).slice(2, 8);
}

function openSettings() {
  draft = JSON.parse(JSON.stringify(state.config.cameras));
  selectedId = draft[0] ? draft[0].id : null;
  $('#save-status').textContent = '';
  renderCamList();
  renderEditor();
  $('#settings').showModal();
}

function renderCamList() {
  const list = $('#cam-list');
  list.innerHTML = '';
  draft.forEach((cam, i) => {
    const li = document.createElement('li');
    li.className = cam.id === selectedId ? 'selected' : '';
    li.innerHTML = `<span class="name">${escapeHtml(cam.name || '(ללא שם)')}</span><span class="type">${TYPE_LABELS[cam.type]}</span>`;
    li.addEventListener('click', () => {
      selectedId = cam.id;
      renderCamList();
      renderEditor();
    });

    const actions = document.createElement('span');
    actions.className = 'actions';
    const mk = (text, title, fn) => {
      const b = document.createElement('button');
      b.textContent = text;
      b.title = title;
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        fn();
      });
      actions.appendChild(b);
    };
    mk('▲', 'העבר למעלה', () => move(i, -1));
    mk('▼', 'העבר למטה', () => move(i, 1));
    mk('🗑', 'מחק', () => {
      if (!confirm(`למחוק את "${cam.name || cam.id}"?`)) return;
      draft.splice(i, 1);
      if (selectedId === cam.id) selectedId = draft[0] ? draft[0].id : null;
      renderCamList();
      renderEditor();
    });
    li.appendChild(actions);
    list.appendChild(li);
  });
}

function move(i, delta) {
  const j = i + delta;
  if (j < 0 || j >= draft.length) return;
  [draft[i], draft[j]] = [draft[j], draft[i]];
  renderCamList();
}

function renderEditor() {
  const box = $('#cam-editor');
  const cam = draft.find((c) => c.id === selectedId);
  if (!cam) {
    box.innerHTML = '<p class="hint">בחר מצלמה מהרשימה או הוסף מצלמה חדשה.</p>';
    return;
  }
  box.innerHTML = `<h3>${TYPE_LABELS[cam.type]}</h3>`;

  if (cam.type === 'xiaomi') {
    const btn = document.createElement('button');
    btn.textContent = 'בחר מצלמה מחשבון שיומי…';
    btn.className = 'primary';
    btn.addEventListener('click', () => openXiaomi(cam));
    box.appendChild(btn);
  }

  if (cam.type === 'reolink') {
    const btn = document.createElement('button');
    btn.textContent = 'טען ערוצים פעילים מה-NVR';
    btn.className = 'primary';
    const status = document.createElement('p');
    status.className = 'hint';
    btn.addEventListener('click', () => loadReolinkChannels(cam, status));
    box.append(btn, status);
  }

  for (const [key, label, type, extra = {}] of FIELDS[cam.type]) {
    const row = document.createElement('label');
    row.className = type === 'checkbox' ? 'field check' : 'field';
    const caption = document.createElement('span');
    caption.textContent = label;

    let input;
    if (type === 'select') {
      input = document.createElement('select');
      input.innerHTML = extra.options.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
      input.value = String(cam[key] || extra.options[0][0]);
    } else {
      input = document.createElement('input');
      input.type = type;
      if (type === 'checkbox') input.checked = Boolean(cam[key]);
      else input.value = cam[key] ?? '';
      if (extra.placeholder) input.placeholder = extra.placeholder;
      if (extra.ltr) input.dir = 'ltr';
    }
    input.addEventListener('input', () => {
      if (type === 'checkbox') cam[key] = input.checked;
      else if (type === 'number') cam[key] = input.value === '' ? undefined : Number(input.value);
      else cam[key] = input.value.trim();
      if (key === 'name') renderCamList();
    });
    if (type === 'checkbox') {
      row.append(input, caption);
    } else {
      row.append(caption, input);
    }
    box.appendChild(row);
  }

  const help = {
    reolink: 'ב-NVR של ריולינק יש להפעיל RTSP: הגדרות ← רשת ← שירותי רשת ← RTSP. כל ערוץ ב-NVR הוא מצלמה נפרדת באפליקציה. ערוץ ריק לא יציג תמונה, לכן כדאי להשתמש בכפתור "טען ערוצים פעילים" אחרי מילוי הכתובת והסיסמה.',
    'reolink-battery': 'למצלמות סוללה של ריולינק (Argus, Altas ועוד) שאין בהן RTSP. המצלמה חייבת להיות באותה רשת כמו המחשב. היא מתעוררת רק כשהמשבצת שלה מוצגת וחוזרת לישון כשלא צופים בה, אבל צפייה ממושכת מרוקנת את הסוללה.',
    xiaomi: 'אם המצלמה בבית אחר, סמן "ברשת אחרת": החיבור יעבור דרך השרתים של שיומי, כמו באפליקציית Mi Home. למצלמה כפולה הוסף שתי מצלמות: עדשה 1 עם הזזה, ועדשה 2 בלי.',
    rtsp: 'לכל מצלמה שתומכת ב-RTSP. בדוק את הכתובת המדויקת במדריך של המצלמה.',
    remote: 'מצלמה שמחוברת ל-go2rtc שרץ באתר אחר (למשל דרך Tailscale). ראה הוראות ב-README.',
  }[cam.type];
  const p = document.createElement('p');
  p.className = 'hint';
  p.textContent = help;
  box.appendChild(p);
}

// Asks the NVR which channels have a camera, points this entry at the first one
// and adds an entry (same NVR and login) for every other connected channel
async function loadReolinkChannels(cam, status) {
  if (!cam.host) {
    status.textContent = 'קודם יש למלא את כתובת ה-NVR, שם המשתמש והסיסמה.';
    return;
  }
  status.textContent = 'בודק ערוצים ב-NVR…';
  try {
    const channels = await window.api.reolinkChannels({
      host: cam.host,
      username: cam.username,
      password: cam.password,
    });
    const online = channels.filter((c) => c.online);
    if (!online.length) {
      status.textContent = 'ה-NVR לא מדווח על אף מצלמה מחוברת.';
      return;
    }
    const sameNvr = (c) => c.type === 'reolink' && c.host === cam.host;
    const used = new Set(draft.filter((c) => sameNvr(c) && c !== cam).map((c) => Number(c.channel)));
    const free = online.filter((c) => !used.has(c.channel));
    let added = 0;
    if (!online.some((c) => c.channel === Number(cam.channel)) && free.length) {
      const first = free.shift();
      cam.channel = first.channel;
      cam.name = first.name || cam.name;
    }
    for (const ch of free) {
      if (ch.channel === Number(cam.channel)) continue;
      const { id, name, channel, ...rest } = cam;
      draft.push({ ...rest, id: newId(), name: ch.name || `ערוץ ${ch.channel}`, channel: ch.channel });
      added += 1;
    }
    renderCamList();
    renderEditor();
    const list = online.map((c) => `${c.channel} (${c.name || 'ללא שם'})`).join(', ');
    const msg = `ערוצים מחוברים: ${list}. נוספו ${added} מצלמות. לחץ "שמור והתחבר מחדש".`;
    const box = $('#cam-editor .hint');
    if (box) box.textContent = msg;
  } catch (err) {
    status.textContent = cleanError(err);
  }
}

document.querySelectorAll('[data-add]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const type = btn.dataset.add;
    const cam = { id: newId(), type, name: '' };
    if (type === 'reolink') Object.assign(cam, { port: 554, channel: 1, username: 'admin' });
    if (type === 'reolink-battery') Object.assign(cam, { username: 'admin' });
    if (type === 'xiaomi') Object.assign(cam, { lens: '1' });
    draft.push(cam);
    selectedId = cam.id;
    renderCamList();
    renderEditor();
  });
});

$('#btn-settings').addEventListener('click', openSettings);
$('#open-log').addEventListener('click', (ev) => {
  ev.preventDefault();
  window.api.openLog();
});

$('#btn-save').addEventListener('click', async () => {
  const status = $('#save-status');
  status.textContent = 'שומר ומתחבר מחדש…';
  const ids = new Set(draft.map((c) => c.id));
  // Cameras that were deleted disappear from the layout
  state.config.slots = state.config.slots.map((id) => (ids.has(id) ? id : null));
  const res = await window.api.saveCameras(draft);
  state.config.cameras = draft;
  saveView();
  showError(res.error ? `שגיאה בהפעלת שרת הווידאו: ${res.error}` : '');
  status.textContent = res.error ? 'נשמר, אבל השרת לא עלה. ראה יומן.' : 'נשמר';
  $('#settings').close();
  renderGrid();
});

// ---------------------------------------------------------------------------
// Xiaomi account login and device picker
// ---------------------------------------------------------------------------

let xiaomiTarget = null;

async function openXiaomi(cam) {
  xiaomiTarget = cam;
  $('#xi-status').textContent = '';
  $('#xi-list').innerHTML = '';
  showXiStep('login');
  await reloadXiaomiUsers();
  $('#xiaomi-dialog').showModal();
}

function showXiStep(step) {
  $('#xi-login').hidden = step !== 'login';
  $('#xi-captcha').hidden = step !== 'captcha';
  $('#xi-verify').hidden = step !== 'verify';
}

async function reloadXiaomiUsers() {
  const users = await window.api.xiaomiUsers();
  $('#xi-users').innerHTML = users.map((u) => `<option value="${escapeHtml(u)}">${escapeHtml(u)}</option>`).join('');
  $('#xi-devices').hidden = users.length === 0;
  if (users.length) $('#xi-status').textContent = 'מחובר לחשבון. בחר אזור שרת וטען מצלמות.';
}

async function xiaomiSubmit(ev) {
  ev.preventDefault();
  const form = Object.fromEntries(new FormData(ev.target));
  $('#xi-status').textContent = 'מתחבר…';
  try {
    const res = await window.api.xiaomiLogin(form);
    if (res.status === 401 && res.data) {
      if (res.data.captcha) {
        $('#xi-captcha-img').src = `data:image/jpeg;base64,${res.data.captcha}`;
        showXiStep('captcha');
        $('#xi-status').textContent = 'הקלד את הקוד שבתמונה.';
      } else {
        $('#xi-verify-label').textContent = `נשלח קוד אל ${res.data.verify_email || res.data.verify_phone}`;
        showXiStep('verify');
        $('#xi-status').textContent = 'הקלד את קוד האימות שקיבלת.';
      }
    } else if (res.status === 200) {
      showXiStep('login');
      ev.target.reset();
      await reloadXiaomiUsers();
    } else {
      $('#xi-status').textContent = `ההתחברות נכשלה: ${typeof res.data === 'string' ? res.data : JSON.stringify(res.data)}`;
    }
  } catch (err) {
    $('#xi-status').textContent = `ההתחברות נכשלה: ${cleanError(err)}`;
  }
}

['#xi-login', '#xi-captcha', '#xi-verify'].forEach((sel) => $(sel).addEventListener('submit', xiaomiSubmit));

$('#xi-devices').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const form = Object.fromEntries(new FormData(ev.target));
  $('#xi-status').textContent = 'טוען מצלמות…';
  $('#xi-list').innerHTML = '';
  try {
    const devices = await window.api.xiaomiDevices(form);
    $('#xi-status').textContent = devices.length ? 'בחר מצלמה:' : 'לא נמצאו מצלמות באזור הזה. נסה אזור שרת אחר.';
    for (const dev of devices) {
      const li = document.createElement('li');
      li.innerHTML = `<b>${escapeHtml(dev.name)}</b> <small dir="ltr">${escapeHtml(dev.info || '')}</small>`;
      li.addEventListener('click', () => {
        xiaomiTarget.url = dev.url;
        if (!xiaomiTarget.name) xiaomiTarget.name = dev.name;
        $('#xiaomi-dialog').close();
        renderCamList();
        renderEditor();
      });
      $('#xi-list').appendChild(li);
    }
  } catch (err) {
    $('#xi-status').textContent = `טעינה נכשלה: ${cleanError(err)}`;
  }
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

async function init() {
  const status = await window.api.status();
  state.port = status.port;
  showError(status.error ? `שגיאה בהפעלת שרת הווידאו: ${status.error}` : '');
  state.config = await window.api.getConfig();
  if (!LAYOUTS[state.config.layout]) state.config.layout = '2x2';
  renderToolbar();
  renderGrid();
  if (!state.config.cameras.length) openSettings();
}

init();
