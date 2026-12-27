package org.example.cvset

import android.os.Bundle
import com.getcapacitor.BridgeActivity
import org.example.cvset.compiler.CompilerPlugin

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(CompilerPlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}
