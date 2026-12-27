package com.keepsake.app;

import android.accounts.Account;
import android.accounts.AccountManager;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import com.google.android.gms.auth.GoogleAuthException;
import com.google.android.gms.auth.GoogleAuthUtil;
import com.google.android.gms.auth.UserRecoverableAuthException;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class MainActivity extends Activity {

    /** The web app. One copy of the code, every install stays current. */
    /* Bumped with every build: the page is fetched at a fresh address, so neither
       the WebView cache nor the service worker can hand back an older copy. */
    private static final String V = "v8";
    private static final String HOME = "https://6m0men.github.io/Keepsake/index.html?v=" + V;
    private static final String BG = "#0f172a";

    private WebView web;

    /** One permission is all the app needs from Google: its own Sheet in the user's Drive. */
    private static final String SCOPE = "oauth2:https://www.googleapis.com/auth/drive.file";
    private static final int REQ_AUTH = 1001;   // Google's own "allow this app" screen
    private static final int REQ_PICK = 1002;   // the system's account picker
    private static final int REQ_FILE = 1003;   // the phone's photo picker, for a card image

    /** Held while Android's photo picker is open, so its answer can go back to the page. */
    private ValueCallback<Uri[]> filePathCallback;
    private Intent recoverIntent;
    private Account pendingAccount;

    /** The Google account that signed in, so a new token can be fetched silently later. */
    private SharedPreferences prefs() {
        return getSharedPreferences("keepsake", MODE_PRIVATE);
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor(BG));

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setSupportZoom(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        web.setBackgroundColor(Color.parseColor(BG));
        web.addJavascriptInterface(new Bridge(), "KeepsakeNative");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, android.webkit.WebResourceError error) {
                if (request.isForMainFrame()) showOffline();
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                String host = u.getHost() == null ? "" : u.getHost();
                if (host.endsWith("github.io") || host.endsWith("script.google.com")
                        || host.endsWith("googleusercontent.com")) {
                    return false;               // the app itself, and its data endpoint
                }
                startActivity(new Intent(Intent.ACTION_VIEW, u));   // saved links open in the browser
                return true;
            }
        });

        /* Without this, a file input on the page does nothing at all: the WebView has
           no file chooser of its own, so "add a photo" was a dead button in the APK. */
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                Intent pick = params.createIntent();      // already limited to image/*
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                try {
                    startActivityForResult(Intent.createChooser(pick, "اختار صورة"), REQ_FILE);
                } catch (Exception e) {
                    filePathCallback = null;
                    callback.onReceiveValue(null);
                    return false;
                }
                return true;
            }
        });

        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        handleIntent(getIntent(), false);
    }

    /** No network on the first open: say so in words, with a button that tries again. */
    private void showOffline() {
        String html = "<!DOCTYPE html><html dir=\"rtl\" lang=\"ar\"><head><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
                + "<style>body{margin:0;height:100vh;display:flex;align-items:center;justify-content:center;"
                + "background:#0f172a;color:#e9effc;font-family:system-ui,sans-serif;text-align:center;padding:24px}"
                + "button{margin-top:18px;padding:14px 22px;border:0;border-radius:12px;background:#34d399;"
                + "color:#06281d;font-size:1rem;font-weight:700}</style></head><body><div>"
                + "<p style=\"font-size:1.1rem\">محتاج نت أول مرة عشان يفتح كيپ سيك</p>"
                + "<p style=\"color:#93a4c6;font-size:.9rem\">Keepsake needs a connection the first time it opens.</p>"
                + "<button onclick=\"location.href='" + HOME + "'\">جرّب تاني</button></div></body></html>";
        web.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIntent(intent, true);
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) {
            web.goBack();
            return;
        }
        super.onBackPressed();
    }

    /* ---------- sharing a link into the app ---------- */

    private void handleIntent(Intent intent, boolean running) {
        String url = null;
        String title = "";
        if (intent != null && Intent.ACTION_SEND.equals(intent.getAction())) {
            String text = intent.getStringExtra(Intent.EXTRA_TEXT);
            String subject = intent.getStringExtra(Intent.EXTRA_SUBJECT);
            url = firstUrl(text);
            if (url == null) url = firstUrl(subject);
            if (subject != null && !subject.isEmpty()) title = subject;
        }

        if (!running) {
            if (url == null) {
                web.loadUrl(HOME);
            } else {
                web.loadUrl(HOME + "?url=" + Uri.encode(url) + "&title=" + Uri.encode(title));
            }
            return;
        }

        if (url != null) {
            final String js = "window.ksShare && window.ksShare(" + jsStr(url) + "," + jsStr(title) + ")";
            web.post(new Runnable() {
                public void run() { web.evaluateJavascript(js, null); }
            });
        }
    }

    private static String firstUrl(String text) {
        if (text == null) return null;
        Matcher m = Pattern.compile("https?://[^\\s\"'<>]+").matcher(text);
        return m.find() ? m.group() : null;
    }

    /* ---------- signing in with Google, for a Sheet in the user's own Drive ---------- */

    /* Reading the account list directly stopped working for apps on Android 8 and
       later (GET_ACCOUNTS is deprecated), which looks exactly like "no account".
       The supported way is to let the system show its own picker. */
    private void startGoogle() {
        int status = GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(this);
        if (status != ConnectionResult.SUCCESS) {
            String why = status == ConnectionResult.SERVICE_MISSING ? "missing"
                    : status == ConnectionResult.SERVICE_VERSION_UPDATE_REQUIRED ? "old"
                    : status == ConnectionResult.SERVICE_DISABLED ? "disabled"
                    : ("code " + status);
            sendToken("{\"error\":\"no_play\",\"detail\":" + jsStr(why) + "}");
            return;
        }
        Intent pick = AccountManager.newChooseAccountIntent(
                null, null, new String[]{"com.google"}, null, null, null, null);
        try {
            startActivityForResult(pick, REQ_PICK);
        } catch (ActivityNotFoundException e) {
            sendToken("{\"error\":\"no_account\",\"detail\":\"no picker\"}");
        } catch (Exception e) {
            sendToken("{\"error\":" + jsStr(String.valueOf(e.getMessage())) + "}");
        }
    }

    private void tokenFor(final Account account) {
        new Thread(new Runnable() {
            public void run() {
                try {
                    String token = GoogleAuthUtil.getToken(MainActivity.this, account, SCOPE);
                    prefs().edit().putString("account", account.name).apply();
                    sendToken("{\"token\":" + jsStr(token) + ",\"email\":" + jsStr(account.name) + "}");
                } catch (UserRecoverableAuthException e) {
                    // Google wants the person to allow the app once. Show its own screen.
                    recoverIntent = e.getIntent();
                    pendingAccount = account;
                    runOnUiThread(new Runnable() {
                        public void run() { startActivityForResult(recoverIntent, REQ_AUTH); }
                    });
                } catch (GoogleAuthException e) {
                    sendToken("{\"error\":" + jsStr(String.valueOf(e.getMessage())) + "}");
                } catch (Exception e) {
                    sendToken("{\"error\":" + jsStr(String.valueOf(e.getMessage())) + "}");
                }
            }
        }).start();
    }

    private void sendToken(final String json) {
        runOnUiThread(new Runnable() {
            public void run() {
                if (web != null) web.evaluateJavascript("window.ksToken && window.ksToken(" + jsStr(json) + ")", null);
            }
        });
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == REQ_FILE) {
            Uri[] picked = null;
            if (res == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    int n = data.getClipData().getItemCount();
                    picked = new Uri[n];
                    for (int i = 0; i < n; i++) picked[i] = data.getClipData().getItemAt(i).getUri();
                } else if (data.getData() != null) {
                    picked = new Uri[]{ data.getData() };
                }
            }
            if (filePathCallback != null) {
                filePathCallback.onReceiveValue(picked);
                filePathCallback = null;
            }
            return;
        }
        if (req == REQ_PICK) {
            String name = (res == RESULT_OK && data != null)
                    ? data.getStringExtra(AccountManager.KEY_ACCOUNT_NAME) : null;
            if (name == null) sendToken("{\"error\":\"cancelled\"}");
            else tokenFor(new Account(name, "com.google"));
            return;
        }
        if (req != REQ_AUTH) return;
        if (res == RESULT_OK && pendingAccount != null) tokenFor(pendingAccount);
        else sendToken("{\"error\":\"cancelled\"}");
    }

    /* ---------- reading a page, for people who keep links on the phone ---------- */

    public class Bridge {
        /** Called by the page as KeepsakeNative.google(). The answer comes back
         *  later, asynchronously, through window.ksToken(json). */
        /** True from this build on: the wrapper can open the phone's photo picker. */
        @JavascriptInterface
        public boolean canPickImage() {
            return true;
        }

        /** A new token for the account that already signed in, with no screen shown. */
        /** Signing out in the app also forgets the account here. */
        @JavascriptInterface
        public void signOut() {
            prefs().edit().remove("account").apply();
        }

        @JavascriptInterface
        public void refreshToken() {
            runOnUiThread(new Runnable() {
                public void run() {
                    String name = prefs().getString("account", null);
                    if (name == null || name.isEmpty()) { startGoogle(); return; }
                    tokenFor(new Account(name, "com.google"));
                }
            });
        }

        @JavascriptInterface
        public void google() {
            runOnUiThread(new Runnable() {
                public void run() { startGoogle(); }
            });
        }

        @JavascriptInterface
        public String meta(String url) {
            String title = "";
            String image = "";
            String description = "";
            boolean fetched = false;
            HttpURLConnection conn = null;
            try {
                conn = (HttpURLConnection) new URL(url).openConnection();
                conn.setConnectTimeout(12000);
                conn.setReadTimeout(12000);
                conn.setInstanceFollowRedirects(true);
                conn.setRequestProperty("User-Agent",
                        "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36");
                conn.setRequestProperty("Accept", "text/html,application/xhtml+xml");
                if (conn.getResponseCode() >= 200 && conn.getResponseCode() < 400) {
                    String html = read(conn.getInputStream());
                    fetched = true;
                    title = metaOf(html, "og:title");
                    if (title.isEmpty()) title = tagOf(html, "title");
                    image = metaOf(html, "og:image:secure_url");
                    if (image.isEmpty()) image = metaOf(html, "og:image");
                    if (image.isEmpty()) image = metaOf(html, "twitter:image");
                    description = metaOf(html, "og:description");
                    if (image.startsWith("//")) image = "https:" + image;
                    else if (image.startsWith("/")) image = originOf(url) + image;
                }
            } catch (Exception ignored) {
                // no preview then; the app falls back to the site icon
            } finally {
                if (conn != null) conn.disconnect();
            }
            return "{\"title\":" + jsStr(clean(title)) + ",\"image\":" + jsStr(image)
                    + ",\"description\":" + jsStr(clean(description)) + ",\"fetched\":" + fetched + "}";
        }
    }

    private static String read(InputStream in) throws Exception {
        StringBuilder sb = new StringBuilder();
        BufferedReader r = new BufferedReader(new InputStreamReader(in, "UTF-8"));
        char[] buf = new char[8192];
        int n;
        while ((n = r.read(buf)) > 0 && sb.length() < 400000) sb.append(buf, 0, n);
        r.close();
        return sb.toString();
    }

    private static String metaOf(String html, String key) {
        Matcher m = Pattern.compile("<meta\\s+([^>]+?)/?>", Pattern.CASE_INSENSITIVE).matcher(html);
        while (m.find()) {
            String attrs = m.group(1);
            String name = attr(attrs, "property");
            if (name.isEmpty()) name = attr(attrs, "name");
            if (!name.equalsIgnoreCase(key)) continue;
            String content = attr(attrs, "content");
            if (!content.isEmpty()) return content;
        }
        return "";
    }

    private static String attr(String attrs, String name) {
        Matcher m = Pattern.compile(name + "\\s*=\\s*(\"([^\"]*)\"|'([^']*)'|([^\\s>]+))",
                Pattern.CASE_INSENSITIVE).matcher(attrs);
        if (!m.find()) return "";
        if (m.group(2) != null) return m.group(2);
        if (m.group(3) != null) return m.group(3);
        return m.group(4) == null ? "" : m.group(4);
    }

    private static String tagOf(String html, String tag) {
        Matcher m = Pattern.compile("<" + tag + "[^>]*>(.*?)</" + tag + ">",
                Pattern.CASE_INSENSITIVE | Pattern.DOTALL).matcher(html);
        return m.find() ? m.group(1) : "";
    }

    private static String originOf(String url) {
        try {
            URL u = new URL(url);
            return u.getProtocol() + "://" + u.getHost();
        } catch (Exception e) {
            return "";
        }
    }

    private static String clean(String s) {
        return s.replaceAll("<[^>]*>", " ")
                .replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">")
                .replace("&quot;", "\"").replace("&#39;", "'").replace("&nbsp;", " ")
                .replaceAll("\\s+", " ").trim();
    }

    private static String jsStr(String s) {
        StringBuilder b = new StringBuilder("\"");
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"': b.append("\\\""); break;
                case '\\': b.append("\\\\"); break;
                case '\n': b.append("\\n"); break;
                case '\r': b.append("\\r"); break;
                case '\t': b.append("\\t"); break;
                default:
                    if (c < 0x20) b.append(String.format("\\u%04x", (int) c));
                    else b.append(c);
            }
        }
        return b.append("\"").toString();
    }
}
