package com.example

import android.app.Activity
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountCircle
import androidx.compose.material.icons.filled.CloudUpload
import androidx.compose.material.icons.filled.Contacts
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.FolderCopy
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.Terminal
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavDestination.Companion.hasRoute
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.example.data.viewmodel.AudioSyncViewModel
import com.example.ui.components.DeviceConfigurationDataDialog
import com.example.ui.screens.ContactsScreen
import com.example.ui.screens.GoogleDriveSyncScreen
import com.example.ui.screens.LoginScreen
import com.example.ui.screens.RecorderVaultScreen
import com.example.ui.screens.RecordingScreen
import com.example.ui.screens.TermuxMacroScreen
import com.example.ui.theme.AudioSyncHubTheme
import kotlinx.serialization.Serializable

@Serializable
object VaultRoute

@Serializable
object RecordingRoute

@Serializable
object DriveSyncRoute

@Serializable
object ContactsRoute

@Serializable
object MacrosRoute

@Serializable
object AccountRoute

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val viewModel: AudioSyncViewModel = viewModel()
            val isDark by viewModel.isDarkTheme.collectAsStateWithLifecycle()
            AudioSyncHubTheme(darkTheme = isDark) {
                AudioSyncAppRoot(viewModel = viewModel, activity = this)
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AudioSyncAppRoot(
    viewModel: AudioSyncViewModel,
    activity: Activity
) {
    val navController = rememberNavController()
    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentDest = backStackEntry?.destination
    val toastMessage by viewModel.toastMessage.collectAsStateWithLifecycle()
    val pendingConsent by viewModel.pendingConsentIntent.collectAsStateWithLifecycle()
    val isDark by viewModel.isDarkTheme.collectAsStateWithLifecycle()
    val snackbarHostState = remember { SnackbarHostState() }
    var showDeviceConfigDialog by remember { mutableStateOf(false) }

    val consentLauncher = androidx.activity.compose.rememberLauncherForActivityResult(
        contract = ActivityResultContracts.StartIntentSenderForResult()
    ) { result ->
        viewModel.onDriveConsentActivityResult(result.data, activity)
    }

    LaunchedEffect(pendingConsent) {
        val sender = pendingConsent
        if (sender != null) {
            consentLauncher.launch(IntentSenderRequest.Builder(sender).build())
        }
    }

    LaunchedEffect(toastMessage) {
        val msg = toastMessage
        if (!msg.isNullOrBlank()) {
            snackbarHostState.showSnackbar(msg)
            viewModel.clearToast()
        }
    }

    Scaffold(
        snackbarHost = { SnackbarHost(snackbarHostState) },
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        text = stringResource(id = R.string.app_name),
                        style = MaterialTheme.typography.titleMedium
                    )
                },
                actions = {
                    IconButton(
                        onClick = viewModel::toggleTheme,
                        modifier = Modifier.testTag("toggle_theme_button")
                    ) {
                        Icon(
                            imageVector = if (isDark) Icons.Default.LightMode else Icons.Default.DarkMode,
                            contentDescription = "Changer de thème"
                        )
                    }
                    IconButton(
                        onClick = {
                            navController.navigate(AccountRoute) {
                                launchSingleTop = true
                            }
                        },
                        modifier = Modifier.testTag("topbar_account_button")
                    ) {
                        Icon(
                            imageVector = Icons.Default.AccountCircle,
                            contentDescription = "Compte Google"
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.surface
                )
            )
        },
        bottomBar = {
            NavigationBar(
                windowInsets = WindowInsets.navigationBars
            ) {
                val items = listOf(
                    Triple(VaultRoute, R.string.tab_vault, Icons.Default.FolderCopy),
                    Triple(RecordingRoute, R.string.tab_recorder, Icons.Default.Mic),
                    Triple(DriveSyncRoute, R.string.tab_drive, Icons.Default.CloudUpload),
                    Triple(ContactsRoute, R.string.tab_contacts, Icons.Default.Contacts),
                    Triple(MacrosRoute, R.string.tab_macros, Icons.Default.Terminal)
                )
                items.forEach { (route, labelRes, icon) ->
                    val selected = currentDest?.hasRoute(route::class) == true
                    NavigationBarItem(
                        selected = selected,
                        onClick = {
                            navController.navigate(route) {
                                popUpTo(navController.graph.findStartDestination().id) {
                                    saveState = true
                                }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        icon = { Icon(icon, contentDescription = stringResource(labelRes)) },
                        label = { Text(stringResource(labelRes)) },
                        modifier = Modifier.testTag("nav_tab_${route::class.simpleName}")
                    )
                }
            }
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            NavHost(
                navController = navController,
                startDestination = VaultRoute
            ) {
                composable<VaultRoute> {
                    RecorderVaultScreen(
                        viewModel = viewModel,
                        onOpenStudio = {
                            navController.navigate(RecordingRoute) { launchSingleTop = true }
                        }
                    )
                }
                composable<RecordingRoute> {
                    RecordingScreen(
                        viewModel = viewModel,
                        onSavedNavigateToVault = {
                            navController.navigate(VaultRoute) {
                                popUpTo(navController.graph.findStartDestination().id)
                                launchSingleTop = true
                            }
                        }
                    )
                }
                composable<DriveSyncRoute> {
                    GoogleDriveSyncScreen(viewModel = viewModel)
                }
                composable<ContactsRoute> {
                    ContactsScreen(viewModel = viewModel)
                }
                composable<MacrosRoute> {
                    TermuxMacroScreen(viewModel = viewModel)
                }
                composable<AccountRoute> {
                    LoginScreen(
                        viewModel = viewModel,
                        onOpenDeviceConfig = { showDeviceConfigDialog = true }
                    )
                }
            }
        }
    }

    if (showDeviceConfigDialog) {
        DeviceConfigurationDataDialog(onDismiss = { showDeviceConfigDialog = false })
    }
}
