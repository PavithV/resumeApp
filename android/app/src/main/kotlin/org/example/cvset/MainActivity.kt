package org.example.cvset

import android.os.Bundle
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebView
import com.getcapacitor.BridgeActivity
import com.getcapacitor.WebViewListener
import org.example.cvset.compiler.CompilerPlugin

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(CompilerPlugin::class.java)
        bridgeBuilder.addWebViewListener(RestartWithNewPage())
        super.onCreate(savedInstanceState)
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
