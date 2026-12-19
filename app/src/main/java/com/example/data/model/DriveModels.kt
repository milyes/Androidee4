package com.example.data.model

data class RemoteDriveFile(
    val id: String,
    val name: String,
    val sizeBytes: Long,
    val modifiedTime: String,
    val mimeType: String,
    val webViewLink: String? = null
)

data class DriveStorageQuota(
    val usageInDriveBytes: Long = 0L,
    val limitBytes: Long = 0L
)

data class GoogleAccountState(
    val email: String = "1976ilies@gmail.com",
    val displayName: String = "1976ilies",
    val isSignedIn: Boolean = false,
    val hasDriveAccessToken: Boolean = false,
    val hasWriteScope: Boolean = false,
    val grantedScopes: List<String> = emptyList(),
    val statusMessage: String = "Non connecté — Authentifiez Google OAuth2",
    val lastError: String? = null
)

data class RealDeviceParameters(
    val realMicrophoneDirect: Boolean = true,
    val realHardwareDac: Boolean = true,
    val realSilenceVAD: Boolean = true,
    val realRcloneExecution: Boolean = true,
    val realGoogleAuthOAuth: Boolean = true,
    val realAutoCloudSync: Boolean = true,
    val realTermuxSocket: Boolean = true,
    val realExponentialRetry: Boolean = true,
    val realStorageAccess: Boolean = true
) {
    val allEnabled: Boolean
        get() = realMicrophoneDirect &&
            realHardwareDac &&
            realSilenceVAD &&
            realRcloneExecution &&
            realGoogleAuthOAuth &&
            realAutoCloudSync &&
            realTermuxSocket &&
            realExponentialRetry &&
            realStorageAccess
}

data class RcloneSyncConfig(
    val remoteName: String = "gdrive",
    val remoteFolder: String = "/Z-CORE/Captures/",
    val localFolder: String = "recordings/",
    val bwlimit: String = "10M",
    val transfers: Int = 4,
    val dryRun: Boolean = false
)

data class RecorderState(
    val isRecording: Boolean = false,
    val isPaused: Boolean = false,
    val isAutoPausedBySilence: Boolean = false,
    val isSilenceDetectionEnabled: Boolean = true,
    val durationSeconds: Int = 0,
    val liveAmplitudes: List<Float> = emptyList(),
    val recordingName: String = "enregistrement_ghost_vocal",
    val activeFilePath: String? = null,
    val isForegroundServiceRunning: Boolean = false,
    val errorMessage: String? = null
)

data class PlayerState(
    val playingRecordingId: Long? = null,
    val isPlaying: Boolean = false,
    val currentPositionSeconds: Int = 0,
    val totalDurationSeconds: Int = 0,
    val playbackSpeed: Float = 1.0f
)

data class Ia22SessionStatus(
    val isSessionActive: Boolean = false,
    val operatorName: String = "M.I. ZOUBIROU",
    val deviceNode: String = "S24",
    val tunnelUrl: String = "https://retailers-mitchell-customs-rotation.trycloudflare.com",
    val isTunnelActive: Boolean = false,
    val tunnelStatus: String = "Non vérifié",
    val lastBroadcastMessage: String = "Prêt — En attente du signal ADB"
)
