package com.artorias.health

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.print.PrintAttributes
import android.print.PrintManager
import android.util.Base64
import android.view.View
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import java.util.Locale

class MainActivity : AppCompatActivity() {

    private lateinit var rootLayout: FrameLayout
    private lateinit var webView: WebView
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingExport: PendingExport? = null

    private data class PendingExport(
        val filename: String,
        val mimeType: String,
        val bytes: ByteArray
    )

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = filePathCallback ?: return@registerForActivityResult
        filePathCallback = null
        val uris = WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
        callback.onReceiveValue(uris)
    }

    private val exportLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val pending = pendingExport ?: return@registerForActivityResult
        pendingExport = null
        val uri = result.data?.data ?: return@registerForActivityResult
        Thread {
            val ok = try {
                contentResolver.openOutputStream(uri)?.use { out ->
                    out.write(pending.bytes)
                    out.flush()
                    true
                } ?: false
            } catch (_: Exception) {
                false
            }
            runOnUiThread {
                if (!isFinishing && !isDestroyed) {
                    val msg = if (ok) "Saved ${pending.filename}" else "Failed to save file"
                    Toast.makeText(this, msg, Toast.LENGTH_SHORT).show()
                }
            }
        }.start()
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Suppress("DEPRECATION")
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.isNavigationBarContrastEnforced = false
        }

        val initialDark = isSystemNight()

        rootLayout = FrameLayout(this).apply {
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(if (initialDark) BG_DARK else BG_LIGHT)
        }

        ViewCompat.setOnApplyWindowInsetsListener(rootLayout) { view, windowInsets ->
            val insets = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or
                    WindowInsetsCompat.Type.ime() or
                    WindowInsetsCompat.Type.displayCutout()
            )
            view.setPadding(insets.left, insets.top, insets.right, insets.bottom)
            WindowInsetsCompat.CONSUMED
        }

        val assetLoader = WebViewAssetLoader.Builder()
            .setDomain(APP_HOST)
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(if (initialDark) BG_DARK else BG_LIGHT)
            overScrollMode = View.OVER_SCROLL_NEVER
            isVerticalScrollBarEnabled = false
            isHorizontalScrollBarEnabled = false

            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                allowFileAccess = false
                allowContentAccess = false
                allowFileAccessFromFileURLs = false
                allowUniversalAccessFromFileURLs = false
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                cacheMode = WebSettings.LOAD_DEFAULT
                mediaPlaybackRequiresUserGesture = false
                useWideViewPort = true
                loadWithOverviewMode = true
                setSupportZoom(false)
                builtInZoomControls = false
                displayZoomControls = false
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    safeBrowsingEnabled = true
                }
            }

            addJavascriptInterface(ArtoriasBridge(), JS_BRIDGE_NAME)

            setDownloadListener { url, _, _, _, _ ->
                val uri = runCatching { Uri.parse(url) }.getOrNull() ?: return@setDownloadListener
                if (uri.scheme == "https" || uri.scheme == "http") {
                    runCatching { startActivity(Intent(Intent.ACTION_VIEW, uri)) }
                }
            }

            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest
                ): WebResourceResponse? {
                    val response = assetLoader.shouldInterceptRequest(request.url) ?: return null
                    val fixedMime = mimeTypeForPath(request.url.path.orEmpty())
                    if (fixedMime != null) {
                        response.mimeType = fixedMime
                        if (response.encoding.isNullOrBlank() && isTextMime(fixedMime)) {
                            response.encoding = "UTF-8"
                        }
                    }
                    return response
                }

                override fun shouldOverrideUrlLoading(
                    view: WebView,
                    request: WebResourceRequest
                ): Boolean {
                    val uri = request.url
                    val scheme = uri.scheme?.lowercase(Locale.ROOT)
                    if (scheme == "https" && uri.host == APP_HOST) return false
                    if (scheme !in ALLOWED_EXTERNAL_SCHEMES) return true
                    return try {
                        startActivity(Intent(Intent.ACTION_VIEW, uri))
                        true
                    } catch (_: ActivityNotFoundException) {
                        true
                    }
                }

                override fun onPageFinished(view: WebView, url: String?) {
                    super.onPageFinished(view, url)
                    if (url != null && url.startsWith("https://$APP_HOST/")) {
                        injectAndroidBridge()
                    }
                }
            }

            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(
                    webView: WebView?,
                    filePathCallback: ValueCallback<Array<Uri>>?,
                    fileChooserParams: FileChooserParams?
                ): Boolean {
                    this@MainActivity.filePathCallback?.onReceiveValue(null)
                    this@MainActivity.filePathCallback = filePathCallback

                    val acceptsJson = fileChooserParams?.acceptTypes.orEmpty().any { raw ->
                        val t = raw.lowercase(Locale.ROOT)
                        t.contains("json")
                    }

                    val intent = if (acceptsJson) {
                        Intent(Intent.ACTION_GET_CONTENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "*/*"
                            putExtra(
                                Intent.EXTRA_MIME_TYPES,
                                arrayOf("application/json", "text/plain", "application/octet-stream")
                            )
                        }
                    } else {
                        try {
                            fileChooserParams?.createIntent()
                        } catch (_: Exception) {
                            null
                        } ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "*/*"
                        }
                    }

                    if (fileChooserParams?.mode == FileChooserParams.MODE_OPEN_MULTIPLE) {
                        intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                    }

                    return try {
                        fileChooserLauncher.launch(intent)
                        true
                    } catch (_: ActivityNotFoundException) {
                        this@MainActivity.filePathCallback?.onReceiveValue(null)
                        this@MainActivity.filePathCallback = null
                        false
                    }
                }
            }
        }

        rootLayout.addView(webView)
        setContentView(rootLayout)
        applyThemeAppearance(initialDark)

        setupBackNavigation()

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
            webView.post {
                if (!isFinishing && !isDestroyed && webView.url?.startsWith("https://$APP_HOST/") == true) {
                    injectAndroidBridge()
                }
            }
        } else {
            webView.loadUrl(START_URL)
        }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        val osDark = (newConfig.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
            Configuration.UI_MODE_NIGHT_YES
        webView.evaluateJavascript(
            "(function(){ if (window.__artoriasSyncTheme) { window.__artoriasSyncTheme(); return true; } return false; })();"
        ) { res ->
            if (res != "true") {
                applyThemeAppearance(osDark)
            }
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onDestroy() {
        filePathCallback?.onReceiveValue(null)
        filePathCallback = null
        pendingExport = null
        webView.removeJavascriptInterface(JS_BRIDGE_NAME)
        (webView.parent as? ViewGroup)?.removeView(webView)
        webView.destroy()
        super.onDestroy()
    }

    private fun isSystemNight(): Boolean {
        return (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
            Configuration.UI_MODE_NIGHT_YES
    }

    private fun applyThemeAppearance(isDark: Boolean) {
        val bg = if (isDark) BG_DARK else BG_LIGHT
        rootLayout.setBackgroundColor(bg)
        webView.setBackgroundColor(bg)
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        controller.isAppearanceLightStatusBars = !isDark
        controller.isAppearanceLightNavigationBars = !isDark
    }

    private fun injectAndroidBridge() {
        val script = """
            (function () {
              if (!window.ArtoriasBridge) return;
              function syncTheme() {
                var attr = document.documentElement.getAttribute('data-theme');
                var isDark = attr === 'dark' || (attr !== 'light' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
                window.ArtoriasBridge.setDarkTheme(Boolean(isDark));
              }
              window.__artoriasSyncTheme = syncTheme;
              syncTheme();
              if (window.__artoriasAndroidInit) return;
              window.__artoriasAndroidInit = true;

              if (window.MutationObserver) {
                new MutationObserver(syncTheme).observe(document.documentElement, {
                  attributes: true,
                  attributeFilter: ['data-theme']
                });
              }
              if (window.matchMedia) {
                var mq = window.matchMedia('(prefers-color-scheme: dark)');
                if (mq.addEventListener) mq.addEventListener('change', syncTheme);
                else if (mq.addListener) mq.addListener(syncTheme);
              }

              var origClick = HTMLAnchorElement.prototype.click;
              HTMLAnchorElement.prototype.click = function () {
                var dl = this.getAttribute('download');
                var href = this.getAttribute('href') || '';
                if (dl && href.indexOf('blob:') === 0) {
                  var filename = dl;
                  fetch(href)
                    .then(function (r) { return r.blob(); })
                    .then(function (blob) {
                      var reader = new FileReader();
                      reader.onloadend = function () {
                        var res = String(reader.result || '');
                        var comma = res.indexOf(',');
                        var b64 = comma >= 0 ? res.slice(comma + 1) : '';
                        window.ArtoriasBridge.saveFile(filename, blob.type || '', b64);
                      };
                      reader.readAsDataURL(blob);
                    })
                    .catch(function () {});
                  return;
                }
                return origClick.apply(this, arguments);
              };

              window.print = function () {
                window.ArtoriasBridge.printPage();
              };
            })();
        """.trimIndent()
        webView.evaluateJavascript(script, null)
    }

    private fun launchExportPicker(filename: String, mimeType: String, bytes: ByteArray) {
        pendingExport = PendingExport(filename, mimeType, bytes)
        val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = mimeType
            putExtra(Intent.EXTRA_TITLE, filename)
        }
        try {
            exportLauncher.launch(intent)
        } catch (_: ActivityNotFoundException) {
            pendingExport = null
            Toast.makeText(this, "No file manager available", Toast.LENGTH_SHORT).show()
        }
    }

    private fun printCurrentPage() {
        val printManager = getSystemService(Context.PRINT_SERVICE) as? PrintManager ?: return
        val jobName = "Artorias Report"
        val printAdapter = webView.createPrintDocumentAdapter(jobName)
        printManager.print(jobName, printAdapter, PrintAttributes.Builder().build())
    }

    private inner class ArtoriasBridge {
        @JavascriptInterface
        fun setDarkTheme(isDark: Boolean) {
            runOnUiThread {
                if (!isFinishing && !isDestroyed) {
                    applyThemeAppearance(isDark)
                }
            }
        }

        @JavascriptInterface
        fun saveFile(rawFilename: String?, rawMimeType: String?, base64Data: String?) {
            if (base64Data.isNullOrEmpty() || base64Data.length > MAX_EXPORT_BASE64_LEN) return
            val bytes = try {
                Base64.decode(base64Data, Base64.DEFAULT)
            } catch (_: IllegalArgumentException) {
                return
            }
            if (bytes.isEmpty() || bytes.size > MAX_EXPORT_BYTES) return

            val safeMime = when (rawMimeType?.substringBefore(';')?.trim()?.lowercase(Locale.ROOT)) {
                "text/csv" -> "text/csv"
                "application/json" -> "application/json"
                "text/plain" -> "text/plain"
                else -> "application/octet-stream"
            }
            val safeName = rawFilename.orEmpty()
                .replace(Regex("""[\\/:*?"<>|\r\n]"""), "_")
                .trim()
                .trimStart('.')
                .take(120)
                .ifBlank { "artorias_export" }

            runOnUiThread {
                if (!isFinishing && !isDestroyed) {
                    launchExportPicker(safeName, safeMime, bytes)
                }
            }
        }

        @JavascriptInterface
        fun printPage() {
            runOnUiThread {
                if (!isFinishing && !isDestroyed) {
                    printCurrentPage()
                }
            }
        }
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val script = """
                    (function () {
                      var selectors = [
                        ['modal-recipe', '#modal-root [data-action="back-to-qa"]'],
                        ['modal', '#modal-root [data-action="close-modal"]'],
                        ['widget', '#widget-screen-root [data-action="close-widget-screen"]'],
                        ['achievements', '#achievements-screen-root [data-action="close-achievements"]'],
                        ['add', '#add-screen-root [data-action="close-add-screen"]'],
                        ['advancedSettings', '#advanced-settings-screen-root [data-action="close-advanced-settings"]'],
                        ['settings', '#settings-screen-root [data-action="close-settings"]']
                      ];
                      for (var i = 0; i < selectors.length; i++) {
                        var el = document.querySelector(selectors[i][1]);
                        if (el && el.getClientRects().length > 0) {
                          el.click();
                          return selectors[i][0];
                        }
                      }
                      var dashBtn = document.querySelector('[data-action="set-tab"][data-tab="dashboard"]');
                      if (dashBtn && dashBtn.getAttribute('aria-current') !== 'page') {
                        dashBtn.click();
                        return 'tab-dashboard';
                      }
                      return 'none';
                    })();
                """.trimIndent()

                webView.evaluateJavascript(script) { result ->
                    val handled = result?.trim('"')
                    if (handled != null && handled != "none" && handled != "null") {
                        return@evaluateJavascript
                    }
                    if (webView.canGoBack()) {
                        webView.goBack()
                    } else {
                        isEnabled = false
                        onBackPressedDispatcher.onBackPressed()
                    }
                }
            }
        })
    }

    private fun mimeTypeForPath(path: String): String? {
        val lower = path.lowercase(Locale.ROOT)
        return when {
            lower.endsWith(".js") || lower.endsWith(".mjs") -> "application/javascript"
            lower.endsWith(".css") -> "text/css"
            lower.endsWith(".html") || lower.endsWith(".htm") -> "text/html"
            lower.endsWith(".svg") -> "image/svg+xml"
            lower.endsWith(".webmanifest") || lower.endsWith(".json") -> "application/json"
            lower.endsWith(".png") -> "image/png"
            lower.endsWith(".jpg") || lower.endsWith(".jpeg") -> "image/jpeg"
            lower.endsWith(".webp") -> "image/webp"
            lower.endsWith(".ico") -> "image/x-icon"
            else -> null
        }
    }

    private fun isTextMime(mime: String): Boolean {
        return mime.startsWith("text/") ||
            mime == "application/javascript" ||
            mime == "application/json" ||
            mime == "image/svg+xml"
    }

    companion object {
        private const val APP_HOST = "appassets.androidplatform.net"
        private const val START_URL = "https://$APP_HOST/assets/www/index.html"
        private const val JS_BRIDGE_NAME = "ArtoriasBridge"
        private const val BG_LIGHT = 0xFFFFFFFF.toInt()
        private const val BG_DARK = 0xFF121214.toInt()
        private const val MAX_EXPORT_BYTES = 20 * 1024 * 1024
        private const val MAX_EXPORT_BASE64_LEN = (MAX_EXPORT_BYTES / 3) * 4 + 16
        private val ALLOWED_EXTERNAL_SCHEMES = setOf("https", "http", "mailto", "tel")
    }
}
