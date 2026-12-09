# tjekvik-minimal-electron

A minimal Electron kiosk app. It shows the web page from `config.json` and adds an
`X-TJEKVIK-SERIAL` HTTP header to every request it makes.

## What you need

- **Node.js 24** or newer (with npm). If you use nvm: `nvm use` (the version is in `.nvmrc`).
- macOS, Linux or Windows to run it locally.
- An internet connection the first time, for `npm install` (it downloads Electron).

## Configuration

`config.json`:

```json
{
  "url": "https://google.com",
  "serial": "36077411457"
}
```

| Key      | What it does                                                           |
| -------- | ---------------------------------------------------------------------- |
| `url`    | The page the app opens.                                                |
| `serial` | The value of the `X-TJEKVIK-SERIAL` header, unless the environment variable below is set. |

The **environment variable `KIOSK_SERIAL_NUMBER`** takes precedence over `serial` in the config file.
If it is not set (or empty), the value from `config.json` is used.

`config.json` is built into the app. To change it, edit it and build and deploy again.

## Run it locally

```sh
npm install
npm start
```

This opens a normal window at the kiosk size, 1280×1024. On a smaller screen the page keeps that
size and is shown scaled down to fit. DevTools are available.

Options:

```sh
KIOSK_SERIAL_NUMBER=12345 npm start   # use another serial than config.json
npm run start:kiosk                   # full screen and locked down, as when packaged
```

To leave kiosk mode locally, quit the app from a terminal (Ctrl+C where you ran it), since the
keyboard shortcuts are blocked.

## Build for the kiosk

```sh
npm install
npm run dist
```

This makes a Linux x64 AppImage and packs it as
`release/tjekvik-minimal-electron-<version>-x86_64.AppImage.tar.gz`.
The version comes from `package.json`.

## How it behaves

- **Packaged (or `npm run start:kiosk`):** full screen kiosk mode, no menu, no DevTools, every key
  with Ctrl, Alt or Meta and every function key is blocked, and browser permissions (camera,
  microphone, notifications …) are refused.
- **Header:** `X-TJEKVIK-SERIAL: <serial>` is added to every HTTP request from the window, to any
  host.
- **Navigation:** links and forms in the page work as in a browser. Pop-ups and new windows are
  blocked.
- **When a page cannot be loaded** (no network, site down): a message is shown with a
  **Reload** button that goes back to the start page from `config.json`.

## Files

| File              | What it is                                             |
| ----------------- | ------------------------------------------------------ |
| `main.js`         | The whole app (Electron main process).                 |
| `config.json`     | The URL and the default serial.                        |
| `error.html`      | The "page cannot be loaded" screen.                    |
| `package-tar.mjs` | Packs the built AppImage as `.tar.gz`.                 |
