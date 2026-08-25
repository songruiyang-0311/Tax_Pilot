'use strict';

function createWindowOptions({ iconPath, smokeTest = false }) {
  return {
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    show: !smokeTest,
    autoHideMenuBar: true,
    backgroundColor: '#f4f7f5',
    icon: iconPath,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  };
}

module.exports = { createWindowOptions };
