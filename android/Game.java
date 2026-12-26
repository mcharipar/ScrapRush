package com.mcharipar.scraprush;

import android.webkit.*;
import android.os.Bundle;
import java.io.IOException;

public class Game extends android.app.Activity {
    private WebView game;
    private static final String ROOT = "https://scrap.invalid/";

    public void onCreate(Bundle state) {
        super.onCreate(state);
        game = new WebView(this);
        game.setKeepScreenOn(true);
        WebSettings s = game.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        game.setWebViewClient(new WebViewClient() {
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if ((ROOT+"exit").equals(request.getUrl().toString())) finish();
                return true;
            }
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if ((ROOT+"game.html").equals(url)) {
                    try {
                        return new WebResourceResponse("text/html", "UTF-8", getAssets().open("game.html"));
                    } catch (IOException e) { throw new IllegalStateException(e); }
                }
                return new WebResourceResponse("text/plain", "UTF-8", null);
            }
        });
        setContentView(game);
        game.loadUrl(ROOT+"game.html");
    }

    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) getWindow().getDecorView().setSystemUiVisibility(5894);
    }
    public void onBackPressed() {
        game.evaluateJavascript("window.tabletBack?.()", null);
    }
    protected void onPause() {
        game.evaluateJavascript("window.tabletPause?.()", null);
        game.onPause();
        super.onPause();
    }
    protected void onResume() {
        super.onResume();
        game.onResume();
    }
    protected void onDestroy() {
        game.destroy();
        super.onDestroy();
    }
}
