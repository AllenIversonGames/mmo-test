const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let launcherWin = null;
let gameWin = null;

function createLauncher() {
  launcherWin = new BrowserWindow({
    width: 520,
    height: 340,
    resizable: false,
    center: true,
    frame: false,
    backgroundColor: '#120e0a',
    title: 'Adventures of Questing',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  launcherWin.loadFile(path.join(__dirname, 'launcher.html'));
  launcherWin.on('closed', () => {
    launcherWin = null;
  });
}

function createGameWindow() {
  if (gameWin) {
    gameWin.focus();
    return;
  }
  gameWin = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    center: true,
    autoHideMenuBar: true,
    backgroundColor: '#120e0a',
    title: 'Adventures of Questing — Valenreach',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  gameWin.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  gameWin.on('closed', () => {
    gameWin = null;
  });

  if (launcherWin) {
    launcherWin.close();
  }
}

ipcMain.handle('aoq:launch', () => {
  createGameWindow();
});

ipcMain.handle('aoq:quit', () => {
  app.quit();
});

app.whenReady().then(() => {
  createLauncher();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createLauncher();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
