'use strict';

const { app, BrowserWindow, ipcMain, shell, Menu } = require('electron');
const fs = require('fs');
const path = require('path');
const { Go2rtc } = require('./go2rtc');
const { ptzRequest } = require('./ptz');
const { reolinkChannels } = require('./reolink');
const { Bairelay } = require('./bairelay');

const API_PORT = 11984;
const dataDir = app.getPath('userData');
const configFile = path.join(dataDir, 'config.json');
const logFile = path.join(dataDir, 'go2rtc.log');

const DEFAULT_CONFIG = {
  cameras: [],
  layout: '2x2',
  slots: [],
};

// ---------- settings file (stays on this PC, never in the repository) ----------

function loadConfig() {
  try {
    return { ...DEFAULT_CONFIG, ...JSON.parse(fs.readFileSync(configFile, 'utf8')) };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

function saveConfig(config) {
  fs.mkdirSync(dataDir, { recursive: true });
  const tmp = `${configFile}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(config, null, 2));
  fs.renameSync(tmp, configFile);
}

// ---------- go2rtc ----------

function bundledBinary(name) {
  const file = process.platform === 'win32' ? `${name}.exe` : name;
  // Packaged app: resources/bin, development: <repo>/bin
  const base = app.isPackaged ? process.resourcesPath : path.join(__dirname, '..');
  return path.join(base, 'bin', file);
}

let logStream = null;
function writeLog(text) {
  if (!logStream) logStream = fs.createWriteStream(logFile, { flags: 'w' });
  logStream.write(text);
}

const go2rtc = new Go2rtc({ binary: bundledBinary('go2rtc'), dataDir, port: API_PORT, log: writeLog });
const bairelay = new Bairelay({ binary: bundledBinary('bairelay'), dataDir, log: writeLog });
let go2rtcError = null;

async function startGo2rtc() {
  const { cameras } = loadConfig();
  try {
    // Battery cameras go through bairelay, a failure there must not stop the other cameras
    await bairelay.restart(cameras);
  } catch (err) {
    writeLog(`ERROR (bairelay): ${err.message}\n`);
  }
  try {
    await go2rtc.restart(cameras);
    go2rtcError = null;
  } catch (err) {
    go2rtcError = err.message;
    writeLog(`ERROR: ${err.message}\n`);
  }
}

// ---------- window ----------

let win = null;

function createWindow() {
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1400,
    height: 860,
    backgroundColor: '#111111',
    title: 'Camera Collector',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.on('before-input-event', (_event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') win.setFullScreen(!win.isFullScreen());
    if (input.type === 'keyDown' && input.key === 'F12') win.webContents.toggleDevTools();
  });
}

// ---------- IPC for the renderer ----------

function registerIpc() {
  ipcMain.handle('status', () => ({ port: API_PORT, error: go2rtcError }));

  ipcMain.handle('config:get', () => loadConfig());

  // Saves layout changes only, no reconnect needed
  ipcMain.handle('config:saveView', (_e, view) => {
    const config = loadConfig();
    config.layout = view.layout;
    config.slots = view.slots;
    if (view.sizes) config.sizes = view.sizes;
    saveConfig(config);
  });

  // Saves the camera list and reconnects all cameras
  ipcMain.handle('config:saveCameras', async (_e, cameras) => {
    const config = loadConfig();
    config.cameras = cameras;
    saveConfig(config);
    await startGo2rtc();
    return { error: go2rtcError };
  });

  ipcMain.handle('ptz', async (_e, { cameraId, direction, playingHd }) => {
    const cam = loadConfig().cameras.find((c) => c.id === cameraId);
    if (!cam) throw new Error('Camera not found');
    const { baseUrl, path: apiPath } = ptzRequest(cam, direction, playingHd, `http://127.0.0.1:${API_PORT}`);
    const res = await go2rtc.request('POST', apiPath, null, baseUrl);
    if (res.status !== 200) throw new Error(`${res.status} ${res.body}`.trim());
    return res.body;
  });

  // Xiaomi account login, handled by go2rtc (stores the token in go2rtc-auth.yaml)
  ipcMain.handle('xiaomi:login', async (_e, form) => {
    const body = new URLSearchParams(form).toString();
    const res = await go2rtc.request('POST', '/api/xiaomi', body);
    let data = null;
    try {
      data = JSON.parse(res.body);
    } catch {
      data = res.body;
    }
    return { status: res.status, data };
  });

  ipcMain.handle('xiaomi:users', async () => {
    const res = await go2rtc.request('GET', '/api/xiaomi');
    return res.status === 200 ? JSON.parse(res.body) || [] : [];
  });

  ipcMain.handle('xiaomi:devices', async (_e, { id, region }) => {
    const query = new URLSearchParams({ id, region });
    const res = await go2rtc.request('GET', `/api/xiaomi?${query}`);
    if (res.status === 404) return [];
    if (res.status !== 200) throw new Error(res.body);
    const data = JSON.parse(res.body);
    return data.sources || [];
  });

  // Lists the NVR channels and which of them have a camera connected
  ipcMain.handle('reolink:channels', (_e, args) => reolinkChannels(args));

  ipcMain.handle('openLog', () => shell.openPath(logFile));
  ipcMain.handle('openDataDir', () => shell.openPath(dataDir));
}

// ---------- app lifecycle ----------

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  app.whenReady().then(async () => {
    registerIpc();
    await startGo2rtc();
    createWindow();
  });

  app.on('window-all-closed', () => app.quit());

  let quitting = false;
  app.on('before-quit', (event) => {
    if (quitting) return;
    event.preventDefault();
    quitting = true;
    Promise.allSettled([go2rtc.stop(), bairelay.stop()]).finally(() => app.quit());
  });
}
