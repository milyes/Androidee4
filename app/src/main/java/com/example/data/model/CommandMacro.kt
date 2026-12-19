package com.example.data.model

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "command_macros")
data class CommandMacro(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,
    val name: String,
    val category: String,
    val commandText: String,
    val description: String,
    val isFavorite: Boolean = false,
    val lastRunTimestamp: Long? = null
)
