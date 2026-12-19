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
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Terminal
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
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
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.data.viewmodel.AudioSyncViewModel

@Composable
fun TermuxMacroScreen(viewModel: AudioSyncViewModel) {
    val macros by viewModel.macros.collectAsStateWithLifecycle()
    val ia22 by viewModel.ia22Status.collectAsStateWithLifecycle()
    var tunnelDraft by remember(ia22.tunnelUrl) { mutableStateOf(ia22.tunnelUrl) }
    var showAddMacro by remember { mutableStateOf(false) }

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
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Icon(Icons.Default.Terminal, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                            Text("Session IA22 & Tunnel", style = MaterialTheme.typography.titleMedium)
                        }
                        Text(
                            text = "${ia22.lastBroadcastMessage}\nTunnel : ${ia22.tunnelStatus}",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        OutlinedTextField(
                            value = tunnelDraft,
                            onValueChange = { tunnelDraft = it },
                            label = { Text("URL Tunnel") },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            OutlinedButton(
                                onClick = { viewModel.pingIa22Tunnel(tunnelDraft) },
                                modifier = Modifier.weight(1f)
                            ) {
                                Text("Tester Tunnel")
                            }
                            Button(
                                onClick = viewModel::triggerIa22Broadcast,
                                modifier = Modifier
                                    .weight(1f)
                                    .testTag("ia22_broadcast_button")
                            ) {
                                Text("Signal ADB IA22")
                            }
                        }
                    }
                }
            }

            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Macros & Scripts (${macros.size})", style = MaterialTheme.typography.titleMedium)
                    Button(
                        onClick = { showAddMacro = true },
                        modifier = Modifier.testTag("add_macro_button")
                    ) {
                        Icon(Icons.Default.Add, contentDescription = null)
                        Text(" Macro")
                    }
                }
            }

            items(macros, key = { it.id }) { macro ->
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
                            Text(macro.name, fontWeight = FontWeight.Bold)
                            Text(
                                text = macro.commandText,
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.primary
                            )
                            Text(
                                text = macro.description,
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        IconButton(onClick = { viewModel.runMacro(macro) }) {
                            Icon(
                                imageVector = Icons.Default.PlayArrow,
                                contentDescription = "Exécuter",
                                tint = MaterialTheme.colorScheme.secondary
                            )
                        }
                    }
                }
            }
        }
    }

    if (showAddMacro) {
        var name by remember { mutableStateOf("") }
        var category by remember { mutableStateOf("TERMUX") }
        var command by remember { mutableStateOf("") }
        var desc by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { showAddMacro = false },
            title = { Text("Nouvelle Macro") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Nom") })
                    OutlinedTextField(value = category, onValueChange = { category = it }, label = { Text("Catégorie") })
                    OutlinedTextField(value = command, onValueChange = { command = it }, label = { Text("Commande") })
                    OutlinedTextField(value = desc, onValueChange = { desc = it }, label = { Text("Description") })
                }
            },
            confirmButton = {
                Button(onClick = {
                    if (name.isNotBlank() && command.isNotBlank()) {
                        viewModel.addMacro(name, category, command, desc)
                        showAddMacro = false
                    }
                }) { Text("Ajouter") }
            },
            dismissButton = {
                TextButton(onClick = { showAddMacro = false }) { Text("Annuler") }
            }
        )
    }
}
