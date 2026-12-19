package com.example.ui.screens

import android.app.Activity
import android.content.Intent
import android.net.Uri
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
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.CloudUpload
import androidx.compose.material.icons.filled.OpenInNew
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.VpnKey
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.data.viewmodel.AudioSyncViewModel
import java.util.Locale

@Composable
fun GoogleDriveSyncScreen(
    viewModel: AudioSyncViewModel
) {
    val context = LocalContext.current
    val activity = context as? Activity
    val account by viewModel.googleAccount.collectAsStateWithLifecycle()
    val driveFiles by viewModel.remoteDriveFiles.collectAsStateWithLifecycle()
    val driveQuota by viewModel.driveQuota.collectAsStateWithLifecycle()
    val isFetching by viewModel.isFetchingDrive.collectAsStateWithLifecycle()
    val isSyncingAll by viewModel.isSyncingAll.collectAsStateWithLifecycle()
    val recordings by viewModel.recordings.collectAsStateWithLifecycle()
    val syncLogs by viewModel.syncLogs.collectAsStateWithLifecycle()

    val pending = recordings.filter { !it.isSynced }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        LazyColumn(
            modifier = Modifier.widthIn(max = 600.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // OAuth2 Google Drive Mode Réel Card
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    shape = MaterialTheme.shapes.large
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "Google Drive (Mode Réel)",
                                style = MaterialTheme.typography.titleMedium
                            )
                            Icon(
                                imageVector = if (account.hasDriveAccessToken) Icons.Default.CheckCircle else Icons.Default.Warning,
                                contentDescription = null,
                                tint = if (account.hasDriveAccessToken) {
                                    MaterialTheme.colorScheme.secondary
                                } else {
                                    MaterialTheme.colorScheme.tertiary
                                }
                            )
                        }

                        Text(
                            text = "${account.email} • ${account.statusMessage}",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.primary
                        )

                        if (driveQuota != null && driveQuota!!.limitBytes > 0L) {
                            val usedMb = driveQuota!!.usageInDriveBytes / (1024.0 * 1024.0)
                            val limitGb = driveQuota!!.limitBytes / (1024.0 * 1024.0 * 1024.0)
                            Text(
                                text = String.format(
                                    Locale.US,
                                    "Quota Drive : %.1f MB utilisés / %.1f GB",
                                    usedMb,
                                    limitGb
                                ),
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }

                        if (!account.lastError.isNullOrBlank()) {
                            Text(
                                text = account.lastError!!,
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.error
                            )
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Button(
                                onClick = {
                                    if (activity != null) {
                                        if (account.isSignedIn) {
                                            viewModel.requestDriveAuthorization(activity)
                                        } else {
                                            viewModel.signInWithGoogle(activity)
                                        }
                                    }
                                },
                                modifier = Modifier
                                    .weight(1f)
                                    .testTag("drive_oauth_connect_button"),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = MaterialTheme.colorScheme.secondary,
                                    contentColor = MaterialTheme.colorScheme.onSecondary
                                )
                            ) {
                                Icon(Icons.Default.VpnKey, contentDescription = null)
                                Text(
                                    if (account.hasDriveAccessToken) " Ré-autoriser" else " Connecter Google"
                                )
                            }

                            OutlinedButton(
                                onClick = viewModel::fetchDriveFiles,
                                enabled = !isFetching,
                                modifier = Modifier
                                    .weight(1f)
                                    .testTag("refresh_drive_files_button")
                            ) {
                                Icon(Icons.Default.Refresh, contentDescription = null)
                                Text(if (isFetching) " Chargement..." else " Lister Drive")
                            }
                        }
                    }
                }
            }

            // Sync Pending Audio Card
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "En attente d'envoi (${pending.size})",
                                fontWeight = FontWeight.Bold
                            )
                            Button(
                                onClick = viewModel::syncAllPending,
                                enabled = !isSyncingAll,
                                modifier = Modifier.testTag("sync_all_drive_button")
                            ) {
                                Icon(Icons.Default.CloudUpload, contentDescription = null)
                                Text(if (isSyncingAll) " Synchro..." else " Tout Sync")
                            }
                        }

                        pending.forEach { rec ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = rec.fileName,
                                    style = MaterialTheme.typography.labelMedium,
                                    modifier = Modifier.weight(1f),
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                OutlinedButton(
                                    onClick = { viewModel.syncRecordingToDrive(rec) }
                                ) {
                                    Text("Upload")
                                }
                            }
                        }
                    }
                }
            }

            // Remote Drive Files
            item {
                Text(
                    text = "Fichiers Google Drive API v3 (${driveFiles.size})",
                    style = MaterialTheme.typography.titleMedium
                )
            }

            if (driveFiles.isEmpty()) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = "Connectez votre compte Google via OAuth 2.0 puis touchez « Lister Drive » pour afficher les fichiers réels.",
                            modifier = Modifier.padding(16.dp),
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
            } else {
                items(driveFiles, key = { it.id }) { file ->
                    Card(
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(12.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = file.name,
                                    fontWeight = FontWeight.Bold,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = "${file.mimeType} • ${file.sizeBytes / 1024} KB",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            if (!file.webViewLink.isNullOrBlank()) {
                                IconButton(
                                    onClick = {
                                        runCatching {
                                            context.startActivity(
                                                Intent(Intent.ACTION_VIEW, Uri.parse(file.webViewLink))
                                            )
                                        }
                                    }
                                ) {
                                    Icon(
                                        imageVector = Icons.Default.OpenInNew,
                                        contentDescription = "Ouvrir dans Google Drive",
                                        tint = MaterialTheme.colorScheme.primary
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Recent Sync Logs
            if (syncLogs.isNotEmpty()) {
                item {
                    Text(
                        text = "Journaux de Transfert (${syncLogs.size})",
                        style = MaterialTheme.typography.titleMedium
                    )
                }
                items(syncLogs.take(15), key = { it.id }) { log ->
                    Card(
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(10.dp)) {
                            Text(
                                text = "[${log.status}] ${log.commandExecuted}",
                                style = MaterialTheme.typography.labelMedium,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            if (!log.errorMessage.isNullOrBlank()) {
                                Text(
                                    text = log.errorMessage,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.error
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
