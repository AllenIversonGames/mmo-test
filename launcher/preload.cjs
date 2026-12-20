const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('aoqLauncher', {
  launch: () => ipcRenderer.invoke('aoq:launch'),
  quit: () => ipcRenderer.invoke('aoq:quit'),
});
