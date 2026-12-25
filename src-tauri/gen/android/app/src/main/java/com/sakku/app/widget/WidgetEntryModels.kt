package com.sakku.app.widget

import org.json.JSONArray
import org.json.JSONObject

internal data class WalletOption(val id: String, val name: String, val balance: Long?)

internal data class CategoryOption(val id: String, val name: String, val kind: String)

internal data class WidgetEntryOptions(
  val theme: String,
  val wallets: List<WalletOption>,
  val categories: List<CategoryOption>,
  val lastWalletId: String,
)

internal object WidgetEntryOptionsParser {
  fun parse(raw: String): WidgetEntryOptions {
    val json = JSONObject(raw)
    if (!json.optBoolean("ok", false)) {
      throw IllegalStateException(json.optString("error", "Data Sakku belum siap."))
    }
    val walletsJson = json.optJSONArray("wallets") ?: JSONArray()
    val wallets = mutableListOf<WalletOption>()
    for (index in 0 until walletsJson.length()) {
      val item = walletsJson.optJSONObject(index) ?: continue
      val id = item.optString("id", "").trim()
      val name = item.optString("name", "").trim()
      val balance = if (item.has("balance") && !item.isNull("balance")) item.optLong("balance") else null
      if (id.isNotEmpty() && name.isNotEmpty()) wallets.add(WalletOption(id, name, balance))
    }
    val categoriesJson = json.optJSONArray("categories") ?: JSONArray()
    val categories = mutableListOf<CategoryOption>()
    for (index in 0 until categoriesJson.length()) {
      val item = categoriesJson.optJSONObject(index) ?: continue
      val id = item.optString("id", "").trim()
      val name = item.optString("name", "").trim()
      val categoryKind = item.optString("kind", "Expense")
      if (id.isNotEmpty() && name.isNotEmpty()) {
        categories.add(CategoryOption(id, name, categoryKind))
      }
    }
    return WidgetEntryOptions(
      theme = json.optString("theme", "Light"),
      wallets = wallets,
      categories = categories,
      lastWalletId = json.optString("last_wallet_id", "").trim(),
    )
  }
}
