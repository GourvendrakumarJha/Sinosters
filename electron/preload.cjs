const { contextBridge } = require('electron');
contextBridge.exposeInMainWorld('sinostersDesktop', {
  platform: process.platform,
  versions: { electron: process.versions.electron, chrome: process.versions.chrome },
});
