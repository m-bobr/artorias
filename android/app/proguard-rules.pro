# Keep MainActivity and JS bridge entry points for release R8 minification
-keep class com.artorias.health.MainActivity { *; }
-keepclassmembers class com.artorias.health.MainActivity$ArtoriasBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes *Annotation*,JavascriptInterface
