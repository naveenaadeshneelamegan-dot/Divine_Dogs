const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('native', {
  setIgnore: v => ipcRenderer.send('ignore', v),
  quit: () => ipcRenderer.send('quit'),
  onToggleSleep: cb => ipcRenderer.on('toggle-sleep', () => cb())
});
