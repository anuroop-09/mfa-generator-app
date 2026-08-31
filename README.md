# MFA Code Generator

A browser-based TOTP (Time-based One-Time Password) generator. Upload a JSON file describing your environments and users, and it displays live, auto-refreshing 6-digit MFA codes for each of them — no backend, no build step, just static files.

## Features

- **JSON-driven** — no hardcoded users. Upload a JSON file (drag-and-drop or click to browse) describing your environments and accounts.
- **Persistent** — the uploaded data is saved to `localStorage`, so it survives a page refresh. Use **Replace Data** to clear it and load a different file.
- **Auto-refreshing codes** — every code is generated and refreshed automatically, synchronized to the real 30-second TOTP clock boundary. No buttons to click.
- **Search** — live filter across all users by label.
- **Click-to-copy** — click any 6-digit code to copy it to the clipboard.
- **Temporary Code Generation** — a one-off popup to generate a code from a label + secret you paste in directly, without adding it to your uploaded data.
- **Light / Dark / System theme** — a 3-way toggle in the header. Defaults to **System** (follows your OS setting, and updates live if it changes); pick Light or Dark to override and remember that choice instead.

## Getting started

This is a static site (plain HTML/CSS/JS, ES modules) — no `npm install`, no build step. Because it uses native ES modules, open it through a local web server rather than double-clicking `index.html` (browsers block module imports over `file://`).

Pick any static server, for example:

```bash
# Python
python -m http.server 8080

# Node (no install needed)
npx serve .
```

Then open `http://localhost:8080` (or whatever port/URL your server prints).

## Uploading data

The app expects a JSON file shaped like this:

```json
{
    "env name": [
        { "label": "user1@example.com", "secret": "BASE32SECRETKEY..." },
        { "label": "user2@example.com", "secret": "BASE32SECRETKEY..." }
    ],
    "another env": [
        { "label": "user3@example.com", "secret": "BASE32SECRETKEY..." }
    ]
}
```

- Each top-level key is an environment name — it's used as the section heading and can be anything descriptive (e.g. `"vida | osic - stage"`).
- Each value is a non-empty array of users, where every user needs a non-empty `label` and `secret`.
- `secret` is the Base32 TOTP secret key for that account (the same value you'd normally scan as a QR code into an authenticator app).
- All codes are generated with fixed TOTP parameters: issuer `vidalung`, SHA1, 6 digits, 30-second period (see `js/model.js`).

Drop the file onto the dropzone or click it to browse, and the app takes it from there.

> **Note:** TOTP secrets are sensitive credentials. The uploaded JSON is stored in your browser's `localStorage` only (nothing is sent to a server), but avoid committing a real data file to version control or sharing it insecurely.

## Project structure

```
mfa-generator-app/
├── index.html                  # Page shell + inline no-flash theme bootstrap script
├── public/
│   ├── favicon/
│   └── styles/style.css        # All styling, incl. light/dark theme variables
└── js/
    ├── index.js                # Entry point / thin orchestrator — wires everything together
    ├── model.js                # TOTP code generation (OTPAuth) + fixed defaults
    ├── storage.js               # localStorage helpers (save / load / clear uploaded data)
    ├── theme.js                 # Light / Dark / System theme logic
    ├── view.js                  # Main grid: rendering, search, timers, copy-to-clipboard
    ├── popupView.js              # Temporary Code Generation popup
    └── clipboard.js              # Copy-to-clipboard helper (with legacy fallback)
```

Each module owns one concern; `index.js` stays a thin coordinator that wires them together rather than containing DOM-building, storage, or theming logic itself.

## Browser support

Requires a modern evergreen browser: ES modules, the Clipboard API (with a fallback for non-secure contexts), `localStorage`, and `matchMedia` for system theme detection. Third-party assets (fonts, icons, the `otpauth` library) are loaded from CDNs, so an internet connection is needed on first load.

## Credits

Built by [Anuroop Pamarthi](https://www.linkedin.com/in/anuroop-pamarthi-b4a2b1214).
