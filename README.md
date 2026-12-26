# Keepsake

Save a link from any app in one tap. Links live either on your phone or in your own
Google Sheet. Installable as a PWA, and buildable as an Android APK.

## Where each part lives

| Path | What it is |
| --- | --- |
| `index.html` | the page: layout, dialogs, every visible label (labels carry `data-t` keys) |
| `app.js` | the whole app: state, storage, capture screen, list, search, Arabic/English |
| `styles.css` | the look, mobile first, dark, right-to-left aware |
| `sw.js`, `manifest.webmanifest`, `icon-*.png` | makes it installable, opens fast, registers the share target |
| `Code.gs` | the backend: an Apps Script web app that reads and writes the Sheet |
| `android/` | the APK: a WebView wrapper that adds the Android share menu |
| `.github/workflows/android.yml` | builds the APK and publishes it as a release asset |
| `legacy/` | the previous build, kept only so its saved links can still be exported |

## How the pieces fit

```
 phone / browser
   index.html + app.js
        |                         storage mode, chosen on first open
        |---- local  ---------->  the phone (localStorage)
        |
        |---- cloud  ---------->  Apps Script web app (Code.gs)  ->  Google Sheet
                                   reads pages for title + image
 android/ MainActivity
        |  registers ACTION_SEND, opens the web app, hands it the shared link
        |  window.KeepsakeNative.meta() reads a page for local mode
```

Storage is one small interface in `app.js` (`api()`), so both modes use the same code:
local mode answers from `localStorage`, cloud mode posts JSON to `Code.gs`.

Folders are data, not code: they come from the Sheet's `Folders` tab in cloud mode and
from the phone's own folder list in local mode.

## The Sheet

`Links` tab columns: `Date Added | Link | Title | Folder | Category | Why I Saved It | Image URL | Notes`.
`Folders` tab: one folder name per row, in the order they should appear.

## Backend setup (cloud mode, once)

1. Open the Sheet, then Extensions > Apps Script.
2. Paste `Code.gs`, put your spreadsheet id in `SHEET_ID`.
3. Run `setup()`. It prints the key and writes the header row.
4. Deploy > New deployment > Web app: execute as **Me**, access **Anyone**.
5. Copy the `/exec` URL into `CFG.endpoint` in `app.js`. Paste the key in the app once.

## Building the APK

Push to `android/**` (or run the workflow by hand). Actions builds the APK and publishes
it at `/releases/latest/download/keepsake.apk`.

The signing key is `android/keystore/keepsake.jks` (password `keepsake`). It is committed
on purpose: the same signature every build means a new APK installs over the old one, and
Google Sign-In needs a fingerprint that does not change. It protects update continuity, not
secrecy.

## Languages

Arabic by default, English one tap away. Every string is in `STR` at the top of `app.js`.
