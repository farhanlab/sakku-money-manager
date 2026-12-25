package com.sakku.app.widget

import android.app.Activity
import android.os.Bundle
import android.os.SystemClock
import android.view.WindowManager
import android.widget.Toast
import org.json.JSONObject

/**
 * Native translucent popup Dialog Activity untuk tombol - Pengeluaran / + Pemasukan
 * widget 4x2 wide. Tanpa WebView; tema mengikuti settings.theme aplikasi
 * (Light/Dark/System) dan transaksi disimpan atomik lewat JNI ke Rust core.
 */
class WidgetEntryActivity : Activity() {
  companion object {
    private var lastLaunchAt = 0L
  }

  private lateinit var style: WidgetEntryStyle
  private lateinit var ui: WidgetEntryUi

  private var wallets: List<WalletOption> = emptyList()
  private var categories: List<CategoryOption> = emptyList()
  private var kind: String = "Expense"
  private var selectedWalletId: String? = null
  private var selectedCategoryId: String? = null
  private var digits: String = ""
  private var saveInProgress = false
  private var lastSaveAt = 0L

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val now = SystemClock.elapsedRealtime()
    if (now - lastLaunchAt < 450L) {
      finish()
      return
    }
    lastLaunchAt = now

    @Suppress("DEPRECATION")
    window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
    setFinishOnTouchOutside(true)

    kind = when (intent.getStringExtra(SakkuWidgetRenderer.EXTRA_KIND)) {
      "Income", "income", "Pemasukan", "pemasukan" -> "Income"
      else -> "Expense"
    }

    style = WidgetEntryStyle(this)
    if (!loadOptions()) return
    ui = WidgetEntryUi(
      activity = this,
      style = style,
      onClose = { finish() },
      onKindSelected = { setKind(it) },
      onKey = { handleKey(it) },
      onWalletSelected = { selectWallet(it) },
      onCategorySelected = { selectCategory(it) },
      onSave = { save() },
    )
    setContentView(ui.buildRoot())
    updateTabs()
    rebuildWallets()
    rebuildCategories()
    updateAmount()
  }

  private fun loadOptions(): Boolean {
    return try {
      val options = WidgetEntryOptionsParser.parse(
        WidgetNative.widgetOptions(dataDir.absolutePath),
      )
      style.applyTheme(options.theme)
      wallets = options.wallets
      categories = options.categories
      if (wallets.isEmpty()) {
        failAndFinish("Belum ada dompet aktif.")
        return false
      }
      val ids = wallets.map { it.id }.toSet()
      selectedWalletId = if (options.lastWalletId in ids) {
        options.lastWalletId
      } else {
        wallets.firstOrNull()?.id
      }
      true
    } catch (error: Exception) {
      failAndFinish(error.message ?: "Data Sakku belum bisa dimuat.")
      false
    }
  }

  private fun failAndFinish(message: String) {
    Toast.makeText(applicationContext, message, Toast.LENGTH_SHORT).show()
    finish()
  }

  private fun updateTabs() {
    ui.updateTabs(kind == "Expense")
  }

  private fun setKind(next: String) {
    if (kind == next) return
    kind = next
    selectedCategoryId = null
    ui.clearError()
    updateTabs()
    rebuildCategories()
    updateOverdraftWarning()
  }

  private fun updateOverdraftWarning() {
    val amount = digits.toLongOrNull() ?: 0L
    val wallet = wallets.firstOrNull { it.id == selectedWalletId }
    val balance = wallet?.balance
    val showWarning = kind == "Expense" && amount > 0L && balance != null && balance < amount
    ui.setWarningVisible(showWarning)
  }

  private fun rebuildWallets() {
    ui.renderWallets(wallets, selectedWalletId)
  }

  private fun rebuildCategories() {
    val filtered = categories.filter { it.kind == kind }
    if (filtered.none { it.id == selectedCategoryId }) {
      selectedCategoryId = filtered.firstOrNull()?.id
    }
    ui.renderCategories(filtered, selectedCategoryId)
  }

  private fun selectWallet(wallet: WalletOption) {
    selectedWalletId = wallet.id
    ui.clearError()
    rebuildWallets()
    updateOverdraftWarning()
  }

  private fun selectCategory(category: CategoryOption) {
    selectedCategoryId = category.id
    ui.clearError()
    rebuildCategories()
  }

  private fun handleKey(key: String) {
    when (key) {
      "⌫" -> digits = digits.dropLast(1)
      "000" -> if (digits.isNotEmpty() && digits.length + 3 <= 12) digits += "000"
      else -> if (digits.length < 12) {
        if (!(digits.isEmpty() && key == "0")) digits += key
      }
    }
    ui.clearError()
    updateAmount()
  }

  private fun updateAmount() {
    ui.setAmountText(SakkuWidgetRenderer.formatRupiah(digits.toLongOrNull() ?: 0L))
    updateOverdraftWarning()
  }

  private fun showError(message: String) {
    ui.showError(message)
  }

  private fun save() {
    if (saveInProgress) return
    val now = SystemClock.elapsedRealtime()
    if (now - lastSaveAt < 450L) return
    val amount = digits.toLongOrNull() ?: 0L
    if (amount <= 0L) {
      showError("Nominal wajib lebih dari 0.")
      return
    }
    val walletId = selectedWalletId
    if (walletId.isNullOrBlank()) {
      showError("Belum ada dompet aktif.")
      return
    }
    val categoryId = selectedCategoryId
    if (categoryId.isNullOrBlank()) {
      showError("Pilih kategori dulu.")
      return
    }
    val note = ui.noteText().trim()
    if (note.length > 200) {
      showError("Catatan maksimal 200 karakter.")
      return
    }
    lastSaveAt = now
    saveInProgress = true
    ui.setSaveBusy(true)
    val dataDirValue = dataDir.absolutePath
    val kindValue = kind
    Thread {
      val result = try {
        WidgetNative.widgetSaveTransaction(
          dataDirValue,
          kindValue,
          amount,
          walletId,
          categoryId,
          note,
        )
      } catch (error: Exception) {
        JSONObject()
          .put("ok", false)
          .put("error", error.message ?: "Gagal menyimpan transaksi.")
          .toString()
      }
      runOnUiThread {
        if (isFinishing) return@runOnUiThread
        try {
          val json = JSONObject(result)
          if (json.optBoolean("ok", false)) {
            val message = json.optString("message", "Tercatat.")
            Toast.makeText(applicationContext, message, Toast.LENGTH_SHORT).show()
            SakkuWidgetRenderer.updateAll(this)
            finish()
          } else {
            saveInProgress = false
            ui.setSaveBusy(false)
            showError(json.optString("error", "Gagal menyimpan transaksi."))
          }
        } catch (_: Exception) {
          saveInProgress = false
          ui.setSaveBusy(false)
          showError("Gagal menyimpan transaksi.")
        }
      }
    }.start()
  }
}
