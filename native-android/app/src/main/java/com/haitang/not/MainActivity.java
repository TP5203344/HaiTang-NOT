package com.haitang.not;

import android.Manifest;
import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.MediaRecorder;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.InputStream;
import java.util.Locale;

public final class MainActivity extends Activity {
    private static final int FILE_CHOOSER_REQUEST = 4101;
    private static final int AUDIO_PERMISSION_REQUEST = 4102;
    private WebView webView;
    private ValueCallback<Uri[]> pendingFileCallback;
    private RecordingBridge recordingBridge;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);

        webView.setWebViewClient(new AssetWebViewClient());
        recordingBridge = new RecordingBridge();
        webView.addJavascriptInterface(recordingBridge, "HaitangNative");
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (pendingFileCallback != null) pendingFileCallback.onReceiveValue(null);
                pendingFileCallback = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{
                        "text/plain", "text/markdown", "application/pdf",
                        "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                        "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                });
                try {
                    startActivityForResult(intent, FILE_CHOOSER_REQUEST);
                } catch (Exception error) {
                    pendingFileCallback = null;
                    Toast.makeText(MainActivity.this, "无法打开文件选择器", Toast.LENGTH_SHORT).show();
                    return false;
                }
                return true;
            }

            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    if ((request.getResources().length > 0) && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, AUDIO_PERMISSION_REQUEST);
                        request.deny();
                        return;
                    }
                    request.grant(request.getResources());
                });
            }
        });

        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, AUDIO_PERMISSION_REQUEST);
        }
        webView.loadUrl("https://haitang.local/index.html");
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != FILE_CHOOSER_REQUEST || pendingFileCallback == null) return;
        Uri[] results = null;
        if (resultCode == RESULT_OK && data != null) {
            if (data.getClipData() != null) {
                int count = data.getClipData().getItemCount();
                results = new Uri[count];
                for (int index = 0; index < count; index += 1) results[index] = data.getClipData().getItemAt(index).getUri();
            } else if (data.getData() != null) {
                results = new Uri[]{data.getData()};
            }
        }
        pendingFileCallback.onReceiveValue(results);
        pendingFileCallback = null;
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (recordingBridge != null) recordingBridge.stopRecording();
        if (webView != null) {
            webView.loadUrl("about:blank");
            webView.stopLoading();
            webView.setWebChromeClient(null);
            webView.setWebViewClient(null);
            webView.destroy();
        }
        super.onDestroy();
    }

    private final class RecordingBridge {
        private MediaRecorder recorder;
        private ParcelFileDescriptor outputDescriptor;
        private Uri outputUri;

        @JavascriptInterface
        public synchronized boolean startRecording() {
            if (recorder != null) return true;
            if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) return false;
            try {
                String fileName = "haitang-not-recording-" + System.currentTimeMillis() + ".m4a";
                ContentValues values = new ContentValues();
                values.put(MediaStore.Audio.Media.DISPLAY_NAME, fileName);
                values.put(MediaStore.Audio.Media.MIME_TYPE, "audio/mp4");
                values.put(MediaStore.Audio.Media.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/海棠 Not");
                values.put(MediaStore.Audio.Media.IS_PENDING, 1);
                outputUri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (outputUri == null) return false;
                outputDescriptor = getContentResolver().openFileDescriptor(outputUri, "w");
                if (outputDescriptor == null) return false;
                recorder = new MediaRecorder();
                recorder.setAudioSource(MediaRecorder.AudioSource.MIC);
                recorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
                recorder.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
                recorder.setAudioEncodingBitRate(128000);
                recorder.setAudioSamplingRate(44100);
                recorder.setOutputFile(outputDescriptor.getFileDescriptor());
                recorder.prepare();
                recorder.start();
                return true;
            } catch (Exception error) {
                cleanupRecording(true);
                return false;
            }
        }

        @JavascriptInterface
        public synchronized boolean stopRecording() {
            if (recorder == null) return false;
            try {
                recorder.stop();
                cleanupRecording(false);
                return true;
            } catch (RuntimeException error) {
                cleanupRecording(true);
                return false;
            }
        }

        private void cleanupRecording(boolean discard) {
            if (recorder != null) {
                recorder.reset();
                recorder.release();
                recorder = null;
            }
            if (outputDescriptor != null) {
                try { outputDescriptor.close(); } catch (Exception ignored) { }
                outputDescriptor = null;
            }
            if (outputUri != null) {
                if (discard) {
                    getContentResolver().delete(outputUri, null, null);
                } else {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Audio.Media.IS_PENDING, 0);
                    getContentResolver().update(outputUri, values, null, null);
                }
                outputUri = null;
            }
        }
    }

    private static final class AssetWebViewClient extends WebViewClient {
        @Override
        public android.webkit.WebResourceResponse shouldInterceptRequest(WebView view, android.webkit.WebResourceRequest request) {
            return openAsset(view, request.getUrl().getPath());
        }

        @Override
        public android.webkit.WebResourceResponse shouldInterceptRequest(WebView view, String url) {
            try {
                Uri uri = Uri.parse(url);
                return openAsset(view, uri.getPath());
            } catch (Exception ignored) {
                return null;
            }
        }

        private android.webkit.WebResourceResponse openAsset(WebView view, String path) {
            if (path == null || path.isEmpty() || "/".equals(path)) path = "/index.html";
            if (path.contains("..")) return null;
            String assetPath = path.startsWith("/") ? path.substring(1) : path;
            try {
                InputStream stream = view.getContext().getAssets().open(assetPath);
                String mime = mimeType(assetPath);
                String encoding = isText(mime) ? "UTF-8" : null;
                return new android.webkit.WebResourceResponse(mime, encoding, stream);
            } catch (Exception ignored) {
                return null;
            }
        }

        private static boolean isText(String mime) {
            return mime.startsWith("text/") || mime.contains("javascript") || mime.contains("json") || mime.contains("xml");
        }

        private static String mimeType(String path) {
            String lower = path.toLowerCase(Locale.ROOT);
            if (lower.endsWith(".html")) return "text/html";
            if (lower.endsWith(".css")) return "text/css";
            if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "text/javascript";
            if (lower.endsWith(".json") || lower.endsWith(".webmanifest")) return "application/json";
            if (lower.endsWith(".svg")) return "image/svg+xml";
            if (lower.endsWith(".md")) return "text/markdown";
            return "application/octet-stream";
        }
    }
}
