package org.didson.genesis;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebViewClient;
public class MainActivity extends Activity {
 private WebView web;
 @Override public void onCreate(Bundle state){super.onCreate(state);web=new WebView(this);web.getSettings().setJavaScriptEnabled(true);web.getSettings().setDomStorageEnabled(true);web.getSettings().setAllowContentAccess(false);web.getSettings().setAllowFileAccess(false);web.setWebViewClient(new WebViewClient());web.setWebChromeClient(new android.webkit.WebChromeClient());setContentView(web);web.loadUrl("file:///android_asset/index.html");}
 @Override protected void onPause(){super.onPause();web.onPause();web.pauseTimers();}
 @Override protected void onResume(){super.onResume();web.onResume();web.resumeTimers();}
 @Override protected void onDestroy(){web.destroy();super.onDestroy();}
}
