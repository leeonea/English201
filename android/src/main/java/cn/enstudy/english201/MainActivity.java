package cn.enstudy.english201;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.app.AlertDialog;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.HapticFeedbackConstants;
import android.view.WindowManager;
import android.os.Build;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebChromeClient;
import android.webkit.JsResult;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceResponse;
import android.webkit.MimeTypeMap;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicLong;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private static final int SAVE_FILE = 1;
    private static final int OPEN_FILE = 2;
    private static final int MAX_IMPORT_BYTES = 64 * 1024 * 1024;
    private WebView web;
    private boolean keyboardVisible;
    private VoiceClient offlineVoice;
    private File exportFile;
    private String exportName;
    private final AtomicLong speechGeneration = new AtomicLong();
    private volatile String activeSpeechId;
    private volatile float speechRate = 1f;
    private volatile String voiceError = "";

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        if (state != null) {
            String path = state.getString("exportPath");
            if (path != null) exportFile = new File(path);
            exportName = state.getString("exportName");
        }
        updateSystemBars(isDarkMode());
        speechRate = getSharedPreferences("english201", MODE_PRIVATE).getFloat("speechRate", 1f);
        offlineVoice = new VoiceClient(this);
        openStudyPage();
    }

    private long lastRecovery;
    private void openStudyPage() {
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setBlockNetworkLoads(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onJsAlert(WebView view, String url, String message, JsResult result) {
                new AlertDialog.Builder(MainActivity.this).setMessage(message).setPositiveButton("确定", (dialog, which) -> result.confirm()).setOnCancelListener(dialog -> result.cancel()).show();
                return true;
            }
            @Override public boolean onJsConfirm(WebView view, String url, String message, JsResult result) {
                new AlertDialog.Builder(MainActivity.this).setMessage(message).setPositiveButton("确定", (dialog, which) -> result.confirm()).setNegativeButton("取消", (dialog, which) -> result.cancel()).setOnCancelListener(dialog -> result.cancel()).show();
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView view, String url) {
                if (view == web) applyKeyboardVisibility();
            }
            @Override public boolean onRenderProcessGone(WebView view, android.webkit.RenderProcessGoneDetail detail) {
                if (view != web) return true;
                web = null;
                stopSpeech();
                if (view.getParent() instanceof android.view.ViewGroup) {
                    ((android.view.ViewGroup) view.getParent()).removeView(view);
                }
                view.destroy();
                if (isFinishing() || isDestroyed()) return true;
                android.util.Log.w("English201", "页面渲染进程退出，崩溃标记 " + detail.didCrash());
                if (android.os.SystemClock.elapsedRealtime() - lastRecovery < 15000 && lastRecovery != 0) {
                    android.widget.Button retry = new android.widget.Button(MainActivity.this);
                    retry.setText("页面加载中断，点这里重新打开");
                    retry.setOnClickListener(v -> openStudyPage());
                    setContentView(retry);
                } else {
                    lastRecovery = android.os.SystemClock.elapsedRealtime();
                    openStudyPage();
                    Toast.makeText(MainActivity.this, "页面已重新加载，可从学习记录继续", Toast.LENGTH_LONG).show();
                }
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetResponse(request.getUrl());
            }
            @SuppressWarnings("deprecation")
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, String url) {
                return assetResponse(Uri.parse(url));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                return !"https".equals(uri.getScheme()) || !"appassets.androidplatform.net".equals(uri.getHost()) || !uri.getPath().startsWith("/assets/web/");
            }
            @SuppressWarnings("deprecation")
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return !url.startsWith("https://appassets.androidplatform.net/assets/web/");
            }
        });
        setContentView(web);
        web.setFocusableInTouchMode(true);
        web.getViewTreeObserver().addOnGlobalLayoutListener(this::updateKeyboardVisibility);
        web.loadUrl("https://appassets.androidplatform.net/assets/web/index.html");
    }

    private void updateKeyboardVisibility() {
        if (web == null) return;
        boolean visible;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            android.view.WindowInsets insets = web.getRootWindowInsets();
            visible = insets != null && insets.isVisible(android.view.WindowInsets.Type.ime());
        } else {
            android.graphics.Rect frame = new android.graphics.Rect();
            View root = web.getRootView();
            root.getWindowVisibleDisplayFrame(frame);
            int obscuredHeight = root.getHeight() - frame.bottom;
            visible = obscuredHeight > getResources().getDisplayMetrics().density * 160;
        }
        if (keyboardVisible == visible) return;
        keyboardVisible = visible;
        applyKeyboardVisibility();
    }

    private void applyKeyboardVisibility() {
        if (web != null) web.evaluateJavascript("document.body && document.body.classList.toggle('keyboard-visible'," + keyboardVisible + ")", null);
    }

    private WebResourceResponse assetResponse(Uri uri) {
        String path = uri.getPath();
        if (!"https".equals(uri.getScheme()) || !"appassets.androidplatform.net".equals(uri.getHost()) || path == null || !path.startsWith("/assets/web/")) {
            return response("text/plain", 403, "Blocked");
        }
        String asset = path.substring("/assets/".length());
        for (String part : asset.split("/")) if (part.equals(".") || part.equals("..") || part.indexOf('\\') >= 0) return response("text/plain", 403, "Blocked");
        try {
            InputStream data = getAssets().open(asset);
            String extension = asset.substring(asset.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
            String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension);
            if (mime == null) mime = "application/octet-stream";
            String charset = "html css js mjs json txt xml svg webmanifest".contains(extension) ? "UTF-8" : null;
            return new WebResourceResponse(mime, charset, 200, "OK", Collections.emptyMap(), data);
        } catch (IOException e) {
            return response("text/plain", 404, "Not Found");
        }
    }

    private WebResourceResponse response(String mime, int status, String reason) {
        return new WebResourceResponse(mime, "UTF-8", status, reason, Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private boolean isDarkMode() {
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    private void updateSystemBars(boolean dark) {
        getWindow().setStatusBarColor(dark ? Color.rgb(19, 26, 43) : Color.rgb(247, 245, 239));
        getWindow().setNavigationBarColor(dark ? Color.rgb(19, 26, 43) : Color.rgb(247, 245, 239));
        int flags = dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= 26 && !dark) flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        getWindow().getDecorView().setSystemUiVisibility(flags);
    }

    private long beginSpeech(String id) {
        stopSpeech();
        activeSpeechId = id;
        return speechGeneration.incrementAndGet();
    }

    private boolean isCurrentSpeech(long generation) {
        return speechGeneration.get() == generation;
    }

    private void completeSpeech(long generation, boolean success) {
        if (!isCurrentSpeech(generation)) return;
        String id = activeSpeechId;
        activeSpeechId = null;
        notifySpeechEnd(id, success);
    }

    private void notifySpeechEnd(String id, boolean success) {
        if (id == null || web == null) return;
        String script = "window.onSpeechEnd && window.onSpeechEnd(" + JSONObject.quote(id) + "," + success + ")";
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript(script, null); });
    }

    private void speakText(String text, String id) {
        String value = text == null ? "" : text.trim();
        if (value.isEmpty() || value.length() > 4000) {
            notifySpeechEnd(id, false);
            return;
        }
        long generation = beginSpeech(id);
        offlineVoice.speak(value, speechRate, (success, cancelled, error) -> {
            if (!isCurrentSpeech(generation)) return;
            voiceError = error == null ? "" : error;
            completeSpeech(generation, success);
        });
    }

    private void stopSpeech() {
        String id = activeSpeechId;
        activeSpeechId = null;
        speechGeneration.incrementAndGet();
        if (offlineVoice != null) offlineVoice.stop();
        notifySpeechEnd(id, false);
    }

    private void setSpeechRate(float rate) {
        speechRate = Math.max(0.5f, Math.min(1.5f, rate));
        getSharedPreferences("english201", MODE_PRIVATE).edit().putFloat("speechRate", speechRate).apply();
    }

    private String voiceInfo() {
        JSONObject status = new JSONObject();
        try {
            status.put("engine", "sherpa-onnx");
            status.put("ready", offlineVoice != null && offlineVoice.isReady());
            status.put("offlineUnavailable", offlineVoice != null && offlineVoice.isUnavailable());
            status.put("rate", speechRate);
            status.put("error", voiceError);
        } catch (Exception ignored) { }
        return status.toString();
    }

    private final class Bridge {
        @JavascriptInterface public void save(String name, String text) {
            runOnUiThread(() -> {
                exportName = name == null || name.trim().isEmpty() ? "english201-backup.json" : name.replaceAll("[/\\\\\\p{Cntrl}]", "_");
                File nextExport = new File(getCacheDir(), "pending-export-" + System.currentTimeMillis());
                try (FileOutputStream out = new FileOutputStream(nextExport)) {
                    out.write((text == null ? "" : text).getBytes(StandardCharsets.UTF_8));
                } catch (IOException e) {
                    Toast.makeText(MainActivity.this, "备份准备失败：" + e.getMessage(), Toast.LENGTH_LONG).show();
                    return;
                }
                if (exportFile != null) exportFile.delete();
                exportFile = nextExport;
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType(exportName.toLowerCase(Locale.ROOT).endsWith(".txt") ? "text/plain" : "application/json");
                intent.putExtra(Intent.EXTRA_TITLE, exportName);
                startActivityForResult(intent, SAVE_FILE);
            });
        }
        @JavascriptInterface public void pick() {
            runOnUiThread(() -> {
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                startActivityForResult(intent, OPEN_FILE);
            });
        }
        @JavascriptInterface public void copy(String text) {
            ClipboardManager clipboard = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
            clipboard.setPrimaryClip(ClipData.newPlainText("English201", text == null ? "" : text));
            runOnUiThread(() -> Toast.makeText(MainActivity.this, "已复制", Toast.LENGTH_SHORT).show());
        }
        @JavascriptInterface public void warmVoice() {
            runOnUiThread(() -> {
                if (!isDestroyed() && !isFinishing()) offlineVoice.warm();
            });
        }
        @JavascriptInterface public void speak(String text) {
            runOnUiThread(() -> speakText(text, null));
        }
        @JavascriptInterface public void speakWithId(String text, String id) {
            runOnUiThread(() -> speakText(text, id));
        }
        @JavascriptInterface public void setRate(float rate) {
            runOnUiThread(() -> setSpeechRate(rate));
        }
        @JavascriptInterface public void setKeepScreenOn(boolean active) {
            runOnUiThread(() -> {
                if (active) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
        @JavascriptInterface public void haptic() {
            runOnUiThread(() -> {
                if (web != null && web.isAttachedToWindow()) web.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
            });
        }
        @JavascriptInterface public void stopSpeech() {
            runOnUiThread(MainActivity.this::stopSpeech);
        }
        @JavascriptInterface public String getVoiceInfo() {
            return voiceInfo();
        }
        @JavascriptInterface public boolean isDarkMode() {
            return MainActivity.this.isDarkMode();
        }
        @JavascriptInterface public void setDarkMode(boolean dark) {
            runOnUiThread(() -> updateSystemBars(dark));
        }
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        if (exportFile != null) state.putString("exportPath", exportFile.getAbsolutePath());
        if (exportName != null) state.putString("exportName", exportName);
        super.onSaveInstanceState(state);
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (resultCode != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();
        try {
            if (requestCode == SAVE_FILE) {
                if (exportFile == null || !exportFile.isFile()) throw new IOException("备份数据已失效，请重新导出");
                try (InputStream in = new FileInputStream(exportFile); OutputStream out = getContentResolver().openOutputStream(uri)) {
                    if (out == null) throw new IOException("无法创建文件");
                    byte[] buffer = new byte[8192];
                    int read;
                    while ((read = in.read(buffer)) != -1) out.write(buffer, 0, read);
                }
                exportFile.delete();
                exportFile = null;
                Toast.makeText(this, "文件已保存", Toast.LENGTH_SHORT).show();
            } else if (requestCode == OPEN_FILE) {
                String text;
                try (InputStream in = getContentResolver().openInputStream(uri)) {
                    if (in == null) throw new IOException("无法读取文件");
                    ByteArrayOutputStream out = new ByteArrayOutputStream();
                    byte[] buffer = new byte[8192];
                    int read;
                    while ((read = in.read(buffer)) != -1) {
                        if (out.size() + read > MAX_IMPORT_BYTES) throw new IOException("文件不能超过 64 MB");
                        out.write(buffer, 0, read);
                    }
                    text = new String(out.toByteArray(), StandardCharsets.UTF_8);
                }
                web.evaluateJavascript("window.__english201Import=''", null);
                for (int i = 0; i < text.length();) {
                    int end = Math.min(i + 24_000, text.length());
                    if (end < text.length() && Character.isHighSurrogate(text.charAt(end - 1)) && Character.isLowSurrogate(text.charAt(end))) end--;
                    web.evaluateJavascript("window.__english201Import += " + JSONObject.quote(text.substring(i, end)), null);
                    i = end;
                }
                web.evaluateJavascript("(function(){var t=window.__english201Import;delete window.__english201Import;if(window.onImport)window.onImport(t)})()", null);
            }
        } catch (Exception e) {
            Toast.makeText(this, "文件处理失败：" + e.getMessage(), Toast.LENGTH_LONG).show();
        }
    }

    @Override public void onBackPressed() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("(function(){return typeof window.backApp==='function' ? window.backApp()!==false : false})()", value -> {
            if ("false".equals(value) || "null".equals(value)) {
                if (web == null) return;
                if (web.canGoBack()) web.goBack(); else finish();
            }
        });
    }

    @Override protected void onDestroy() {
        stopSpeech();
        if (offlineVoice != null) offlineVoice.close();
        if (web != null) { web.stopLoading(); web.destroy(); }
        super.onDestroy();
    }
}
