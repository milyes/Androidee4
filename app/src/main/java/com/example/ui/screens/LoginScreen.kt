package com.example.ui.screens

import android.app.Activity
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.AccountCircle
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.Smartphone
import androidx.compose.material.icons.filled.VpnKey
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.data.viewmodel.AudioSyncViewModel

@Composable
fun LoginScreen(
    viewModel: AudioSyncViewModel,
    onOpenDeviceConfig: () -> Unit
) {
    val context = LocalContext.current
    val activity = context as? Activity
    val account by viewModel.googleAccount.collectAsStateWithLifecycle()
    val realParams by viewModel.realParams.collectAsStateWithLifecycle()

    var emailInput by remember(account.email) { mutableStateOf(account.email) }
    var nameInput by remember(account.displayName) { mutableStateOf(account.displayName) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Column(
            modifier = Modifier.widthIn(max = 600.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                shape = MaterialTheme.shapes.large
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.AccountCircle,
                            contentDescription = "Compte Google",
                            tint = MaterialTheme.colorScheme.primary
                        )
                        Column {
                            Text(
                                text = account.displayName,
                                style = MaterialTheme.typography.titleMedium
                            )
                            Text(
                                text = account.email,
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.primary
                            )
                        }
                    }

                    Text(
                        text = account.statusMessage,
                        style = MaterialTheme.typography.bodyMedium,
                        color = if (account.hasDriveAccessToken) {
                            MaterialTheme.colorScheme.secondary
                        } else {
                            MaterialTheme.colorScheme.tertiary
                        }
                    )

                    if (!account.lastError.isNullOrBlank()) {
                        Text(
                            text = account.lastError!!,
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.error
                        )
                    }

                    Button(
                        onClick = {
                            if (activity != null) {
                                viewModel.signInWithGoogle(activity)
                            }
                        },
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("google_oauth_signin_button"),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = MaterialTheme.colorScheme.secondary,
                            contentColor = MaterialTheme.colorScheme.onSecondary
                        )
                    ) {
                        Icon(Icons.Default.VpnKey, contentDescription = null)
                        Text(
                            text = "  Connecter Compte Google (OAuth 2.0)",
                            fontWeight = FontWeight.ExtraBold
                        )
                    }

                    if (account.isSignedIn) {
                        OutlinedButton(
                            onClick = {
                                if (activity != null) viewModel.signOutGoogle(activity)
                            },
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("google_signout_button")
                        ) {
                            Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = null)
                            Text(" Déconnecter le compte Google")
                        }
                    }
                }
            }

            // Target Google Account Email Hint Card
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text(
                        text = "Identifiant Compte Google Cible",
                        style = MaterialTheme.typography.titleMedium
                    )
                    OutlinedTextField(
                        value = nameInput,
                        onValueChange = { nameInput = it },
                        label = { Text("Nom d'affichage") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = emailInput,
                        onValueChange = { emailInput = it },
                        label = { Text("Adresse Google (ex: 1976ilies@gmail.com)") },
                        singleLine = true,
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("account_email_input")
                    )
                    OutlinedButton(
                        onClick = { viewModel.updateAccountHint(emailInput, nameInput) },
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("save_account_hint_button")
                    ) {
                        Text("Enregistrer le compte cible")
                    }
                }
            }

            // Real Mode & Device Diagnostics Card
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text(
                        text = if (realParams.allEnabled) "Mode Réel Z-CORE Actif (9/9)" else "Mode Personnalisé",
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.secondary
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Button(
                            onClick = viewModel::activateAllRealMode,
                            modifier = Modifier
                                .weight(1f)
                                .testTag("activate_real_mode_button")
                        ) {
                            Icon(Icons.Default.Bolt, contentDescription = null)
                            Text(" Mode Réel 9/9")
                        }
                        OutlinedButton(
                            onClick = onOpenDeviceConfig,
                            modifier = Modifier
                                .weight(1f)
                                .testTag("open_device_config_button")
                        ) {
                            Icon(Icons.Default.Smartphone, contentDescription = null)
                            Text(" Config Appareil")
                        }
                    }
                }
            }
        }
    }
}
