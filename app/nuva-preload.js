const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("pilot", {
  level: (fn) => ipcRenderer.on("nuva:level", (_, level) => fn(level)),
  transcript: (fn) => ipcRenderer.on("nuva:transcript", (_, text) => fn(text)),
  send: (op, data) => ipcRenderer.invoke("nuva:action", op, data),
  watch: (fn) => ipcRenderer.on("nuva:event", (_, data) => fn(data)),
});
