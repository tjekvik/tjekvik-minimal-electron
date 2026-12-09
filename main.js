// Minimal Electron kiosk: shows the URL from config.json and sends the serial
// as an X-TJEKVIK-SERIAL header on every HTTP request the window makes.
const path = require('node:path');
const { app, BrowserWindow, Menu, screen, session } = require('electron');

const config = require('./config.json');

// The serial: the KIOSK_SERIAL_NUMBER environment variable when set, otherwise config.json.
const serial = (process.env.KIOSK_SERIAL_NUMBER ?? '').trim() || String(config.serial ?? '').trim();
const startUrl = config.url;

// The packaged app (the AppImage) and `--kiosk` open full screen and locked down.
// `npm start` opens a normal window with DevTools.
const fullScreen = app.isPackaged || process.argv.includes('--kiosk');
const lockedDown = fullScreen;

// Kiosk screen size, fixed.
const size = { width: 1280, height: 1024 };

// In a window on a smaller screen (a laptop), the page keeps the kiosk size and is shown scaled down.
// `chrome` is room for the window's title bar.
function windowZoom(workArea, chrome = 40) {
  const z = Math.min(1, workArea.width / size.width, (workArea.height - chrome) / size.height);
  return z > 0 ? Math.floor(z * 100) / 100 : 1;
}

// Locked down: no key with Ctrl, Alt or Meta, no function key, no browser back/refresh key.
function blockedInput(input) {
  if (!lockedDown || (input.type !== 'keyDown' && input.type !== 'rawKeyDown')) return false;
  if (input.control || input.alt || input.meta) return true;
  return /^F\d{1,2}$/.test(input.key) || input.key === 'BrowserBack' || input.key === 'BrowserRefresh';
}

app.whenReady().then(() => {
  if (lockedDown) Menu.setApplicationMenu(null);
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(!lockedDown));
  session.defaultSession.setPermissionCheckHandler(() => !lockedDown);

  // The header goes on every request.
  session.defaultSession.webRequest.onBeforeSendHeaders((details, callback) => {
    details.requestHeaders['X-TJEKVIK-SERIAL'] = serial;
    callback({ requestHeaders: details.requestHeaders });
  });

  const zoom = fullScreen ? 1 : windowZoom(screen.getPrimaryDisplay().workAreaSize);
  const win = new BrowserWindow({
    width: Math.round(size.width * zoom),
    height: Math.round(size.height * zoom),
    useContentSize: true,
    resizable: !fullScreen,
    kiosk: fullScreen,
    autoHideMenuBar: true,
    backgroundColor: '#ffffff',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      devTools: !lockedDown,
    },
  });

  const wc = win.webContents;
  wc.setVisualZoomLevelLimits(1, 1).catch(() => {});
  if (zoom !== 1) wc.on('did-finish-load', () => wc.setZoomFactor(zoom));
  wc.setWindowOpenHandler(() => ({ action: 'deny' }));
  wc.on('before-input-event', (e, input) => {
    if (blockedInput(input)) e.preventDefault();
  });

  // When a page can't load, show a message with a button back to the start page.
  // -3 (ERR_ABORTED) is a navigation that was replaced by another one, not a failure.
  wc.on('did-fail-load', (_e, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3) return;
    console.log(`[app] Cannot load ${validatedURL}: ${errorDescription} (${errorCode})`);
    win.loadFile(path.join(__dirname, 'error.html'), {
      query: { url: validatedURL, error: errorDescription, start: startUrl },
    });
  });

  console.log(
    `[app] Starting: ${startUrl}, serial ${serial || '(none)'}, ${size.width}×${size.height}` +
      `${zoom !== 1 ? ` shown at ${Math.round(zoom * 100)}%` : ''}${lockedDown ? ', kiosk mode' : ''}`,
  );
  win.loadURL(startUrl);
});

app.on('window-all-closed', () => app.quit());
