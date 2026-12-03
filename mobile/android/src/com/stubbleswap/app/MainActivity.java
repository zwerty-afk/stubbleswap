package com.stubbleswap.app;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

public final class MainActivity extends Activity {
    private static final String HOST = "stubbleswap.vercel.app";
    private static final String START = "https://" + HOST + "/signin";
    private static final int MICROPHONE = 10;
    private static final int LOCATION = 11;
    private static final int PHOTO = 12;

    private WebView web;
    private FrameLayout content;
    private View unavailable;
    private ProgressBar progress;
    private PermissionRequest pendingMic;
    private GeolocationPermissions.Callback pendingLocation;
    private String locationOrigin;
    private ValueCallback<Uri[]> pendingPhoto;
    private String failedUrl = START;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        createLayout();
        configureBrowser();
        if (state == null || web.restoreState(state) == null) web.loadUrl(START);
    }

    private void createLayout() {
        LinearLayout frame = new LinearLayout(this);
        frame.setOrientation(LinearLayout.VERTICAL);
        frame.setBackgroundColor(Color.WHITE);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            getWindow().getInsetsController().setSystemBarsAppearance(
                android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                    | android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                    | android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
            frame.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                Insets keyboard = insets.getInsets(WindowInsets.Type.ime());
                view.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, keyboard.bottom));
                return insets;
            });
        }
        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        progress.setContentDescription("Loading StubbleSwap");
        frame.addView(progress, new LinearLayout.LayoutParams(-1, dp(3)));

        content = new FrameLayout(this);
        frame.addView(content, new LinearLayout.LayoutParams(-1, 0, 1));
        web = new WebView(this);
        content.addView(web, new FrameLayout.LayoutParams(-1, -1));

        LinearLayout notice = new LinearLayout(this);
        notice.setOrientation(LinearLayout.VERTICAL);
        notice.setGravity(Gravity.CENTER);
        notice.setPadding(dp(24), dp(24), dp(24), dp(24));
        notice.setBackgroundColor(Color.WHITE);
        TextView title = new TextView(this);
        title.setText("Can’t open StubbleSwap");
        title.setTextSize(22);
        title.setGravity(Gravity.CENTER);
        notice.addView(title);
        TextView detail = new TextView(this);
        detail.setText("Check your connection and try again.");
        detail.setGravity(Gravity.CENTER);
        detail.setPadding(0, dp(8), 0, dp(12));
        notice.addView(detail);
        Button retry = new Button(this);
        retry.setText("Try again");
        retry.setOnClickListener(view -> web.loadUrl(failedUrl));
        notice.addView(retry);
        Button browser = new Button(this);
        browser.setText("Open in browser");
        browser.setOnClickListener(view -> openExternal(Uri.parse(failedUrl)));
        notice.addView(browser);
        unavailable = notice;
        unavailable.setVisibility(View.GONE);
        content.addView(unavailable, new FrameLayout.LayoutParams(-1, -1));
        setContentView(frame);
    }

    private void configureBrowser() {
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setGeolocationEnabled(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri target = request.getUrl();
                if (!request.isForMainFrame()) return false;
                if (allowed(target)) return false;
                if (request.hasGesture() && "https".equals(target.getScheme())) openExternal(target);
                return true;
            }

            @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) {
                unavailable.setVisibility(View.GONE);
                progress.setVisibility(View.VISIBLE);
            }

            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showUnavailable(request.getUrl());
            }

            @Override public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
                if (request.isForMainFrame() && response.getStatusCode() >= 500) showUnavailable(request.getUrl());
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView view, int value) {
                progress.setProgress(value);
                if (value == 100) progress.setVisibility(View.GONE);
            }

            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams options) {
                if (view.getUrl() == null || !allowed(Uri.parse(view.getUrl())) || pendingPhoto != null) {
                    callback.onReceiveValue(null);
                    return true;
                }
                Intent picker = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                picker.addCategory(Intent.CATEGORY_OPENABLE);
                picker.setType("image/*");
                picker.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"image/jpeg", "image/png", "image/webp"});
                pendingPhoto = callback;
                try { startActivityForResult(picker, PHOTO); }
                catch (ActivityNotFoundException error) {
                    pendingPhoto = null;
                    callback.onReceiveValue(null);
                    Toast.makeText(MainActivity.this, "No photo picker is available.", Toast.LENGTH_SHORT).show();
                }
                return true;
            }

            @Override public void onPermissionRequest(PermissionRequest request) {
                runOnUiThread(() -> requestMicrophone(request));
            }

            @Override public void onPermissionRequestCanceled(PermissionRequest request) {
                if (pendingMic == request) pendingMic = null;
            }

            @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                if (!allowed(Uri.parse(origin)) || pendingLocation != null) {
                    callback.invoke(origin, false, false);
                } else if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                    callback.invoke(origin, true, false);
                } else {
                    pendingLocation = callback;
                    locationOrigin = origin;
                    requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION}, LOCATION);
                }
            }

            @Override public void onGeolocationPermissionsHidePrompt() {
                pendingLocation = null;
                locationOrigin = null;
            }
        });
        web.setDownloadListener((url, agent, disposition, mime, size) -> {
            Uri target = Uri.parse(url);
            if (allowed(target)) openExternal(target);
            else Toast.makeText(this, "Open the page in your browser to save this file.", Toast.LENGTH_LONG).show();
        });

    }

    private void requestMicrophone(PermissionRequest request) {
        String[] resources = request.getResources();
        if (!allowed(request.getOrigin()) || resources.length != 1
            || !PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resources[0]) || pendingMic != null) {
            request.deny();
            return;
        }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            return;
        }
        pendingMic = request;
        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MICROPHONE);
    }

    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        boolean granted = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        if (code == MICROPHONE && pendingMic != null) {
            PermissionRequest request = pendingMic;
            pendingMic = null;
            if (granted && allowed(request.getOrigin())) request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            else request.deny();
        } else if (code == LOCATION && pendingLocation != null) {
            pendingLocation.invoke(locationOrigin, granted, false);
            pendingLocation = null;
            locationOrigin = null;
        }
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != PHOTO || pendingPhoto == null) return;
        ValueCallback<Uri[]> callback = pendingPhoto;
        pendingPhoto = null;
        Uri file = data == null ? null : data.getData();
        boolean selected = result == RESULT_OK && web.getUrl() != null && allowed(Uri.parse(web.getUrl()))
            && file != null && "content".equals(file.getScheme());
        callback.onReceiveValue(selected ? new Uri[]{file} : null);
    }

    private static boolean allowed(Uri target) {
        return target != null && "https".equals(target.getScheme()) && HOST.equals(target.getHost())
            && (target.getPort() == -1 || target.getPort() == 443);
    }

    private void showUnavailable(Uri target) {
        failedUrl = allowed(target) ? target.toString() : START;
        progress.setVisibility(View.GONE);
        unavailable.setVisibility(View.VISIBLE);
    }

    private void openExternal(Uri target) {
        if (!"https".equals(target.getScheme())) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, target)); }
        catch (ActivityNotFoundException error) {
            Toast.makeText(this, "No browser is available.", Toast.LENGTH_SHORT).show();
        }
    }

    private int dp(int number) {
        return Math.round(number * getResources().getDisplayMetrics().density);
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        web.saveState(state);
        super.onSaveInstanceState(state);
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (pendingMic != null) pendingMic.deny();
        if (pendingPhoto != null) pendingPhoto.onReceiveValue(null);
        if (pendingLocation != null) pendingLocation.invoke(locationOrigin, false, false);
        CookieManager.getInstance().flush();
        content.removeView(web);
        web.destroy();
        super.onDestroy();
    }
}
