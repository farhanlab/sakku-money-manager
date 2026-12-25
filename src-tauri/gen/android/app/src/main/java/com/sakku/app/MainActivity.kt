package com.sakku.app

import android.content.Intent
import android.content.res.Configuration
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import com.sakku.app.widget.SakkuWidgetRenderer
import java.io.File

class MainActivity : TauriActivity() {
  private var webView: WebView? = null
  private var fileBridge: SakkuFileBridge? = null
  private var safeTopPx = 0
  private var safeBottomPx = 0

  internal fun currentWebView(): WebView? = webView

  private val widgetRefreshHandler = Handler(Looper.getMainLooper())
  private var lastSnapshotStamp: Int? = null
  private val widgetRefreshRunnable = object : Runnable {
    override fun run() {
      val stamp = snapshotStamp()
      if (stamp != lastSnapshotStamp) {
        lastSnapshotStamp = stamp
        SakkuWidgetRenderer.updateAll(this@MainActivity)
      }
      widgetRefreshHandler.postDelayed(this, 350L)
    }
  }

  private fun snapshotStamp(): Int? {
    return try {
      val file = File(dataDir, "widget_snapshot.json")
      if (file.exists()) file.readText().hashCode() else null
    } catch (_: Exception) {
      null
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    this.webView = webView
    // Jembatan file native (SAF) untuk Data & Cadangan; fallback web tetap ada di browser.
    val bridge = SakkuFileBridge(this)
    fileBridge = bridge
    webView.addJavascriptInterface(bridge, "SakkuAndroid")

    // Edge-to-edge membuat WebView digambar di belakang status bar/navigation bar.
    // Kirim tinggi inset sistem sebagai CSS variable supaya konten tidak tertutup.
    ViewCompat.setOnApplyWindowInsetsListener(webView) { view, insets ->
      val bars = insets.getInsets(
        WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout(),
      )
      safeTopPx = bars.top
      safeBottomPx = bars.bottom
      (view as? WebView)?.let { injectSafeArea(it) }
      insets
    }
    ViewCompat.requestApplyInsets(webView)

    // Dokumen WebView belum tentu siap saat inset pertama dikirim.
    for (delay in longArrayOf(120, 350, 800, 1500, 2500)) {
      webView.postDelayed({ injectSafeArea(webView) }, delay)
    }
  }

  private fun injectSafeArea(webView: WebView) {
    val density = resources.displayMetrics.density.takeIf { it > 0f } ?: 1f
    val top = safeTopPx / density
    val bottom = safeBottomPx / density
    val js = "(function(){var s=document.documentElement.style;" +
      "s.setProperty('--safe-top','${top}px');" +
      "s.setProperty('--safe-bottom','${bottom}px');})()"
    webView.evaluateJavascript(js, null)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
  }

  override fun onResume() {
    super.onResume()
    SakkuWidgetRenderer.updateAll(this)
    // Polling ringan file snapshot: setiap perubahan tema, privasi, atau data di app
    // langsung me-refresh widget tanpa menunggu activity ditutup.
    lastSnapshotStamp = snapshotStamp()
    widgetRefreshHandler.removeCallbacks(widgetRefreshRunnable)
    widgetRefreshHandler.postDelayed(widgetRefreshRunnable, 350L)
    // Transaksi dari dialog native menulis lewat Rust core yang sama;
    // minta UI memuat ulang data saat aplikasi kembali ke depan.
    webView?.let { view ->
      view.post {
        view.evaluateJavascript("window.dispatchEvent(new Event('sakku-resume'))", null)
      }
    }
  }

  override fun onStop() {
    super.onStop()
    widgetRefreshHandler.removeCallbacks(widgetRefreshRunnable)
    // Setiap kali aplikasi ditinggalkan, widget membaca snapshot terbaru.
    SakkuWidgetRenderer.updateAll(this)
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    // settings.theme == System: ikuti perubahan dark mode sistem.
    SakkuWidgetRenderer.updateAll(this)
  }

}
