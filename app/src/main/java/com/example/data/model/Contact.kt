package com.example.data.model

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "contacts")
data class Contact(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,
    val firstName: String,
    val lastName: String,
    val organization: String = "",
    val phoneNumber: String = "",
    val email: String = "",
    val addressFormatted: String = "",
    val labels: String = "",
    val isStarred: Boolean = false,
    val createdAt: Long = System.currentTimeMillis(),
    val displayName: String,
    val initials: String
)
