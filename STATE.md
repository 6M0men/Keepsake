# Keepsake — deployed state (27 Dec 2026, ~01:50 EET)

## Live
- App: https://6m0men.github.io/Keepsake/  (GitHub Pages, repo 6M0men/Keepsake, branch main)
- Walkthrough + comparison page (Arabic): https://6m0men.github.io/Keepsake/docs.html
- Old build kept for export: https://6m0men.github.io/Keepsake/legacy/
- APK (public, stable link): https://github.com/6M0men/Keepsake/releases/latest/download/keepsake.apk
- Backend: Apps Script project "Keepsake API" in Momen's Drive
  - exec URL: https://script.google.com/macros/s/AKfycbyLzp1SdEmFlm2uV_69VgX9dJs5juGuM_i0YQIgMTNb3RWHxpCAELZkZVBQ4ywjuAvLvw/exec
  - project id: 1LSElJcqGHqkWO5l44rY04G36UvJqQ4OCAV8RkVA1Mes48IqtK_xSHshT
  - deployment: execute as me, access "Anyone", gated by the key below
  - private key (also in Script Properties as KEY): ba90d5ddb4294befb8c3cfadbf63e37b1ba907ba
- Sheet: 1sGmZcL8MwF3-WxCtGPXX9dMZbTzmUCp50BjG2yWtX6w
  - tab "Links" (index 0): Date Added | Link | Title | Folder | Category | Why I Saved It | Image URL | Notes
  - tab "Folders": header "Folder" + AI, تعلّم وكورسات, سايبر وسيرفرات, شغل, ترفيه

## App (v3, this round)
- Two storage modes, chosen on first open: local (localStorage) or cloud (Sheet via Apps Script).
- Arabic default + English switch; all strings in `STR` at the top of app.js; RTL handled by dir=rtl.
- Share target: `?url=&title=` query, or `window.ksShare(url,title)` from the APK.
- Suggestions for folder + category at capture time (RULES / suggestCategory in app.js).

## Android wrapper
- `android/` — single module, one Java file (`MainActivity.java`), no libraries.
- Loads the live site; adds ACTION_SEND; exposes `window.KeepsakeNative.meta(url)` for local mode.
- Fixed signing key at `android/keystore/keepsake.jks` (pass `keepsake`), SHA-1
  7F:6E:74:39:E1:F6:89:57:D4:A0:17:F6:DF:C9:31:87:8E:0A:13:CC (needed later for a Google OAuth client).
- Build: `.github/workflows/android.yml`, publishes to the `apk-latest` release on every push to `android/**`.

## First run (2:03 EET)
- One choice only: "على التلفون ده" (local). The Google button goes on the same screen once sign-in exists.
- The key path moved behind the settings gear ("عندي مفتاح"). Connecting with a key while local items exist
  offers to move them into the sheet (addMany), then reloads.
- Icon: he picked option 4 (tilted blue tag on white). Applied to icon-192, icon-512 and the Android launcher.

## Android feel + share speed + device photo (this round)
- Bottom navigation (الروابط / الفولدرات / الإعدادات) with a folders view; the settings gear left the top bar.
- Sheets rise from the bottom; views fade/slide in; the window is dark before the page paints (no white flash).
- A share now SAVES on open: one tap in the Android share sheet and it is in the sheet. The guess (folder,
  category) stays on the capture sheet and can be changed there; the page's real title/image land a second later.
- Device photo: "صورة من التلفون" on the capture sheet and in the edit sheet. Downscaled to <=420px JPEG,
  kept under 16,000 characters, stored as a data URL in the Image URL cell (works in local mode too).

## Open
- Google sign-in: Cloud project created (keepsake-6m0men), consent screen External/Testing, test user added,
  scope drive.file, Android OAuth client 939296283261-04n4ts9abjg24v0lofhkeb1fmb4miq.apps.googleusercontent.com.
  Route chosen by Momen: (a) native sign-in inside the wrapper handing the token to the page. Not built yet.
- Delete has no undo. Nothing has run on a real phone yet. Debug-signed, not a Play release.
- His old links still need the one-time export from /legacy/ + import.
