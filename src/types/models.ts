export type AppLanguage = 'fr' | 'en';
export type AppThemeMode = 'DARK' | 'LIGHT' | 'SYSTEM';

export type NavigationTab =
  | 'RECORDER_VAULT'
  | 'VOICE_RECORDER'
  | 'LIVE_RECORDING'
  | 'CLOUD_SYNC'
  | 'GOOGLE_DRIVE_SYNC'
  | 'CONTACTS'
  | 'LIVE_STREAM'
  | 'TERMUX_MACROS'
  | 'AI_STUDIO'
  | 'ACCOUNT';

export type VaultSortOption =
  | 'DATE_DESC'
  | 'DATE_ASC'
  | 'NAME_ASC'
  | 'DURATION_DESC'
  | 'SIZE_DESC';

export type VaultFilterOption = 'ALL' | 'SYNCED' | 'LOCAL_ONLY' | 'FAILED';

export interface AudioRecording {
  id: number;
  title: string;
  fileName: string;
  durationSeconds: number;
  fileSizeMb: number;
  localPath: string;
  cloudPath: string;
  isSynced: boolean;
  syncStatus: 'LOCAL_ONLY' | 'SYNCING' | 'CLOUD_SYNCED' | 'FAILED';
  sourceStream: string;
  timestamp: number;
  transcription: string | null;
  aiSummary: string | null;
  waveformData: string;
  mimeType?: string;
}

export interface SyncLog {
  id: number;
  recordingId: number | null;
  commandExecuted: string;
  status: 'IN_PROGRESS' | 'SUCCESS' | 'FAILED';
  progressPercent: number;
  bytesTransferred: string;
  timestamp: number;
  errorMessage: string | null;
}

export interface CommandMacro {
  id: number;
  name: string;
  category: 'RCLONE' | 'TERMUX' | 'ADB' | 'Z_GHOST' | string;
  commandText: string;
  description: string;
  isFavorite: boolean;
  lastRunTimestamp?: number;
}

export interface Contact {
  id: number;
  firstName: string;
  middleName: string;
  lastName: string;
  organization: string;
  phoneNumber: string;
  phoneLabel: string;
  email: string;
  addressFormatted: string;
  street: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  extendedAddress: string;
  notes: string;
  profileUrl: string;
  labels: string;
  isStarred: boolean;
  createdAt: number;
  displayName: string;
  initials: string;
  avatarColorHex?: string;
}

export interface RcloneSyncConfig {
  remoteName: string;
  remoteFolder: string;
  localFolder: string;
  bwlimit: string;
  transfers: number;
  retries: number;
  onlyOnWifi: boolean;
  onlyWhileCharging: boolean;
  syncIntervalMinutes: number;
  dryRun: boolean;
}

export interface RealDeviceParameters {
  realMicrophoneDirect: boolean;
  realHardwareDac: boolean;
  realSilenceVAD: boolean;
  realRcloneExecution: boolean;
  realGoogleAuthOAuth: boolean;
  realAutoCloudSync: boolean;
  realTermuxSocket: boolean;
  realExponentialRetry: boolean;
  realStorageAccess: boolean;
}

export interface Ia22SessionStatus {
  isSessionActive: boolean;
  operatorName: string;
  deviceNode: string;
  lastBroadcastMessage: string;
  lastUpdatedTimestamp: number;
  tunnelUrl: string;
  isTunnelActive: boolean;
  tunnelStatus: string;
}

export interface PlayerState {
  playingRecordingId: number | null;
  isPlaying: boolean;
  currentPositionSeconds: number;
  totalDurationSeconds: number;
  playbackSpeed: number;
}

export interface RecorderState {
  isRecording: boolean;
  isPaused: boolean;
  isAutoPausedBySilence: boolean;
  isSilenceDetectionEnabled: boolean;
  silenceDurationSeconds: number;
  durationSeconds: number;
  liveAmplitudes: number[];
  recordingName: string;
  isForegroundServiceRunning: boolean;
}

export interface DriveUploadState {
  isUploading: boolean;
  currentFileName: string | null;
  progressPercent: number;
  statusMessage: string;
  lastError: string | null;
}

export interface RemoteDriveFile {
  id: string;
  name: string;
  sizeBytes: number;
  modifiedTime: string;
  mimeType: string;
  folderPath: string;
  webViewLink?: string;
}

export interface GoogleOAuthSession {
  oauthConfigured: boolean;
  connected: boolean;
  email: string | null;
  name: string | null;
  picture: string | null;
  scopes: string[];
  expiresAt: number | null;
  hasDriveReadScope: boolean;
  hasDriveWriteScope: boolean;
}

export interface StreamChannelPreset {
  id: string;
  title: string;
  category: string;
  streamUrl: string;
  resolution: string;
}

export interface ScriptArgument {
  key: string;
  labelFr: string;
  labelEn: string;
  defaultValue: string;
  descriptionFr: string;
  descriptionEn: string;
  isSecret?: boolean;
  options?: string[];
}

export type TermuxScriptCategory =
  | 'RCLONE_CLOUD'
  | 'AUDIO_PROCESSING'
  | 'STORAGE_SYSTEM'
  | 'TELEMETRY_GHOST'
  | 'DIAGNOSTICS'
  | 'TERMUX_API';

export interface PredefinedTermuxScript {
  id: string;
  titleFr: string;
  titleEn: string;
  category: TermuxScriptCategory;
  descriptionFr: string;
  descriptionEn: string;
  executablePath: string;
  workDir: string;
  templateScript: (args: Record<string, string>) => string;
  arguments: ScriptArgument[];
  defaultRunInBackground: boolean;
  iconType: string;
  requiresApiPlugin?: boolean;
  requiresStorageSetup?: boolean;
}

export interface TermuxExecutionResult {
  id: string;
  success: boolean;
  message: string;
  executedScriptId: string | null;
  scriptTitle: string;
  commandDispatched: string;
  timestamp: number;
  isBackground: boolean;
}

export interface CapturedPhoto {
  id: string;
  title: string;
  dataUrl: string;
  timestamp: number;
  facingMode: 'user' | 'environment';
}

export interface ToastMessage {
  id: string;
  message: string;
  variant: 'info' | 'success' | 'error' | 'warning';
}

export interface GeminiAnalysisResponse {
  isSuccess: boolean;
  summary: string;
  transcription: string;
  keyPoints?: string;
  rawResponse?: string;
  error?: string;
}
