package com.eyeoverthink.picogate

import android.annotation.SuppressLint
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.appcompat.app.AppCompatActivity
import org.json.JSONArray
import org.json.JSONObject

class MainActivity : AppCompatActivity() {

    private class NativeSpatialBridge {
        @JavascriptInterface
        fun evaluateAction(
            panelId: String,
            x: Double,
            y: Double,
            z: Double,
            twoHandConfirmed: Boolean,
            pinnedKey: String,
        ): String {
            val res = SpatialSafetyGate.evaluate(panelId, x, y, z, twoHandConfirmed, pinnedKey)
            return JSONObject().apply {
                put("ok", res.ok)
                put("gate", res.gate)
                put("panelId", res.panelId)
                put("violations", JSONArray(res.violations))
                put("sha256Hex", res.sha256Hex)
                put("runtime", "kotlin-android-pico")
            }.toString()
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = true
            addJavascriptInterface(NativeSpatialBridge(), "PicoSpatialGate")
            loadUrl("file:///android_asset/index.html")
        }
        setContentView(webView)
    }
}
