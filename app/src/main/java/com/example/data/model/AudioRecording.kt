package com.example.data.model

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "audio_recordings")
data class AudioRecording(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,
    val title: String,
    val fileName: String,
    val durationSeconds: Int,
    val fileSizeMb: Double,
    val localPath: String,
    val cloudPath: String,
    val isSynced: Boolean,
    val syncStatus: String = "LOCAL_ONLY", // LOCAL_ONLY, SYNCING, CLOUD_SYNCED, FAILED
    val sourceStream: String,
    val timestamp: Long,
    val transcription: String? = null,
    val aiSummary: String? = null,
    val waveformData: String = "20,45,80,65,30,90,70,85,95,60,40,75,85,90,65,50",
    val mimeType: String = "audio/mp4"
)
