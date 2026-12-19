package com.example.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CloudDone
import androidx.compose.material.icons.filled.CloudUpload
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.data.viewmodel.AudioSyncViewModel
import java.util.Locale

@Composable
fun RecorderVaultScreen(
    viewModel: AudioSyncViewModel,
    onOpenStudio: () -> Unit
) {
    val recordings by viewModel.recordings.collectAsStateWithLifecycle()
    val playerState by viewModel.playerState.collectAsStateWithLifecycle()

    var searchQuery by remember { mutableStateOf("") }
    var filterSyncedOnly by remember { mutableStateOf<Boolean?>(null) }

    val filtered = remember(recordings, searchQuery, filterSyncedOnly) {
        val q = searchQuery.trim().lowercase()
        recordings.filter { rec ->
            val matchFilter = when (filterSyncedOnly) {
                true -> rec.isSynced
                false -> !rec.isSynced
                null -> true
            }
            val matchQuery = q.isEmpty() ||
                rec.title.lowercase().contains(q) ||
                rec.fileName.lowercase().contains(q)
            matchFilter && matchQuery
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp, vertical = 12.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Column(
            modifier = Modifier.widthIn(max = 600.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Coffre Audio (${recordings.size})",
                    style = MaterialTheme.typography.titleMedium
                )
                Button(
                    onClick = onOpenStudio,
                    modifier = Modifier.testTag("open_studio_button")
                ) {
                    Icon(Icons.Default.Mic, contentDescription = null)
                    Text(" Enregistrer")
                }
            }

            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
                placeholder = { Text("Rechercher un enregistrement...") },
                singleLine = true,
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("vault_search_input")
            )

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(
                    selected = filterSyncedOnly == null,
                    onClick = { filterSyncedOnly = null },
                    label = { Text("Tous") }
                )
                FilterChip(
                    selected = filterSyncedOnly == true,
                    onClick = { filterSyncedOnly = true },
                    label = { Text("Drive OK") }
                )
                FilterChip(
                    selected = filterSyncedOnly == false,
                    onClick = { filterSyncedOnly = false },
                    label = { Text("Locaux") }
                )
            }

            if (filtered.isEmpty()) {
                Card(
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = "Aucun enregistrement trouvé. Lancez le studio micro pour capturer un audio.",
                        modifier = Modifier.padding(20.dp),
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            } else {
                LazyColumn(
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.fillMaxSize()
                ) {
                    items(filtered, key = { it.id }) { rec ->
                        val isCurrentTrack = playerState.playingRecordingId == rec.id
                        val isTrackPlaying = isCurrentTrack && playerState.isPlaying

                        Card(
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                            shape = MaterialTheme.shapes.medium,
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("recording_card_${rec.id}")
                        ) {
                            Column(
                                modifier = Modifier.padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        IconButton(
                                            onClick = { viewModel.togglePlayback(rec) },
                                            modifier = Modifier.testTag("play_button_${rec.id}")
                                        ) {
                                            Icon(
                                                imageVector = if (isTrackPlaying) Icons.Default.Pause else Icons.Default.PlayArrow,
                                                contentDescription = if (isTrackPlaying) "Pause" else "Lire",
                                                tint = MaterialTheme.colorScheme.primary
                                            )
                                        }
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(
                                                text = rec.title,
                                                fontWeight = FontWeight.Bold,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                            Text(
                                                text = "${rec.fileName} • ${rec.durationSeconds}s • ${String.format(Locale.US, "%.2f", rec.fileSizeMb)} MB",
                                                style = MaterialTheme.typography.labelMedium,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                        }
                                    }

                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        IconButton(
                                            onClick = { viewModel.syncRecordingToDrive(rec) },
                                            modifier = Modifier.testTag("sync_button_${rec.id}")
                                        ) {
                                            Icon(
                                                imageVector = if (rec.isSynced) Icons.Default.CloudDone else Icons.Default.CloudUpload,
                                                contentDescription = "Sync Drive",
                                                tint = if (rec.isSynced) {
                                                    MaterialTheme.colorScheme.secondary
                                                } else {
                                                    MaterialTheme.colorScheme.primary
                                                }
                                            )
                                        }
                                        IconButton(
                                            onClick = { viewModel.deleteRecording(rec) },
                                            modifier = Modifier.testTag("delete_button_${rec.id}")
                                        ) {
                                            Icon(
                                                imageVector = Icons.Default.Delete,
                                                contentDescription = "Supprimer",
                                                tint = MaterialTheme.colorScheme.error
                                            )
                                        }
                                    }
                                }

                                if (isCurrentTrack) {
                                    val total = playerState.totalDurationSeconds.coerceAtLeast(1)
                                    val progress = (playerState.currentPositionSeconds.toFloat() / total.toFloat())
                                        .coerceIn(0f, 1f)
                                    LinearProgressIndicator(
                                        progress = { progress },
                                        modifier = Modifier.fillMaxWidth()
                                    )
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(
                                            text = "${playerState.currentPositionSeconds}s / ${total}s",
                                            style = MaterialTheme.typography.labelMedium
                                        )
                                        TextButton(onClick = viewModel::cyclePlaybackSpeed) {
                                            Text("${playerState.playbackSpeed}x")
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
