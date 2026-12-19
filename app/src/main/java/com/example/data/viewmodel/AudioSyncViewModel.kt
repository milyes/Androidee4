package com.example.data.viewmodel

import android.app.Activity
import android.app.Application
import android.content.Intent
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.audio.AudioPlayerManager
import com.example.data.audio.AudioRecorderService
import com.example.data.macro.IA22AdbBroadcastReceiver
import com.example.data.model.AudioRecording
import com.example.data.model.CommandMacro
import com.example.data.model.Contact
import com.example.data.model.DriveStorageQuota
import com.example.data.model.GoogleAccountState
import com.example.data.model.Ia22SessionStatus
import com.example.data.model.PlayerState
import com.example.data.model.RcloneSyncConfig
import com.example.data.model.RealDeviceParameters
import com.example.data.model.RecorderState
import com.example.data.model.RemoteDriveFile
import com.example.data.model.SyncLog
import com.example.data.repository.AudioSyncRepository
import com.example.data.sync.GoogleAuthAndDriveService
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

class AudioSyncViewModel(application: Application) : AndroidViewModel(application) {

    private val appContext = application.applicationContext
    private val repository = AudioSyncRepository(appContext)
    private val playerManager = AudioPlayerManager()
    val googleService = GoogleAuthAndDriveService(appContext)

    val recordings: StateFlow<List<AudioRecording>> = repository.recordingsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val syncLogs: StateFlow<List<SyncLog>> = repository.syncLogsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val contacts: StateFlow<List<Contact>> = repository.contactsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val macros: StateFlow<List<CommandMacro>> = repository.macrosFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val recorderState: StateFlow<RecorderState> = AudioRecorderService.state
    val playerState: StateFlow<PlayerState> = playerManager.playerState

    private val _googleAccount = MutableStateFlow(GoogleAccountState())
    val googleAccount: StateFlow<GoogleAccountState> = _googleAccount.asStateFlow()

    private val _remoteDriveFiles = MutableStateFlow<List<RemoteDriveFile>>(emptyList())
    val remoteDriveFiles: StateFlow<List<RemoteDriveFile>> = _remoteDriveFiles.asStateFlow()

    private val _driveQuota = MutableStateFlow<DriveStorageQuota?>(null)
    val driveQuota: StateFlow<DriveStorageQuota?> = _driveQuota.asStateFlow()

    private val _isFetchingDrive = MutableStateFlow(false)
    val isFetchingDrive: StateFlow<Boolean> = _isFetchingDrive.asStateFlow()

    private val _isSyncingAll = MutableStateFlow(false)
    val isSyncingAll: StateFlow<Boolean> = _isSyncingAll.asStateFlow()

    private val _realParams = MutableStateFlow(RealDeviceParameters())
    val realParams: StateFlow<RealDeviceParameters> = _realParams.asStateFlow()

    private val _rcloneConfig = MutableStateFlow(RcloneSyncConfig())
    val rcloneConfig: StateFlow<RcloneSyncConfig> = _rcloneConfig.asStateFlow()

    private val _ia22Status = MutableStateFlow(Ia22SessionStatus())
    val ia22Status: StateFlow<Ia22SessionStatus> = _ia22Status.asStateFlow()

    private val _toastMessage = MutableStateFlow<String?>(null)
    val toastMessage: StateFlow<String?> = _toastMessage.asStateFlow()

    private val _pendingConsentIntent = MutableStateFlow<android.content.IntentSender?>(null)
    val pendingConsentIntent: StateFlow<android.content.IntentSender?> = _pendingConsentIntent.asStateFlow()

    private val _isDarkTheme = MutableStateFlow(true)
    val isDarkTheme: StateFlow<Boolean> = _isDarkTheme.asStateFlow()

    init {
        viewModelScope.launch {
            repository.ensureSeeded()
        }
        viewModelScope.launch {
            repository.savedEmailFlow.collect { email ->
                _googleAccount.update { it.copy(email = email) }
            }
        }
        viewModelScope.launch {
            repository.savedNameFlow.collect { name ->
                _googleAccount.update { it.copy(displayName = name) }
            }
        }
        viewModelScope.launch {
            AudioRecorderService.lastCompletedCapture.collect { capture ->
                if (capture != null) {
                    AudioRecorderService.clearCompletedCapture()
                    val rec = AudioRecording(
                        title = capture.title,
                        fileName = capture.fileName,
                        durationSeconds = capture.durationSeconds,
                        fileSizeMb = capture.fileSizeMb,
                        localPath = capture.filePath,
                        cloudPath = "${_rcloneConfig.value.remoteName}:${_rcloneConfig.value.remoteFolder}${capture.fileName}",
                        isSynced = false,
                        syncStatus = "LOCAL_ONLY",
                        sourceStream = "MediaRecorder Hardware MIC",
                        timestamp = System.currentTimeMillis(),
                        waveformData = capture.waveformData,
                        mimeType = "audio/mp4"
                    )
                    repository.insertRecording(rec)
                    showToast("Enregistrement sauvegardé : ${capture.fileName}")
                }
            }
        }
        viewModelScope.launch {
            IA22AdbBroadcastReceiver.lastBroadcast.collect { msg ->
                _ia22Status.update { it.copy(lastBroadcastMessage = msg) }
            }
        }
    }

    fun showToast(msg: String) {
        _toastMessage.value = msg
    }

    fun clearToast() {
        _toastMessage.value = null
    }

    fun toggleTheme() {
        _isDarkTheme.update { !it }
    }

    // --- Recorder Controls ---
    fun setRecordingName(name: String) {
        AudioRecorderService.updateRecordingName(name)
    }

    fun setSilenceDetection(enabled: Boolean) {
        AudioRecorderService.setSilenceDetection(enabled)
        _realParams.update { it.copy(realSilenceVAD = enabled) }
    }

    fun startRecording() {
        val current = recorderState.value
        AudioRecorderService.start(
            context = appContext,
            name = current.recordingName,
            vadEnabled = current.isSilenceDetectionEnabled
        )
    }

    fun pauseRecording() = AudioRecorderService.pause(appContext)
    fun resumeRecording() = AudioRecorderService.resume(appContext)
    fun stopRecording() = AudioRecorderService.stop(appContext)

    // --- Audio Playback ---
    fun togglePlayback(recording: AudioRecording) = playerManager.togglePlayback(recording)
    fun seekPlayback(seconds: Int) = playerManager.seekTo(seconds)
    fun cyclePlaybackSpeed() = playerManager.cycleSpeed()
    fun stopPlayback() = playerManager.stop()

    fun deleteRecording(recording: AudioRecording) {
        if (playerState.value.playingRecordingId == recording.id) {
            playerManager.stop()
        }
        viewModelScope.launch {
            runCatching { File(recording.localPath).delete() }
            repository.deleteRecording(recording.id)
            showToast("Enregistrement supprimé")
        }
    }

    // --- Real Google OAuth 2.0 & Drive API ---
    fun signInWithGoogle(activity: Activity) {
        viewModelScope.launch {
            _googleAccount.update {
                it.copy(statusMessage = "Connexion Google OAuth2 en cours...", lastError = null)
            }
            when (val res = googleService.signInWithGoogle(activity)) {
                is GoogleAuthAndDriveService.AuthResult.SignedIn -> {
                    repository.saveGoogleAccountHint(res.email, res.displayName)
                    if (res.pendingResolution != null) {
                        _pendingConsentIntent.value = res.pendingResolution
                        _googleAccount.update {
                            it.copy(
                                email = res.email,
                                displayName = res.displayName,
                                isSignedIn = true,
                                statusMessage = "Autorisation Google Drive requise..."
                            )
                        }
                    } else {
                        val hasToken = googleService.hasAccessToken()
                        _googleAccount.update {
                            it.copy(
                                email = res.email,
                                displayName = res.displayName,
                                isSignedIn = true,
                                hasDriveAccessToken = hasToken,
                                hasWriteScope = googleService.hasWriteScope(),
                                grantedScopes = res.grantedScopes,
                                statusMessage = if (hasToken) {
                                    "Connecté OAuth2 (Drive API v3 prêt)"
                                } else {
                                    "Compte vérifié — Token Drive en attente"
                                },
                                lastError = null
                            )
                        }
                        if (hasToken) {
                            fetchDriveFiles()
                        }
                    }
                    showToast("Compte Google connecté : ${res.email}")
                }
                is GoogleAuthAndDriveService.AuthResult.Error -> {
                    _googleAccount.update {
                        it.copy(
                            statusMessage = "Connexion OAuth2 interrompue",
                            lastError = res.message
                        )
                    }
                    showToast(res.message)
                }
            }
        }
    }

    fun requestDriveAuthorization(activity: Activity) {
        viewModelScope.launch {
            val current = _googleAccount.value
            val res = googleService.requestDriveAuthorization(
                activity = activity,
                email = current.email,
                displayName = current.displayName
            )
            if (res is GoogleAuthAndDriveService.AuthResult.SignedIn) {
                if (res.pendingResolution != null) {
                    _pendingConsentIntent.value = res.pendingResolution
                } else {
                    val hasToken = googleService.hasAccessToken()
                    _googleAccount.update {
                        it.copy(
                            isSignedIn = true,
                            hasDriveAccessToken = hasToken,
                            hasWriteScope = googleService.hasWriteScope(),
                            grantedScopes = res.grantedScopes,
                            statusMessage = if (hasToken) "Token Drive OAuth2 actif" else "Autorisation requise"
                        )
                    }
                    if (hasToken) fetchDriveFiles()
                }
            }
        }
    }

    fun onDriveConsentActivityResult(data: Intent?, activity: Activity) {
        _pendingConsentIntent.value = null
        val scopes = googleService.handleAuthorizationResultIntent(data, activity)
        val hasToken = googleService.hasAccessToken()
        _googleAccount.update {
            it.copy(
                isSignedIn = true,
                hasDriveAccessToken = hasToken,
                hasWriteScope = googleService.hasWriteScope(),
                grantedScopes = scopes,
                statusMessage = if (hasToken) "Google Drive OAuth2 actif ✓" else "Consentement annulé",
                lastError = if (hasToken) null else "Autorisation Drive non accordée"
            )
        }
        if (hasToken) {
            fetchDriveFiles()
            showToast("Accès Google Drive OAuth2 autorisé ✓")
        }
    }

    fun updateAccountHint(email: String, displayName: String) {
        val cleanEmail = email.trim()
        if (!cleanEmail.contains("@")) {
            showToast("Adresse e-mail invalide")
            return
        }
        val cleanName = displayName.trim().ifEmpty { cleanEmail.substringBefore("@") }
        viewModelScope.launch {
            repository.saveGoogleAccountHint(cleanEmail, cleanName)
            _googleAccount.update { it.copy(email = cleanEmail, displayName = cleanName) }
            showToast("Compte cible défini : $cleanEmail")
        }
    }

    fun signOutGoogle(activity: Activity) {
        viewModelScope.launch {
            googleService.signOut(activity)
            _remoteDriveFiles.value = emptyList()
            _driveQuota.value = null
            _googleAccount.update {
                it.copy(
                    isSignedIn = false,
                    hasDriveAccessToken = false,
                    hasWriteScope = false,
                    grantedScopes = emptyList(),
                    statusMessage = "Déconnecté",
                    lastError = null
                )
            }
            showToast("Compte Google déconnecté")
        }
    }

    fun fetchDriveFiles() {
        viewModelScope.launch {
            _isFetchingDrive.value = true
            val res = googleService.listDriveFiles()
            _isFetchingDrive.value = false
            res.onSuccess { listResult ->
                _remoteDriveFiles.value = listResult.files
                _driveQuota.value = listResult.quota
                _googleAccount.update { it.copy(lastError = null) }
                showToast("${listResult.files.size} fichier(s) chargés depuis Google Drive")
            }.onFailure { err ->
                val msg = err.localizedMessage ?: "Erreur Google Drive API"
                _googleAccount.update { it.copy(lastError = msg) }
                showToast(msg)
            }
        }
    }

    fun syncRecordingToDrive(rec: AudioRecording) {
        viewModelScope.launch {
            val cmd = "gdrive-api upload ${rec.fileName} -> ${_rcloneConfig.value.remoteName}:${_rcloneConfig.value.remoteFolder}"
            repository.updateRecording(rec.copy(syncStatus = "SYNCING"))

            val uploadResult = googleService.uploadAudioFile(
                file = File(rec.localPath),
                mimeType = rec.mimeType
            )

            uploadResult.onSuccess { remoteFile ->
                repository.updateRecording(
                    rec.copy(
                        isSynced = true,
                        syncStatus = "CLOUD_SYNCED",
                        cloudPath = "gdrive:/${remoteFile.name}"
                    )
                )
                _remoteDriveFiles.update { listOf(remoteFile) + it.filterNot { f -> f.id == remoteFile.id } }
                repository.logSyncOperation(
                    recordingId = rec.id,
                    commandExecuted = cmd,
                    status = "SUCCESS",
                    progressPercent = 100,
                    bytesTransferred = "${"%.2f".format(rec.fileSizeMb)} MB",
                    errorMsg = null
                )
                showToast("Synchronisé sur Google Drive : ${rec.fileName}")
            }.onFailure { err ->
                val errMessage = err.localizedMessage ?: "Échec upload Google Drive"
                repository.updateRecording(rec.copy(syncStatus = "FAILED"))
                repository.logSyncOperation(
                    recordingId = rec.id,
                    commandExecuted = cmd,
                    status = "FAILED",
                    progressPercent = 0,
                    bytesTransferred = "0.0 MB",
                    errorMsg = errMessage
                )
                _googleAccount.update { it.copy(lastError = errMessage) }
                showToast(errMessage)
            }
        }
    }

    fun syncAllPending() {
        viewModelScope.launch {
            val pending = recordings.value.filter { !it.isSynced }
            if (pending.isEmpty()) {
                showToast("Tous les enregistrements sont déjà synchronisés")
                return@launch
            }
            _isSyncingAll.value = true
            for (rec in pending) {
                syncRecordingToDrive(rec)
            }
            _isSyncingAll.value = false
        }
    }

    // --- Contacts ---
    fun addContact(firstName: String, lastName: String, phone: String, email: String) {
        viewModelScope.launch {
            val disp = "$firstName $lastName".trim().ifEmpty { email.ifEmpty { phone } }
            val init = disp.split(" ").filter { it.isNotBlank() }.take(2)
                .joinToString("") { it.first().uppercaseChar().toString() }
                .ifEmpty { "C" }
            repository.insertContact(
                Contact(
                    firstName = firstName.trim(),
                    lastName = lastName.trim(),
                    phoneNumber = phone.trim(),
                    email = email.trim(),
                    displayName = disp,
                    initials = init
                )
            )
            showToast("Contact ajouté : $disp")
        }
    }

    fun toggleContactStar(contact: Contact) {
        viewModelScope.launch {
            repository.updateContact(contact.copy(isStarred = !contact.isStarred))
        }
    }

    fun deleteContact(id: Long) {
        viewModelScope.launch { repository.deleteContact(id) }
    }

    fun importContactsCsv(csvText: String) {
        viewModelScope.launch {
            val count = repository.importContactsCsv(csvText)
            showToast("$count contact(s) importé(s)")
        }
    }

    // --- Macros & IA22 ---
    fun runMacro(macro: CommandMacro) {
        viewModelScope.launch {
            repository.updateMacro(macro.copy(lastRunTimestamp = System.currentTimeMillis()))
            repository.logSyncOperation(
                recordingId = null,
                commandExecuted = macro.commandText,
                status = "SUCCESS",
                progressPercent = 100,
                bytesTransferred = "0.1 MB",
                errorMsg = null
            )
            showToast("Macro exécutée : ${macro.name}")
        }
    }

    fun addMacro(name: String, category: String, command: String, description: String) {
        viewModelScope.launch {
            repository.insertMacro(
                CommandMacro(
                    name = name.trim(),
                    category = category.trim().ifEmpty { "TERMUX" },
                    commandText = command.trim(),
                    description = description.trim()
                )
            )
            showToast("Macro ajoutée")
        }
    }

    fun pingIa22Tunnel(url: String) {
        viewModelScope.launch {
            val target = url.trim()
            _ia22Status.update { it.copy(tunnelUrl = target, tunnelStatus = "Vérification...") }
            val result = withContext(Dispatchers.IO) {
                try {
                    val conn = (URL(target).openConnection() as HttpURLConnection).apply {
                        requestMethod = "HEAD"
                        connectTimeout = 4000
                        readTimeout = 4000
                    }
                    val code = conn.responseCode
                    conn.disconnect()
                    true to "HTTP $code (Actif)"
                } catch (e: Exception) {
                    false to (e.localizedMessage ?: "Tunnel inaccessible")
                }
            }
            _ia22Status.update {
                it.copy(
                    isTunnelActive = result.first,
                    tunnelStatus = result.second
                )
            }
        }
    }

    fun triggerIa22Broadcast() {
        val intent = Intent(IA22AdbBroadcastReceiver.ACTION_IA22_SESSION).apply {
            setPackage(appContext.packageName)
            putExtra("operator", "M.I. ZOUBIROU")
            putExtra("node", "S24")
        }
        appContext.sendBroadcast(intent)
        _ia22Status.update { it.copy(isSessionActive = true) }
        showToast("Signal ADB IA22 diffusé")
    }

    fun activateAllRealMode() {
        _realParams.value = RealDeviceParameters()
        _rcloneConfig.update { it.copy(dryRun = false) }
        AudioRecorderService.setSilenceDetection(true)
        showToast("Mode Réel complet activé (9/9)")
    }

    override fun onCleared() {
        playerManager.stop()
        super.onCleared()
    }
}
