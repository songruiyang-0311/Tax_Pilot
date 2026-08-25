'use strict';

const { app, BrowserWindow, session, shell } = require('electron');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { createWindowOptions } = require('./window-options.cjs');

const smokeTest = process.argv.includes('--smoke-test');
let mainWindow;

function openExternalHttps(url) {
  if (url.startsWith('https://')) void shell.openExternal(url);
}

function createWindow() {
  const entryPath = join(__dirname, 'web', 'index.html');
  const entryUrl = pathToFileURL(entryPath).href;
  mainWindow = new BrowserWindow(createWindowOptions({
    iconPath: join(__dirname, 'assets', 'icon.ico'),
    smokeTest,
  }));

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    openExternalHttps(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url === entryUrl) return;
    event.preventDefault();
    openExternalHttps(url);
  });
  mainWindow.webContents.once('did-fail-load', (_event, code, description) => {
    console.error(`TaxPilot failed to load (${code}): ${description}`);
    if (smokeTest) app.exit(2);
  });
  mainWindow.webContents.once('did-finish-load', () => {
    if (smokeTest) setImmediate(() => app.exit(0));
  });
  void mainWindow.loadFile(entryPath);
}

app.setAppUserModelId('com.taxpilot.familyoptimizer.electron');
app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
