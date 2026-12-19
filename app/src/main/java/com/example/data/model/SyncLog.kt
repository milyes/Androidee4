package com.example.data.model

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "sync_logs")
data class SyncLog(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,
    val recordingId: Long? = null,
    val commandExecuted: String,
    val status: String, // IN_PROGRESS, SUCCESS, FAILED
    val progressPercent: Int,
    val bytesTransferred: String,
    val timestamp: Long,
    val errorMessage: String? = null
)
