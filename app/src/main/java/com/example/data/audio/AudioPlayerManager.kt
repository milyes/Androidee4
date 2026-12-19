package com.example.data.audio

import android.media.MediaPlayer
import android.media.PlaybackParams
import android.os.Build
import com.example.data.model.AudioRecording
import com.example.data.model.PlayerState
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import java.io.File

class AudioPlayerManager {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private var mediaPlayer: MediaPlayer? = null
    private var progressJob: Job? = null

    private val _playerState = MutableStateFlow(PlayerState())
    val playerState: StateFlow<PlayerState> = _playerState.asStateFlow()

    fun togglePlayback(recording: AudioRecording) {
        val current = _playerState.value
        if (current.playingRecordingId == recording.id) {
            if (current.isPlaying) {
                pause()
            } else {
                resume()
            }
            return
        }

        stop()
        val file = File(recording.localPath)
        if (file.exists() && file.length() > 0L) {
            try {
                val mp = MediaPlayer().apply {
                    setDataSource(file.absolutePath)
                    prepare()
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        playbackParams = PlaybackParams().setSpeed(_playerState.value.playbackSpeed)
                    }
                    setOnCompletionListener {
                        stop()
                    }
                    start()
                }
                mediaPlayer = mp
                _playerState.update {
                    it.copy(
                        playingRecordingId = recording.id,
                        isPlaying = true,
                        currentPositionSeconds = 0,
                        totalDurationSeconds = (mp.duration / 1000).coerceAtLeast(recording.durationSeconds)
                    )
                }
                startProgressLoop(isRealPlayer = true)
                return
            } catch (_: Exception) {
                releasePlayer()
            }
        }

        // Seeded metadata track without local file on disk: timer preview
        _playerState.update {
            it.copy(
                playingRecordingId = recording.id,
                isPlaying = true,
                currentPositionSeconds = 0,
                totalDurationSeconds = recording.durationSeconds.coerceAtLeast(1)
            )
        }
        startProgressLoop(isRealPlayer = false)
    }

    private fun startProgressLoop(isRealPlayer: Boolean) {
        progressJob?.cancel()
        progressJob = scope.launch {
            while (isActive && _playerState.value.playingRecordingId != null) {
                delay(500L)
                val state = _playerState.value
                if (!state.isPlaying) continue
                if (isRealPlayer && mediaPlayer != null) {
                    val posSec = try {
                        (mediaPlayer?.currentPosition ?: 0) / 1000
                    } catch (_: Exception) {
                        state.currentPositionSeconds
                    }
                    _playerState.update { it.copy(currentPositionSeconds = posSec) }
                } else {
                    val next = state.currentPositionSeconds + 1
                    if (next >= state.totalDurationSeconds) {
                        stop()
                    } else {
                        _playerState.update { it.copy(currentPositionSeconds = next) }
                    }
                }
            }
        }
    }

    fun pause() {
        try {
            mediaPlayer?.pause()
        } catch (_: Exception) {
        }
        _playerState.update { it.copy(isPlaying = false) }
    }

    fun resume() {
        try {
            mediaPlayer?.start()
        } catch (_: Exception) {
        }
        _playerState.update { it.copy(isPlaying = true) }
    }

    fun seekTo(seconds: Int) {
        val clamped = seconds.coerceIn(0, _playerState.value.totalDurationSeconds.coerceAtLeast(0))
        try {
            mediaPlayer?.seekTo(clamped * 1000)
        } catch (_: Exception) {
        }
        _playerState.update { it.copy(currentPositionSeconds = clamped) }
    }

    fun cycleSpeed() {
        val speeds = listOf(1.0f, 1.25f, 1.5f, 2.0f)
        val idx = speeds.indexOf(_playerState.value.playbackSpeed)
        val next = speeds[(idx + 1) % speeds.size]
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                mediaPlayer?.let {
                    it.playbackParams = PlaybackParams().setSpeed(next)
                }
            } catch (_: Exception) {
            }
        }
        _playerState.update { it.copy(playbackSpeed = next) }
    }

    fun stop() {
        progressJob?.cancel()
        progressJob = null
        releasePlayer()
        _playerState.update {
            PlayerState(playbackSpeed = it.playbackSpeed)
        }
    }

    private fun releasePlayer() {
        try {
            mediaPlayer?.stop()
        } catch (_: Exception) {
        }
        try {
            mediaPlayer?.release()
        } catch (_: Exception) {
        }
        mediaPlayer = null
    }
}
