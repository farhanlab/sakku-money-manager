package com.sakku.app.widget

import android.app.Activity
import android.graphics.Color
import android.text.InputFilter
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.GridLayout
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/** Builder tampilan native dialog popup widget; state dan I/O tetap di Activity. */
internal class WidgetEntryUi(
  private val activity: Activity,
  private val style: WidgetEntryStyle,
  private val onClose: () -> Unit,
  private val onKindSelected: (String) -> Unit,
  private val onKey: (String) -> Unit,
  private val onWalletSelected: (WalletOption) -> Unit,
  private val onCategorySelected: (CategoryOption) -> Unit,
  private val onSave: () -> Unit,
) {
  private lateinit var tabExpense: TextView
  private lateinit var tabIncome: TextView
  private lateinit var amountText: TextView
  private lateinit var walletRow: LinearLayout
  private lateinit var categoryRow: LinearLayout
  private lateinit var noteInput: EditText
  private lateinit var warningText: TextView
  private lateinit var errorText: TextView
  private lateinit var saveButton: TextView

  fun buildRoot(): View {
    val root = FrameLayout(activity).apply { setBackgroundColor(Color.TRANSPARENT) }
    root.setOnApplyWindowInsetsListener { view, insets ->
      @Suppress("DEPRECATION")
      view.setPadding(
        style.dpInt(16),
        style.dpInt(16) + insets.systemWindowInsetTop,
        style.dpInt(16),
        style.dpInt(16) + insets.systemWindowInsetBottom,
      )
      insets
    }

    val scroll = ScrollView(activity).apply {
      isFillViewport = false
      clipToPadding = false
    }
    val card = LinearLayout(activity).apply {
      orientation = LinearLayout.VERTICAL
      background = style.neoBackground(style.surface, 16f, 3f, 4f)
      setPadding(style.dpInt(18), style.dpInt(18), style.dpInt(18), style.dpInt(18))
    }
    val cardParams = FrameLayout.LayoutParams(
      ViewGroup.LayoutParams.MATCH_PARENT,
      ViewGroup.LayoutParams.WRAP_CONTENT,
    ).apply {
      topMargin = style.dpInt(12)
      bottomMargin = style.dpInt(12)
    }
    scroll.addView(card, cardParams)

    val header = LinearLayout(activity).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
    }
    header.addView(
      style.textView("Catat Cepat", 20f).apply {
        layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
      },
    )
    header.addView(
      style.textView("×", 24f).apply {
        gravity = Gravity.CENTER
        background = style.neoBackground(style.container, 12f, 2.5f, 2f)
        layoutParams = LinearLayout.LayoutParams(style.dpInt(42), style.dpInt(42))
        setOnClickListener { onClose() }
        contentDescription = "Tutup"
      },
    )
    card.addView(header)

    val tabs = LinearLayout(activity).apply {
      orientation = LinearLayout.HORIZONTAL
      weightSum = 2f
    }
    tabExpense = style.textView("Pengeluaran", 14f).apply {
      gravity = Gravity.CENTER
      layoutParams = LinearLayout.LayoutParams(0, style.dpInt(48), 1f).apply {
        rightMargin = style.dpInt(4)
      }
      setOnClickListener { onKindSelected("Expense") }
    }
    tabIncome = style.textView("Pemasukan", 14f).apply {
      gravity = Gravity.CENTER
      layoutParams = LinearLayout.LayoutParams(0, style.dpInt(48), 1f).apply {
        leftMargin = style.dpInt(4)
      }
      setOnClickListener { onKindSelected("Income") }
    }
    tabs.addView(tabExpense)
    tabs.addView(tabIncome)
    card.addView(
      tabs,
      LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT,
      ).apply { topMargin = style.dpInt(12) },
    )

    amountText = style.textView("Rp 0", 30f).apply {
      gravity = Gravity.END or Gravity.CENTER_VERTICAL
      background = style.neoBackground(style.container, 12f, 2.5f, 0f)
      setPadding(style.dpInt(12), style.dpInt(12), style.dpInt(12), style.dpInt(12))
      minHeight = style.dpInt(64)
    }
    card.addView(
      amountText,
      LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT,
      ).apply { topMargin = style.dpInt(10) },
    )

    val keypad = GridLayout(activity).apply {
      columnCount = 3
      alignmentMode = GridLayout.ALIGN_BOUNDS
    }
    val keys = listOf("1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "⌫")
    for (key in keys) {
      val isYellow = key == "000"
      val keyView = style.textView(
        key,
        16f,
        color = if (isYellow) style.accentInk else style.ink,
      ).apply {
        gravity = Gravity.CENTER
        background = style.neoBackground(
          if (isYellow) style.yellow else style.container,
          12f,
          2.5f,
          2f,
        )
        setOnClickListener { onKey(key) }
      }
      val params = GridLayout.LayoutParams().apply {
        width = 0
        height = style.dpInt(44)
        columnSpec = GridLayout.spec(GridLayout.UNDEFINED, 1f)
        setMargins(style.dpInt(3), style.dpInt(3), style.dpInt(3), style.dpInt(3))
      }
      keypad.addView(keyView, params)
    }
    card.addView(
      keypad,
      LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT,
      ).apply { topMargin = style.dpInt(8) },
    )

    card.addView(sectionLabel("Dompet", style.dpInt(10)))
    walletRow = LinearLayout(activity).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
    }
    val walletScroll = HorizontalScrollView(activity).apply {
      isHorizontalScrollBarEnabled = false
      addView(
        walletRow,
        FrameLayout.LayoutParams(
          ViewGroup.LayoutParams.WRAP_CONTENT,
          ViewGroup.LayoutParams.WRAP_CONTENT,
        ),
      )
    }
    card.addView(
      walletScroll,
      LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT,
      ).apply { topMargin = style.dpInt(6) },
    )

    card.addView(sectionLabel("Kategori", style.dpInt(10)))
    categoryRow = LinearLayout(activity).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
    }
    val categoryScroll = HorizontalScrollView(activity).apply {
      isHorizontalScrollBarEnabled = false
      addView(
        categoryRow,
        FrameLayout.LayoutParams(
          ViewGroup.LayoutParams.WRAP_CONTENT,
          ViewGroup.LayoutParams.WRAP_CONTENT,
        ),
      )
    }
    card.addView(
      categoryScroll,
      LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT,
      ).apply { topMargin = style.dpInt(6) },
    )

    noteInput = EditText(activity).apply {
      hint = "Catatan (opsional)"
      textSize = 14f
      setTypeface(style.jakartaSemi)
      setTextColor(style.ink)
      setHintTextColor(style.muted)
      filters = arrayOf(InputFilter.LengthFilter(200))
      maxLines = 1
      setSingleLine(true)
      background = style.neoBackground(style.container, 12f, 2.5f, 0f)
      setPadding(style.dpInt(12), style.dpInt(10), style.dpInt(12), style.dpInt(10))
      minHeight = style.dpInt(44)
    }
    card.addView(
      noteInput,
      LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT,
      ).apply { topMargin = style.dpInt(10) },
    )

    warningText = style.textView("", 12f, color = style.accentInk).apply {
      visibility = View.GONE
      background = style.neoBackground(style.blush, 10f, 2f, 0f)
      setPadding(style.dpInt(10), style.dpInt(8), style.dpInt(10), style.dpInt(8))
      maxLines = 2
    }
    card.addView(
      warningText,
      LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT,
      ).apply { topMargin = style.dpInt(10) },
    )

    errorText = style.textView("", 12f, color = style.errorColor).apply {
      visibility = View.GONE
    }
    card.addView(
      errorText,
      LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT,
      ).apply { topMargin = style.dpInt(8) },
    )

    saveButton = style.textView("Simpan", 15f, color = style.accentInk).apply {
      gravity = Gravity.CENTER
      background = style.neoBackground(style.yellow, 12f, 2.5f, 3f)
      setOnClickListener { onSave() }
    }
    card.addView(
      saveButton,
      LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        style.dpInt(48),
      ).apply { topMargin = style.dpInt(10) },
    )

    root.addView(
      scroll,
      FrameLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.MATCH_PARENT,
      ),
    )
    return root
  }

  private fun sectionLabel(text: String, topMargin: Int): TextView =
    style.textView(text, 12f).apply {
      layoutParams = LinearLayout.LayoutParams(
        ViewGroup.LayoutParams.MATCH_PARENT,
        ViewGroup.LayoutParams.WRAP_CONTENT,
      ).apply { this.topMargin = topMargin }
    }

  fun updateTabs(expenseActive: Boolean) {
    tabExpense.background = style.neoBackground(
      if (expenseActive) style.coral else style.container,
      12f,
      2.5f,
      if (expenseActive) 3f else 0f,
    )
    tabIncome.background = style.neoBackground(
      if (!expenseActive) style.mint else style.container,
      12f,
      2.5f,
      if (!expenseActive) 3f else 0f,
    )
    tabExpense.setTextColor(if (expenseActive) style.accentInk else style.ink)
    tabIncome.setTextColor(if (!expenseActive) style.accentInk else style.ink)
  }

  fun setWarningVisible(visible: Boolean) {
    warningText.visibility = if (visible) View.VISIBLE else View.GONE
    if (visible) warningText.text = "Saldo dompet bakal minus. Tetap bisa disimpan."
  }

  fun renderWallets(wallets: List<WalletOption>, selectedId: String?) {
    walletRow.removeAllViews()
    for (wallet in wallets) {
      val active = wallet.id == selectedId
      val chip = style.textView(
        wallet.name,
        12f,
        color = if (active) style.accentInk else style.ink,
      ).apply {
        gravity = Gravity.CENTER
        background = style.neoBackground(
          if (active) style.yellow else style.container,
          999f,
          2f,
          if (active) 2f else 0f,
        )
        setPadding(style.dpInt(12), 0, style.dpInt(12), 0)
        layoutParams = LinearLayout.LayoutParams(
          ViewGroup.LayoutParams.WRAP_CONTENT,
          style.dpInt(38),
        ).apply { rightMargin = style.dpInt(6) }
        setOnClickListener { onWalletSelected(wallet) }
      }
      walletRow.addView(chip)
    }
  }

  fun renderCategories(categories: List<CategoryOption>, selectedId: String?) {
    categoryRow.removeAllViews()
    for (category in categories) {
      val active = category.id == selectedId
      val chip = style.textView(
        category.name,
        12f,
        color = if (active) style.accentInk else style.ink,
      ).apply {
        gravity = Gravity.CENTER
        background = style.neoBackground(
          if (active) style.yellow else style.container,
          999f,
          2f,
          if (active) 2f else 0f,
        )
        setPadding(style.dpInt(12), 0, style.dpInt(12), 0)
        layoutParams = LinearLayout.LayoutParams(
          ViewGroup.LayoutParams.WRAP_CONTENT,
          style.dpInt(38),
        ).apply { rightMargin = style.dpInt(6) }
        setOnClickListener { onCategorySelected(category) }
      }
      categoryRow.addView(chip)
    }
  }

  fun setAmountText(text: String) {
    amountText.text = text
  }

  fun noteText(): String = noteInput.text?.toString().orEmpty()

  fun showError(message: String) {
    errorText.text = message
    errorText.visibility = View.VISIBLE
  }

  fun clearError() {
    errorText.visibility = View.GONE
  }

  fun setSaveBusy(busy: Boolean) {
    saveButton.isEnabled = !busy
    saveButton.alpha = if (busy) 0.6f else 1f
  }
}
