package com.example.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import com.example.data.model.CommandMacro
import kotlinx.coroutines.flow.Flow

@Dao
interface CommandMacroDao {
    @Query("SELECT * FROM command_macros ORDER BY isFavorite DESC, id ASC")
    fun observeAll(): Flow<List<CommandMacro>>

    @Query("SELECT COUNT(*) FROM command_macros")
    suspend fun count(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(macro: CommandMacro): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(macros: List<CommandMacro>)

    @Update
    suspend fun update(macro: CommandMacro)

    @Query("DELETE FROM command_macros WHERE id = :id")
    suspend fun deleteById(id: Long)
}
