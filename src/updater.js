// In-app updates from GitHub Releases (electron-updater).
// The installed app checks for a newer release on start and every 4 hours, downloads it in the
// background and installs it when the person chooses "Restart and update" (or on the next quit).
'use strict';
const { app, ipcMain, Notification } = require('electron');

const CHECK_EVERY_MS = 4 * 60 * 60 * 1000;
let state = { status: 'idle', version: app.getVersion(), latest: null, percent: 0, notes: '', error: '', checkedAt: null, packaged: app.isPackaged };
let updater = null, getWin = () => null, beforeQuit = () => {};

function send() {
  const w = getWin();
  if (w && !w.isDestroyed()) w.webContents.send('tj:update-status', state);
}
function set(patch) { state = Object.assign({}, state, patch); send(); }
function notesText(info) {
  const n = info && info.releaseNotes;
  if (!n) return '';
  if (Array.isArray(n)) return n.map(x => x.note || '').join('\n\n');
  return String(n);
}

function init(opts) {
  getWin = opts.getWin; beforeQuit = opts.beforeQuit || beforeQuit;
  ipcMain.handle('tj:update-state', () => state);
  ipcMain.handle('tj:update-check', () => check(true));
  ipcMain.handle('tj:update-install', () => install());
  if (!app.isPackaged) { set({ status: 'dev' }); return; }   // updates only apply to the installed app
  try { updater = require('electron-updater').autoUpdater; } catch (e) { set({ status: 'error', error: 'Updater is not available in this build.' }); return; }
  updater.autoDownload = true;
  updater.autoInstallOnAppQuit = true;
  updater.allowPrerelease = false;
  updater.on('checking-for-update', () => set({ status: 'checking', error: '' }));
  updater.on('update-not-available', () => set({ status: 'current', latest: state.version, checkedAt: Date.now() }));
  updater.on('update-available', info => set({ status: 'downloading', latest: info.version, notes: notesText(info), percent: 0, checkedAt: Date.now() }));
  updater.on('download-progress', p => set({ status: 'downloading', percent: Math.round(p.percent || 0) }));
  updater.on('update-downloaded', info => {
    set({ status: 'ready', latest: info.version, notes: notesText(info) || state.notes, percent: 100 });
    try {
      if (Notification.isSupported()) new Notification({ title: 'Traders Journal update ready', body: `Version ${info.version} is downloaded. Restart the app to install it.` }).show();
    } catch (e) { /* ignore */ }
  });
  updater.on('error', err => set({ status: 'error', error: String((err && err.message) || err).split('\n')[0].slice(0, 300), checkedAt: Date.now() }));
  setTimeout(() => check(false), 8000);
  setInterval(() => check(false), CHECK_EVERY_MS);
}

async function check(manual) {
  if (!updater) return state;
  if (state.status === 'downloading' || state.status === 'ready') return state;
  try { await updater.checkForUpdates(); } catch (e) { set({ status: 'error', error: String(e.message || e).slice(0, 300) }); }
  return state;
}

function install() {
  if (!updater || state.status !== 'ready') return false;
  beforeQuit();
  setImmediate(() => updater.quitAndInstall(false, true));
  return true;
}

module.exports = { init };
