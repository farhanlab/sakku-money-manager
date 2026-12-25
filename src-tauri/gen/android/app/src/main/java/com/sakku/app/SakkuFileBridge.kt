package com.sakku.app

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.provider.OpenableColumns
import android.webkit.JavascriptInterface
import org.json.JSONObject
import com.sakku.app.widget.SakkuWidgetRenderer
import com.sakku.app.widget.WidgetPrivacy

/**
 * Jembatan JS -> native Android untuk Data & Cadangan (SAF).
 * Menyimpan cadangan/CSV lewat ACTION_CREATE_DOCUMENT dan membuka cadangan
 * lewat ACTION_OPEN_DOCUMENT; hasil dikirim balik ke JS lewat
 * window.__sakkuNativeFileResult.
 */
class SakkuFileBridge(private val activity: MainActivity) {
  private data class PendingSave(
    val requestId: String,
    val fileName: String,
    val content: String,
  )

  private var busy = false
  private var pendingSave: PendingSave? = null

  @JavascriptInterface
  fun saveTextFile(filename: String, mimeType: String, content: String, requestId: String) {
    activity.runOnUiThread {
      if (busy) {
        deliver(requestId, JSONObject().put("ok", false).put("error", "Masih ada proses file lain."))
        return@runOnUiThread
      }
      busy = true
      val safeName = filename.trim().ifEmpty { "sakku.txt" }
      val safeMime = mimeType.substringBefore(';').trim().ifEmpty { "text/plain" }
      pendingSave = PendingSave(requestId, safeName, content)
      val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
        addCategory(Intent.CATEGORY_OPENABLE)
        type = safeMime
        putExtra(Intent.EXTRA_TITLE, safeName)
      }
      try {
        activity.launchActivityForResult(intent) { result ->
          val pending = pendingSave
          pendingSave = null
          if (pending == null) {
            busy = false
            return@launchActivityForResult
          }
          val uri = result?.data?.data
          if (result?.resultCode != Activity.RESULT_OK || uri == null) {
            busy = false
            deliver(pending.requestId, JSONObject().put("ok", false).put("canceled", true))
            return@launchActivityForResult
          }
          val contentToWrite = pending.content
          Thread {
            try {
              val output = (
                try {
                  activity.contentResolver.openOutputStream(uri, "wt")
                } catch (_: Exception) {
                  null
                }
                ) ?: activity.contentResolver.openOutputStream(uri, "w")
                ?: throw IllegalStateException("OutputStream tidak tersedia.")
              output.bufferedWriter(Charsets.UTF_8).use { writer -> writer.write(contentToWrite) }
              deliver(
                pending.requestId,
                JSONObject().put("ok", true).put("fileName", pending.fileName),
              )
            } catch (_: Exception) {
              deliver(
                pending.requestId,
                JSONObject().put("ok", false).put("error", "Gagal menyimpan file."),
              )
            } finally {
              activity.runOnUiThread { busy = false }
            }
          }.start()
        }
      } catch (_: Exception) {
        pendingSave = null
        busy = false
        deliver(requestId, JSONObject().put("ok", false).put("error", "Gagal membuka penyimpanan."))
      }
    }
  }

  @JavascriptInterface
  fun openTextFile(requestId: String) {
    activity.runOnUiThread {
      if (busy) {
        deliver(requestId, JSONObject().put("ok", false).put("error", "Masih ada proses file lain."))
        return@runOnUiThread
      }
      busy = true
      val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
        addCategory(Intent.CATEGORY_OPENABLE)
        type = "*/*"
        putExtra(
          Intent.EXTRA_MIME_TYPES,
          arrayOf("application/json", "text/json", "text/plain", "application/octet-stream"),
        )
      }
      try {
        activity.launchActivityForResult(intent) { result ->
          val uri = result?.data?.data
          if (result?.resultCode != Activity.RESULT_OK || uri == null) {
            busy = false
            deliver(requestId, JSONObject().put("ok", false).put("canceled", true))
            return@launchActivityForResult
          }
          Thread {
            try {
              val input = activity.contentResolver.openInputStream(uri)
                ?: throw IllegalStateException("InputStream tidak tersedia.")
              val content = input.bufferedReader(Charsets.UTF_8).use { reader ->
                readTextLimited(reader, MAX_BACKUP_CHARS)
              }
              val name = displayName(uri) ?: "cadangan.json"
              deliver(
                requestId,
                JSONObject()
                  .put("ok", true)
                  .put("fileName", name)
                  .put("content", content),
              )
            } catch (_: Exception) {
              deliver(
                requestId,
                JSONObject().put("ok", false).put("error", "File tidak bisa dibaca."),
              )
            } finally {
              activity.runOnUiThread { busy = false }
            }
          }.start()
        }
      } catch (_: Exception) {
        busy = false
        deliver(requestId, JSONObject().put("ok", false).put("error", "Gagal membuka file."))
      }
    }
  }

  @JavascriptInterface
  fun resetWidgetState() {
    activity.runOnUiThread {
      WidgetPrivacy.reset(activity)
      SakkuWidgetRenderer.updateAll(activity)
    }
  }

  private fun readTextLimited(reader: java.io.Reader, maxChars: Int): String {
    val out = StringBuilder()
    val buffer = CharArray(8192)
    var total = 0
    while (true) {
      val read = reader.read(buffer)
      if (read < 0) break
      total += read
      if (total > maxChars) throw IllegalStateException("File terlalu besar.")
      out.append(buffer, 0, read)
    }
    return out.toString()
  }

  private fun displayName(uri: Uri): String? {
    return try {
      activity.contentResolver
        .query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)
        ?.use { cursor ->
          if (!cursor.moveToFirst()) return@use null
          val index = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
          if (index >= 0) cursor.getString(index) else null
        }
    } catch (_: Exception) {
      null
    } ?: uri.lastPathSegment?.substringAfterLast('/')
  }

  private fun deliver(requestId: String, payload: JSONObject) {
    payload.put("requestId", requestId)
    val message = payload.toString()
    activity.runOnUiThread {
      val webView = activity.currentWebView() ?: return@runOnUiThread
      webView.evaluateJavascript(
        "window.__sakkuNativeFileResult && window.__sakkuNativeFileResult(" +
          JSONObject.quote(message) + ")",
        null,
      )
    }
  }

  companion object {
    private const val MAX_BACKUP_CHARS = 30_000_000
  }
}
