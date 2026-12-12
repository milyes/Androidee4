import {
  AudioRecording,
  CommandMacro,
  Contact,
  Ia22SessionStatus,
  RcloneSyncConfig,
  RealDeviceParameters,
  RemoteDriveFile,
  StreamChannelPreset,
  SyncLog,
} from '../types/models';
import { computeContactDisplay, pickAvatarColor } from '../utils/googleContactsCsvParser';

export const SEED_RECORDINGS: AudioRecording[] = [
  {
    id: 1,
    title: 'Flux WAY Vocal Capture',
    fileName: 'enregistrement_ghost_vocal.wav',
    durationSeconds: 60,
    fileSizeMb: 10.4,
    localPath: './storage/enregistrement_ghost_vocal.wav',
    cloudPath: 'gdrive:/Z-CORE/Captures/enregistrement_ghost_vocal.wav',
    isSynced: false,
    syncStatus: 'LOCAL_ONLY',
    sourceStream: 'Flux WAY (Z-CORE)',
    timestamp: Date.now() - 3600000,
    transcription:
      "Capture vocale d'une minute issue du flux WAY. Écoutable et prêt pour transfert cloud vers gdrive:/Z-CORE/Captures/.",
    aiSummary:
      "Enregistrement vocal de 60s capturé en local sur l'instance Z-CORE. Prêt à être transféré via rclone vers Google Drive.",
    waveformData: '20,45,80,65,30,90,70,85,95,60,40,75,85,90,65,50,80,95,70,40',
  },
  {
    id: 2,
    title: 'Archives Vocales 2023',
    fileName: 'enregistrement2023-02-06 07-11-38.wav',
    durationSeconds: 185,
    fileSizeMb: 31.2,
    localPath: './storage/archives/enregistrement2023-02-06.wav',
    cloudPath: 'gdrive:/Archives/2023/enregistrement2023-02-06 07-11-38.wav',
    isSynced: true,
    syncStatus: 'CLOUD_SYNCED',
    sourceStream: 'Drive Archive',
    timestamp: Date.now() - 86400000000,
    transcription:
      'Archive audio historique de février 2023 déjà présente sur le Google Drive principal.',
    aiSummary:
      'Fichier audio archivé de 3m05s. Sauvegarde confirmée sur le stockage cloud distant.',
    waveformData: '15,30,40,50,45,60,70,65,80,75,60,50,40,30,25,35,45,55,60,50',
  },
];

export const SEED_MACROS: CommandMacro[] = [
  {
    id: 1,
    name: 'Sync Ghost Vocal to Drive',
    category: 'RCLONE',
    commandText: 'rclone copy ./storage/enregistrement_ghost_vocal.wav gdrive:/Z-CORE/Captures/',
    description: "Copie chiffrée de l'enregistrement Z-CORE vers Google Drive.",
    isFavorite: true,
  },
  {
    id: 2,
    name: 'Sync Root Drive Folder',
    category: 'RCLONE',
    commandText: 'rclone copy ./storage/enregistrement_ghost_vocal.wav gdrive:/',
    description: 'Envoie le fichier directement à la racine de Google Drive.',
    isFavorite: false,
  },
  {
    id: 3,
    name: 'Setup Termux API Tools',
    category: 'TERMUX',
    commandText: 'pkg update && pkg install termux-api',
    description: "Installe les extensions Termux API pour gérer le matériel et l'affichage.",
    isFavorite: false,
  },
  {
    id: 4,
    name: 'Acquire Wake Lock',
    category: 'TERMUX',
    commandText: 'termux-wake-lock',
    description: "Empêche l'écran de se mettre en veille pendant les transferts.",
    isFavorite: false,
  },
  {
    id: 5,
    name: 'Release Wake Lock',
    category: 'TERMUX',
    commandText: 'termux-wake-unlock',
    description: "Permet à l'écran de se remettre en veille normalement.",
    isFavorite: false,
  },
  {
    id: 6,
    name: 'ADB Wake Screen',
    category: 'ADB',
    commandText: 'adb shell input keyevent 26',
    description: "Simule l'appui sur le bouton d'alimentation pour réveiller le téléphone.",
    isFavorite: false,
  },
  {
    id: 7,
    name: 'ADB Swipe Unlock',
    category: 'ADB',
    commandText: 'adb shell input swipe 500 1500 500 500 200',
    description: "Simule un glissement vers le haut pour afficher l'écran de déverrouillage.",
    isFavorite: false,
  },
  {
    id: 8,
    name: 'Z_GHOST Trailer Wakeup (Fido)',
    category: 'Z_GHOST',
    commandText: 'mode Z_GHOST_TLE wakeup --target +14389855041 --network FIDO --trailer-ghost',
    description:
      'Commande de réveil à distance Z_GHOST Trailer via le réseau cellulaire Fido (+1 438 985-5041).',
    isFavorite: true,
  },
  {
    id: 9,
    name: 'Appel Trailer Ghost (Réseau Fido)',
    category: 'Z_GHOST',
    commandText: 'termux-telephony-call +14389855041',
    description:
      'Déclenche un appel cellulaire direct vers le terminal Trailer Ghost sur le réseau Fido.',
    isFavorite: true,
  },
];

export function generateSeedSyncLogs(): SyncLog[] {
  const seededLogs: SyncLog[] = [];
  const now = Date.now();
  const dayMillis = 86400000;
  let nextId = 1;

  // Deterministic 30-day sync pattern ported verbatim from AudioRepository.kt
  const dailyAttemptsPattern: Array<[number, number]> = [
    [4, 0], [6, 1], [5, 0], [8, 0], [3, 1],
    [7, 0], [9, 1], [4, 0], [6, 0], [8, 1],
    [5, 0], [11, 1], [7, 0], [6, 0], [9, 2],
    [5, 0], [8, 0], [12, 1], [6, 0], [7, 1],
    [10, 0], [8, 0], [14, 1], [9, 0], [11, 1],
    [13, 0], [10, 1], [15, 0], [12, 1], [8, 0],
  ];

  dailyAttemptsPattern.forEach(([successCount, failCount], index) => {
    const daysAgo = 29 - index;
    const baseTime = now - daysAgo * dayMillis;

    for (let s = 0; s < successCount; s++) {
      const timeOffset = s * 3600000 * 2 + ((s * 17) % 30) * 60000;
      const mbSize = 4.2 + ((s * 1.8) % 15.0);
      const commandExecuted =
        s % 3 === 0
          ? 'rclone copy ./storage/enregistrement_ghost_vocal.wav gdrive:/Z-CORE/Captures/ --progress'
          : s % 3 === 1
          ? 'rclone sync ./storage/ gdrive:/Z-CORE/Captures/ --fast-list'
          : 'rclone copy ./storage/archives/ gdrive:/Archives/2026/ --checksum';

      seededLogs.push({
        id: nextId++,
        recordingId: s % 2 === 0 ? 1 : 2,
        commandExecuted,
        status: 'SUCCESS',
        progressPercent: 100,
        bytesTransferred: `${mbSize.toFixed(1)} MB`,
        timestamp: baseTime + timeOffset,
        errorMessage: null,
      });
    }

    for (let f = 0; f < failCount; f++) {
      const timeOffset = (f + 3) * 3600000 * 3 + 15 * 60000;
      const errorMessage =
        f % 3 === 0
          ? 'Erreur HTTP 504 Gateway Timeout (Réseau distant instable)'
          : f % 3 === 1
          ? 'Jeton OAuth Google temporairement expiré (rafraîchissement automatique)'
          : "Connexion socket interrompue pendant l'upload";

      seededLogs.push({
        id: nextId++,
        recordingId: 1,
        commandExecuted:
          'rclone copy ./storage/enregistrement_ghost_vocal.wav gdrive:/Z-CORE/Captures/',
        status: 'FAILED',
        progressPercent: 35 + f * 15,
        bytesTransferred: '1.2 MB',
        timestamp: baseTime + timeOffset,
        errorMessage,
      });
    }
  });

  return seededLogs.sort((a, b) => b.timestamp - a.timestamp);
}

const nesrinDisplay = computeContactDisplay({
  firstName: 'Nesrin',
  lastName: 'Ouis',
  organization: '',
  phoneNumber: '+1 438-985-5041',
});

export const SEED_CONTACTS: Contact[] = [
  {
    id: 1,
    firstName: 'Nesrin',
    middleName: '',
    lastName: 'Ouis',
    organization: '',
    phoneNumber: '+1 438-985-5041',
    phoneLabel: 'Mobile',
    email: '',
    addressFormatted: '4347 Rue De Venise Saint-Leonard QC H1S1G2 Canada',
    street: '4347 Rue De Venise',
    city: 'Saint-Leonard',
    region: 'QC',
    postalCode: 'H1S1G2',
    country: 'Canada',
    extendedAddress: 'app #1',
    notes: 'Importé via Google Contacts CSV',
    profileUrl: 'https://www.canadapages.com/wp/nesrin-ouis-saintleonard-qc-4383809395/',
    labels: '* myContacts ::: * starred',
    isStarred: true,
    createdAt: Date.now() - 86400000,
    displayName: nesrinDisplay.displayName,
    initials: nesrinDisplay.initials,
    avatarColorHex: pickAvatarColor(nesrinDisplay.displayName + '+1 438-985-5041'),
  },
];

export const SEED_REMOTE_DRIVE_FILES: RemoteDriveFile[] = [
  {
    id: 'gd-file-01',
    name: 'enregistrement2023-02-06 07-11-38.wav',
    sizeBytes: Math.round(31.2 * 1024 * 1024),
    modifiedTime: '2026-02-06T07:11:38Z',
    mimeType: 'audio/wav',
    folderPath: 'gdrive:/Archives/2023/',
  },
  {
    id: 'gd-file-02',
    name: 'zcore_session_2026_03_20.wav',
    sizeBytes: Math.round(14.8 * 1024 * 1024),
    modifiedTime: '2026-03-20T18:45:10Z',
    mimeType: 'audio/wav',
    folderPath: 'gdrive:/Z-CORE/Captures/',
  },
  {
    id: 'gd-file-03',
    name: 'contacts_google_backup.csv',
    sizeBytes: 42180,
    modifiedTime: '2026-03-28T09:20:00Z',
    mimeType: 'text/csv',
    folderPath: 'gdrive:/Z-CORE/Backups/',
  },
];

export const STREAM_CHANNEL_PRESETS: StreamChannelPreset[] = [
  {
    id: 'mux_test_hls',
    title: 'Mux Live HLS Test',
    category: 'Flux HLS Certifié (Garanti)',
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    resolution: '1080p HLS Validé',
  },
  {
    id: 'zcore_logic_cover',
    title: 'Z-CORE Logic Cover (979V11)',
    category: 'Tunnel Cloudflare (Ghost)',
    streamUrl: 'https://retailers-mitchell-customs-rotation.trycloudflare.com/logic_cover.html',
    resolution: 'Web UI / Gatekeeper 979V11',
  },
  {
    id: 'zcore_usb_live',
    title: 'Z-CORE USB Live (Montreal)',
    category: 'Tunnel Cloudflare (Ghost)',
    streamUrl: 'https://retailers-mitchell-customs-rotation.trycloudflare.com/index_usb.html',
    resolution: 'Web UI / Montreal QC',
  },
  {
    id: 'zcore_workspace',
    title: 'Z-CORE Workspace Live',
    category: 'Tunnel Cloudflare (Ghost)',
    streamUrl: 'https://retailers-mitchell-customs-rotation.trycloudflare.com/',
    resolution: 'Cloudflare Root Listing',
  },
  {
    id: 'france_24',
    title: 'France 24 Info',
    category: 'Actualités 24/7',
    streamUrl: 'https://static.france24.com/live/F24_FR_LO_HLS/live_tv.m3u8',
    resolution: '720p HLS',
  },
  {
    id: 'euronews_fr',
    title: 'Euronews Français',
    category: 'Actualités Internationales',
    streamUrl: 'https://rakuten-euronews-1-eu.rakuten.wurl.tv/playlist.m3u8',
    resolution: '720p HLS',
  },
  {
    id: 'bein_1_hf',
    title: 'BEIN 1 HF (Serveur tvnow.best)',
    category: 'Sport & Direct',
    streamUrl: 'https://tvnow.best/api/stream/amishpatel81@gmail.com/790899/livetv.epg/tf1.fr.m3u8',
    resolution: '1080p High Frequency',
  },
  {
    id: 'tf1_direct',
    title: 'TF1 HD Direct (Serveur tvnow.best)',
    category: 'Généraliste',
    streamUrl: 'https://tvnow.best/api/stream/amishpatel81@gmail.com/790899/livetv.epg/tf1.fr.m3u8',
    resolution: '1080p Direct',
  },
];

export const DEFAULT_RCLONE_CONFIG: RcloneSyncConfig = {
  remoteName: 'gdrive',
  remoteFolder: '/Z-CORE/Captures/',
  localFolder: './storage/',
  bwlimit: '10M',
  transfers: 4,
  retries: 5,
  onlyOnWifi: false,
  onlyWhileCharging: false,
  syncIntervalMinutes: 30,
  dryRun: false,
};

export const DEFAULT_REAL_PARAMETERS: RealDeviceParameters = {
  realMicrophoneDirect: true,
  realHardwareDac: true,
  realSilenceVAD: true,
  realRcloneExecution: true,
  realGoogleAuthOAuth: true,
  realAutoCloudSync: true,
  realTermuxSocket: true,
  realExponentialRetry: true,
  realStorageAccess: true,
};

export const DEFAULT_IA22_STATUS: Ia22SessionStatus = {
  isSessionActive: false,
  operatorName: 'M.I. ZOUBIROU',
  deviceNode: 'S24',
  lastBroadcastMessage: 'Prêt — En attente du signal ADB ou Launcher Proxy',
  lastUpdatedTimestamp: Date.now(),
  tunnelUrl: 'https://retailers-mitchell-customs-rotation.trycloudflare.com',
  isTunnelActive: false,
  tunnelStatus: 'Non vérifié',
};

export const IA22_WINDOWS_BATCH_SCRIPT = `@echo off
title NETSECUREPRO IA22 - S24 MASTER NODE BRIDGE
color 0B
echo ========================================================================
echo   NETSECUREPRO IA22 // MASTER NODE BRIDGE (WINDOWS -> GALAXY S24)
echo   Operator: M.I. ZOUBIROU ^| Gatekeeper Code: 979V11
echo ========================================================================
echo.
echo [1/4] Checking ADB device bridge...
adb devices
echo.
echo [2/4] Forwarding Localhost Port 8081 -> USB S24...
adb reverse tcp:8081 tcp:8081
echo.
echo [3/4] Broadcasting IA22 MASTER SESSION ACTIVE signal...
adb shell am broadcast -a com.example.IA22_SESSION_BROADCAST --es operator "M.I. ZOUBIROU" --es node "S24" --es status "ACTIVE"
echo.
echo [4/4] Launching local proxy daemon on port 8081...
bash launcher.hostlocalproxy.sh --mode auto --tunnel cloudflare
pause`;
