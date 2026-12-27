package org.example.cvset

import android.os.Bundle
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import com.getcapacitor.BridgeActivity
import com.getcapacitor.WebViewListener
import org.example.cvset.compiler.CompilerPlugin
import org.example.cvset.exchange.ExchangePlugin
import org.example.cvset.storage.StoragePlugin

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(CompilerPlugin::class.java)
        registerPlugin(StoragePlugin::class.java)
        registerPlugin(ExchangePlugin::class.java)
        bridgeBuilder.addWebViewListener(RestartWithNewPage())
        super.onCreate(savedInstanceState)
        onBackPressedDispatcher.addCallback(this, GoBackInsideThePage())
    }

    /**
     * Capacitor leaves the app instead. The address of every screen above the
     * list has a part after the #, see src/features/route.ts. The page itself
     * goes back: WebView.goBack skips screens that were opened without a
     * touch, such as those the page opens again after a restart.
     */
    private inner class GoBackInsideThePage : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
            val webView = bridge?.webView
            val screen = webView?.url.orEmpty().substringAfter('#', "")
            if (screen.isNotEmpty()) {
                webView?.evaluateJavascript("history.back()", null)
            } else {
                isEnabled = false
                onBackPressedDispatcher.onBackPressed()
                isEnabled = true
            }
        }
    }

    /**
     * The page runs in its own process, which Android ends when memory is
     * short. Without an answer to that, Android ends the whole app as well.
     */
    private inner class RestartWithNewPage : WebViewListener() {
        override fun onRenderProcessGone(
            webView: WebView,
            detail: RenderProcessGoneDetail,
        ): Boolean {
            recreate()
            return true
        }
    }
}
