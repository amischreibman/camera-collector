'use strict';

const { contextBridge, ipcRenderer } = require('electron');

// The only functions the window can call in the main process
contextBridge.exposeInMainWorld('api', {
  status: () => ipcRenderer.invoke('status'),
  getConfig: () => ipcRenderer.invoke('config:get'),
  saveView: (view) => ipcRenderer.invoke('config:saveView', view),
  saveCameras: (cameras) => ipcRenderer.invoke('config:saveCameras', cameras),
  ptz: (args) => ipcRenderer.invoke('ptz', args),
  xiaomiLogin: (form) => ipcRenderer.invoke('xiaomi:login', form),
  xiaomiUsers: () => ipcRenderer.invoke('xiaomi:users'),
  xiaomiDevices: (args) => ipcRenderer.invoke('xiaomi:devices', args),
  reolinkChannels: (args) => ipcRenderer.invoke('reolink:channels', args),
  openLog: () => ipcRenderer.invoke('openLog'),
  openDataDir: () => ipcRenderer.invoke('openDataDir'),
});
