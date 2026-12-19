package com.example.data.repository

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.example.data.local.AppDatabase
import com.example.data.model.AudioRecording
import com.example.data.model.CommandMacro
import com.example.data.model.Contact
import com.example.data.model.SyncLog
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore(name = "audio_sync_prefs")

class AudioSyncRepository(private val context: Context) {

    private val db = AppDatabase.getInstance(context)
    private val recordingDao = db.audioRecordingDao()
    private val syncLogDao = db.syncLogDao()
    private val contactDao = db.contactDao()
    private val macroDao = db.commandMacroDao()

    val recordingsFlow: Flow<List<AudioRecording>> = recordingDao.observeAll()
    val syncLogsFlow: Flow<List<SyncLog>> = syncLogDao.observeRecent()
    val contactsFlow: Flow<List<Contact>> = contactDao.observeAll()
    val macrosFlow: Flow<List<CommandMacro>> = macroDao.observeAll()

    val savedEmailFlow: Flow<String> = context.dataStore.data.map {
        it[KEY_GOOGLE_EMAIL] ?: "1976ilies@gmail.com"
    }

    val savedNameFlow: Flow<String> = context.dataStore.data.map {
        it[KEY_GOOGLE_NAME] ?: "1976ilies"
    }

    val autoSyncFlow: Flow<Boolean> = context.dataStore.data.map {
        it[KEY_AUTO_SYNC] ?: true
    }

    suspend fun saveGoogleAccountHint(email: String, displayName: String) {
        context.dataStore.edit { prefs ->
            prefs[KEY_GOOGLE_EMAIL] = email
            prefs[KEY_GOOGLE_NAME] = displayName
        }
    }

    suspend fun setAutoSync(enabled: Boolean) {
        context.dataStore.edit { it[KEY_AUTO_SYNC] = enabled }
    }

    suspend fun ensureSeeded() {
        if (recordingDao.count() == 0) {
            val now = System.currentTimeMillis()
            recordingDao.insert(
                AudioRecording(
                    title = "Flux WAY Vocal Capture",
                    fileName = "enregistrement_ghost_vocal.wav",
                    durationSeconds = 60,
                    fileSizeMb = 10.4,
                    localPath = "./storage/enregistrement_ghost_vocal.wav",
                    cloudPath = "gdrive:/Z-CORE/Captures/enregistrement_ghost_vocal.wav",
                    isSynced = false,
                    syncStatus = "LOCAL_ONLY",
                    sourceStream = "Flux WAY (Z-CORE)",
                    timestamp = now - 3_600_000L,
                    transcription = "Capture vocale prête pour transfert Google Drive.",
                    waveformData = "20,45,80,65,30,90,70,85,95,60,40,75,85,90,65,50"
                )
            )
        }
        if (contactDao.count() == 0) {
            contactDao.insert(
                Contact(
                    firstName = "Nesrin",
                    lastName = "Ouis",
                    phoneNumber = "+1 438-985-5041",
                    addressFormatted = "4347 Rue De Venise, Saint-Leonard, QC",
                    labels = "* myContacts ::: * starred",
                    isStarred = true,
                    displayName = "Nesrin Ouis",
                    initials = "NO"
                )
            )
        }
        if (macroDao.count() == 0) {
            macroDao.insertAll(
                listOf(
                    CommandMacro(
                        name = "Sync Ghost Vocal to Drive",
                        category = "RCLONE",
                        commandText = "rclone copy ./storage/enregistrement_ghost_vocal.wav gdrive:/Z-CORE/Captures/",
                        description = "Copie vers Google Drive Z-CORE Captures.",
                        isFavorite = true
                    ),
                    CommandMacro(
                        name = "Acquire Wake Lock",
                        category = "TERMUX",
                        commandText = "termux-wake-lock",
                        description = "Empêche la mise en veille pendant la synchronisation.",
                        isFavorite = false
                    ),
                    CommandMacro(
                        name = "ADB Broadcast IA22",
                        category = "ADB",
                        commandText = "adb shell am broadcast -a com.example.audiosynchub.IA22_SESSION_ACTIVE",
                        description = "Active le signal de session IA22 sur le terminal.",
                        isFavorite = true
                    )
                )
            )
        }
    }

    suspend fun insertRecording(recording: AudioRecording): Long = recordingDao.insert(recording)
    suspend fun updateRecording(recording: AudioRecording) = recordingDao.update(recording)
    suspend fun deleteRecording(id: Long) = recordingDao.deleteById(id)

    suspend fun insertContact(contact: Contact): Long = contactDao.insert(contact)
    suspend fun updateContact(contact: Contact) = contactDao.update(contact)
    suspend fun deleteContact(id: Long) = contactDao.deleteById(id)

    suspend fun importContactsCsv(csvText: String): Int {
        val lines = csvText.lines().filter { it.isNotBlank() }
        if (lines.size < 2) return 0
        val headers = lines.first().split(",").map { it.trim().lowercase() }
        val fnIdx = headers.indexOfFirst { it.contains("first") || it.contains("prénom") }
        val lnIdx = headers.indexOfFirst { it.contains("last") || it.contains("nom") }
        val phIdx = headers.indexOfFirst { it.contains("phone") || it.contains("téléphone") }
        val emIdx = headers.indexOfFirst { it.contains("mail") }

        val parsed = lines.drop(1).mapNotNull { line ->
            val cols = line.split(",").map { it.trim().trim('"') }
            val fn = cols.getOrNull(fnIdx).orEmpty()
            val ln = cols.getOrNull(lnIdx).orEmpty()
            val phone = cols.getOrNull(phIdx).orEmpty()
            val email = cols.getOrNull(emIdx).orEmpty()
            val disp = "$fn $ln".trim().ifEmpty { email.ifEmpty { phone } }
            if (disp.isBlank()) return@mapNotNull null
            val init = disp.split(" ").filter { it.isNotBlank() }.take(2)
                .joinToString("") { it.first().uppercaseChar().toString() }
                .ifEmpty { "C" }
            Contact(
                firstName = fn,
                lastName = ln,
                phoneNumber = phone,
                email = email,
                displayName = disp,
                initials = init
            )
        }
        if (parsed.isNotEmpty()) {
            contactDao.insertAll(parsed)
        }
        return parsed.size
    }

    suspend fun insertMacro(macro: CommandMacro): Long = macroDao.insert(macro)
    suspend fun updateMacro(macro: CommandMacro) = macroDao.update(macro)
    suspend fun deleteMacro(id: Long) = macroDao.deleteById(id)

    suspend fun logSyncOperation(
        recordingId: Long?,
        commandExecuted: String,
        status: String,
        progressPercent: Int,
        bytesTransferred: String,
        errorMsg: String? = null
    ) {
        syncLogDao.insert(
            SyncLog(
                recordingId = recordingId,
                commandExecuted = commandExecuted,
                status = status,
                progressPercent = progressPercent,
                bytesTransferred = bytesTransferred,
                timestamp = System.currentTimeMillis(),
                errorMessage = errorMsg
            )
        )
    }

    companion object {
        private val KEY_GOOGLE_EMAIL = stringPreferencesKey("google_email")
        private val KEY_GOOGLE_NAME = stringPreferencesKey("google_name")
        private val KEY_AUTO_SYNC = booleanPreferencesKey("auto_sync")
    }
}
