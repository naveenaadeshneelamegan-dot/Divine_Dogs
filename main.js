const { app, BrowserWindow, globalShortcut, Tray, Menu, screen, ipcMain, shell, nativeImage } = require('electron');
const path = require('path');

app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
let win, tray;
if (!app.requestSingleInstanceLock()) app.quit();

const fit = () => win && win.setBounds(screen.getPrimaryDisplay().workArea);
const top = () => { if (win && win.isVisible()) { win.setAlwaysOnTop(true, 'screen-saver'); win.moveTop(); } };

function createWindow() {
  win = new BrowserWindow({
    ...screen.getPrimaryDisplay().workArea,
    frame: false, transparent: true, backgroundColor: '#00000000', hasShadow: false,
    resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false,
    skipTaskbar: true, alwaysOnTop: true, focusable: true, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false }
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile(path.join(__dirname, 'index.html'));
  win.once('ready-to-show', () => { fit(); win.showInactive(); fit(); });
  win.webContents.on('did-finish-load', fit);
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', e => e.preventDefault());
  setInterval(top, 3000);
}

function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 16, height: 16 });
  tray = new Tray(icon);
  tray.setToolTip('Divine Dogs');
  const build = () => Menu.buildFromTemplate([
    { label: win.isVisible() ? 'Hide the dogs' : 'Show the dogs', click: () => { win.isVisible() ? win.hide() : win.showInactive(); tray.setContextMenu(build()); } },
    { label: 'Sleep / wake the dogs (Ctrl+Alt+S)', click: () => win.webContents.send('toggle-sleep') },
    { label: 'Start with Windows', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: m => app.setLoginItemSettings({ openAtLogin: m.checked }) },
    { label: 'Debug console', click: () => win.webContents.openDevTools({ mode: 'detach' }) },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() }
  ]);
  tray.setContextMenu(build());
  tray.on('click', () => { win.isVisible() ? win.hide() : win.showInactive(); tray.setContextMenu(build()); });
}

app.whenReady().then(() => {
  createWindow();
  createTray();
  globalShortcut.register('CommandOrControl+Alt+S', () => win.webContents.send('toggle-sleep'));
  screen.on('display-metrics-changed', fit);
});
ipcMain.on('ignore', (_e, v) => { if (win) win.setIgnoreMouseEvents(v, v ? { forward: true } : undefined); });
ipcMain.on('quit', () => app.quit());
app.on('second-instance', () => win && win.showInactive());
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => globalShortcut.unregisterAll());
