package com.example.data.macro

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

class IA22AdbBroadcastReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context?, intent: Intent?) {
        if (intent?.action == ACTION_IA22_SESSION) {
            val operator = intent.getStringExtra("operator") ?: "M.I. ZOUBIROU"
            val node = intent.getStringExtra("node") ?: "S24"
            _lastBroadcast.value = "IA22_MASTER_SESSION_ACTIVE [$operator // $node]"
        }
    }

    companion object {
        const val ACTION_IA22_SESSION = "com.example.audiosynchub.IA22_SESSION_ACTIVE"
        private val _lastBroadcast = MutableStateFlow("Prêt — En attente du signal ADB")
        val lastBroadcast: StateFlow<String> = _lastBroadcast.asStateFlow()
    }
}
