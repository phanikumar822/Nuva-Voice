const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("nuvaAura", {
  onState: (fn) => ipcRenderer.on("aura:state", (_, payload) => fn(payload)),
});
