# Aturan R8/ProGuard Sakku.
# Widget, Activity, dan nama native JNI dipertahankan agar tidak diobfuskasi/dihapus.
-keep class com.sakku.app.widget.** { *; }
-keep class com.sakku.app.MainActivity { *; }
-keepclasseswithmembernames class com.sakku.app.widget.WidgetNative { native <methods>; }
