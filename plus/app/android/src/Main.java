package io.github.yosefmnaeem.swarmarena;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import java.io.IOException;
import java.util.HashMap;

/** The whole game is one web page inside this app. It is shown at its home address, so saved games and online play work like on the site. */
public class Main extends Activity {
  static final String DIR = "https://yosef-m-naeem.github.io/swarm-arena/plus/";
  WebView web;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) { WindowManager.LayoutParams p = getWindow().getAttributes(); p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_NEVER; getWindow().setAttributes(p); }
    start();
  }

  void start() {
    if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true); // only in test builds
    if (web != null) web.destroy();
    web = new WebView(this);
    web.setBackgroundColor(0xff0a0d16);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setOnLongClickListener(v -> true); // holding the magnet must not select anything
    web.setHapticFeedbackEnabled(false);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100); s.setSupportZoom(false);
    java.util.regex.Matcher old = java.util.regex.Pattern.compile("Chrome/(\\d+)").matcher(s.getUserAgentString());
    if (old.find() && Integer.parseInt(old.group(1)) < 105) { tooOld(); return; }
    s.setUserAgentString(s.getUserAgentString() + " SwarmArenaApp");
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onConsoleMessage(ConsoleMessage m) { android.util.Log.println(m.messageLevel() == ConsoleMessage.MessageLevel.ERROR ? android.util.Log.ERROR : android.util.Log.INFO, "SwarmArena", m.message()); return true; }
    });
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
        Uri u = q.getUrl(); String p = u.getPath();
        if (!"yosef-m-naeem.github.io".equals(u.getHost()) || p == null) return null; // the online lobby
        String f = p.equals("/swarm-arena/plus/") || p.equals("/swarm-arena/plus/index.html") ? "index.html" : p.equals("/swarm-arena/plus/peerjs.min.js") ? "peerjs.min.js" : null;
        if (f != null) try { return new WebResourceResponse(f.endsWith("html") ? "text/html" : "text/javascript", "utf-8", 200, "OK", new HashMap<>(), getAssets().open(f)); } catch (IOException e) { }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<>(), null);
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
        if (q.getUrl().toString().startsWith(DIR)) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, q.getUrl())); } catch (Exception e) { }
        return true;
      }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { start(); return true; } // out of memory: begin again instead of closing
    });
    setContentView(web);
    full();
    web.loadUrl(DIR);
  }

  // the game is drawn by Android System WebView, which Google Play keeps up to date; a very old one cannot run it
  void tooOld() {
    new android.app.AlertDialog.Builder(this).setTitle("One update needed").setMessage("Swarm Arena needs a newer Android System WebView. It is free in the Play Store.").setCancelable(false)
      .setPositiveButton("Open Play Store", (d, w) -> { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.webview"))); } catch (Exception e) { } finish(); })
      .setNegativeButton("Close", (d, w) -> finish()).show();
  }

  @SuppressWarnings("deprecation") void full() {
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
  }
  @Override public void onWindowFocusChanged(boolean on) { super.onWindowFocusChanged(on); if (on) full(); }
  @Override protected void onPause() { super.onPause(); web.evaluateJavascript("window.appAway&&appAway()", null); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
  // back: closes a window or pauses the match; on the start screen it leaves the game
  @SuppressWarnings("deprecation") @Override public void onBackPressed() { web.evaluateJavascript("window.appBack?appBack():false", r -> { if (!"true".equals(r)) moveTaskToBack(true); }); }
}
