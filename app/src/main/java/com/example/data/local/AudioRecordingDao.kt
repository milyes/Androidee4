package com.example.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import com.example.data.model.AudioRecording
import kotlinx.coroutines.flow.Flow

@Dao
interface AudioRecordingDao {
    @Query("SELECT * FROM audio_recordings ORDER BY timestamp DESC")
    fun observeAll(): Flow<List<AudioRecording>>

    @Query("SELECT COUNT(*) FROM audio_recordings")
    suspend fun count(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(recording: AudioRecording): Long

    @Update
    suspend fun update(recording: AudioRecording)

    @Query("DELETE FROM audio_recordings WHERE id = :id")
    suspend fun deleteById(id: Long)
}
