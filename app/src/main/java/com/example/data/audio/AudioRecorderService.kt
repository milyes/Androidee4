package com.example.data.audio

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.MediaRecorder
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import com.example.data.model.RecorderState
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class AudioRecorderService : Service() {

    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private var mediaRecorder: MediaRecorder? = null
    private var tickerJob: Job? = null
    private var outputFile: File? = null
    private var subTickCount: Int = 0
    private var silentMillis: Long = 0L

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_START -> {
                val baseName = intent.getStringExtra(EXTRA_RECORDING_NAME) ?: "enregistrement_ghost_vocal"
                val vadEnabled = intent.getBooleanExtra(EXTRA_VAD_ENABLED, true)
                startForegroundSafe()
                startMediaRecording(baseName, vadEnabled)
            }
            ACTION_PAUSE -> pauseMediaRecording(autoBySilence = false)
            ACTION_RESUME -> resumeMediaRecording()
            ACTION_STOP -> stopMediaRecordingAndSelf()
        }
        return START_NOT_STICKY
    }

    private fun startForegroundSafe() {
        val manager = getSystemService(NotificationManager::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Audio Sync Hub Enregistreur",
                NotificationManager.IMPORTANCE_LOW
            )
            manager?.createNotificationChannel(channel)
        }
        val notification: Notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Audio Sync Hub • Capture Micro")
            .setContentText("Enregistrement MediaRecorder actif en Mode Réel")
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setOngoing(true)
            .build()

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
    }

    private fun startMediaRecording(baseName: String, vadEnabled: Boolean) {
        if (_state.value.isRecording) return

        val dir = File(filesDir, "recordings").apply { mkdirs() }
        val safeName = baseName.trim().ifEmpty { "enregistrement_vocal" }
            .replace(Regex("[^a-zA-Z0-9_-]"), "_")
        val stamp = SimpleDateFormat("HH-mm-ss", Locale.US).format(Date())
        val targetFile = File(dir, "${safeName}_$stamp.m4a")
        outputFile = targetFile
        subTickCount = 0
        silentMillis = 0L

        try {
            val recorder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                MediaRecorder(this)
            } else {
                @Suppress("DEPRECATION")
                MediaRecorder()
            }

            recorder.apply {
                setAudioSource(MediaRecorder.AudioSource.MIC)
                setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
                setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
                setAudioSamplingRate(44100)
                setAudioEncodingBitRate(128000)
                setOutputFile(targetFile.absolutePath)
                prepare()
                start()
            }

            mediaRecorder = recorder
            _state.update {
                it.copy(
                    isRecording = true,
                    isPaused = false,
                    isAutoPausedBySilence = false,
                    isSilenceDetectionEnabled = vadEnabled,
                    durationSeconds = 0,
                    liveAmplitudes = emptyList(),
                    recordingName = safeName,
                    activeFilePath = targetFile.absolutePath,
                    isForegroundServiceRunning = true,
                    errorMessage = null
                )
            }

            startAmplitudeLoop()
        } catch (e: Exception) {
            releaseRecorderQuietly()
            _state.update {
                it.copy(
                    isRecording = false,
                    isPaused = false,
                    isForegroundServiceRunning = false,
                    errorMessage = "MediaRecorder erreur : ${e.localizedMessage ?: "Micro indisponible"}"
                )
            }
            stopForeground(STOP_FOREGROUND_REMOVE)
            stopSelf()
        }
    }

    private fun startAmplitudeLoop() {
        tickerJob?.cancel()
        tickerJob = serviceScope.launch {
            while (isActive && _state.value.isRecording) {
                delay(125L)
                subTickCount++
                val current = _state.value
                val rawAmp = try {
                    mediaRecorder?.maxAmplitude ?: 0
                } catch (_: Exception) {
                    0
                }
                val normalized = (rawAmp / 32767f).coerceIn(0.03f, 1.0f)

                if (!current.isPaused && current.isSilenceDetectionEnabled) {
                    if (normalized < 0.06f) {
                        silentMillis += 125L
                        if (silentMillis >= 5000L) {
                            pauseMediaRecording(autoBySilence = true)
                            continue
                        }
                    } else {
                        silentMillis = 0L
                    }
                } else if (current.isAutoPausedBySilence && normalized >= 0.10f) {
                    silentMillis = 0L
                    resumeMediaRecording()
                    continue
                }

                if (!current.isPaused) {
                    _state.update { prev ->
                        val nextSec = if (subTickCount % 8 == 0) prev.durationSeconds + 1 else prev.durationSeconds
                        prev.copy(
                            durationSeconds = nextSec,
                            liveAmplitudes = (prev.liveAmplitudes + normalized).takeLast(64)
                        )
                    }
                }
            }
        }
    }

    private fun pauseMediaRecording(autoBySilence: Boolean) {
        if (!_state.value.isRecording || _state.value.isPaused) return
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                mediaRecorder?.pause()
            }
        } catch (_: Exception) {
        }
        _state.update {
            it.copy(isPaused = true, isAutoPausedBySilence = autoBySilence)
        }
    }

    private fun resumeMediaRecording() {
        if (!_state.value.isRecording || !_state.value.isPaused) return
        silentMillis = 0L
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                mediaRecorder?.resume()
            }
        } catch (_: Exception) {
        }
        _state.update {
            it.copy(isPaused = false, isAutoPausedBySilence = false)
        }
    }

    private fun stopMediaRecordingAndSelf() {
        tickerJob?.cancel()
        tickerJob = null
        val snapshot = _state.value
        val file = outputFile
        try {
            mediaRecorder?.stop()
        } catch (_: Exception) {
        }
        releaseRecorderQuietly()

        if (file != null && file.exists() && file.length() > 0L) {
            val sizeMb = (file.length().toDouble() / (1024.0 * 1024.0)).coerceAtLeast(0.02)
            val waveformCsv = if (snapshot.liveAmplitudes.isNotEmpty()) {
                snapshot.liveAmplitudes.takeLast(24).joinToString(",") {
                    ((it * 100).toInt().coerceIn(8, 100)).toString()
                }
            } else {
                "25,45,70,85,60,40,75,90,55,35,65,80"
            }
            _lastCompletedCapture.value = CompletedCapture(
                title = snapshot.recordingName,
                fileName = file.name,
                filePath = file.absolutePath,
                durationSeconds = snapshot.durationSeconds.coerceAtLeast(1),
                fileSizeMb = sizeMb,
                waveformData = waveformCsv
            )
        }

        _state.update {
            RecorderState(
                isSilenceDetectionEnabled = it.isSilenceDetectionEnabled,
                recordingName = it.recordingName
            )
        }

        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun releaseRecorderQuietly() {
        try {
            mediaRecorder?.reset()
            mediaRecorder?.release()
        } catch (_: Exception) {
        }
        mediaRecorder = null
    }

    override fun onDestroy() {
        tickerJob?.cancel()
        releaseRecorderQuietly()
        serviceScope.cancel()
        super.onDestroy()
    }

    data class CompletedCapture(
        val title: String,
        val fileName: String,
        val filePath: String,
        val durationSeconds: Int,
        val fileSizeMb: Double,
        val waveformData: String
    )

    companion object {
        private const val CHANNEL_ID = "audio_recorder_channel"
        private const val NOTIFICATION_ID = 4102

        const val ACTION_START = "com.example.action.RECORDER_START"
        const val ACTION_PAUSE = "com.example.action.RECORDER_PAUSE"
        const val ACTION_RESUME = "com.example.action.RECORDER_RESUME"
        const val ACTION_STOP = "com.example.action.RECORDER_STOP"

        const val EXTRA_RECORDING_NAME = "extra_recording_name"
        const val EXTRA_VAD_ENABLED = "extra_vad_enabled"

        private val _state = MutableStateFlow(RecorderState())
        val state: StateFlow<RecorderState> = _state.asStateFlow()

        private val _lastCompletedCapture = MutableStateFlow<CompletedCapture?>(null)
        val lastCompletedCapture: StateFlow<CompletedCapture?> = _lastCompletedCapture.asStateFlow()

        fun clearCompletedCapture() {
            _lastCompletedCapture.value = null
        }

        fun updateRecordingName(name: String) {
            _state.update { it.copy(recordingName = name) }
        }

        fun setSilenceDetection(enabled: Boolean) {
            _state.update { it.copy(isSilenceDetectionEnabled = enabled) }
        }

        fun start(context: Context, name: String, vadEnabled: Boolean) {
            val intent = Intent(context, AudioRecorderService::class.java).apply {
                action = ACTION_START
                putExtra(EXTRA_RECORDING_NAME, name)
                putExtra(EXTRA_VAD_ENABLED, vadEnabled)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun pause(context: Context) {
            context.startService(Intent(context, AudioRecorderService::class.java).apply {
                action = ACTION_PAUSE
            })
        }

        fun resume(context: Context) {
            context.startService(Intent(context, AudioRecorderService::class.java).apply {
                action = ACTION_RESUME
            })
        }

        fun stop(context: Context) {
            context.startService(Intent(context, AudioRecorderService::class.java).apply {
                action = ACTION_STOP
            })
        }
    }
}
