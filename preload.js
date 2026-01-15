const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  loadData: () => ipcRenderer.invoke('load-data'),
  saveData: (data) => ipcRenderer.invoke('save-data', data),
  saveCountdown: (countdownData) => ipcRenderer.invoke('save-countdown', countdownData),
  deleteCountdown: (index) => ipcRenderer.invoke('delete-countdown', index)
});
