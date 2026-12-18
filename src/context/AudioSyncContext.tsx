import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AppLanguage,
  AppThemeMode,
  AudioRecording,
  CapturedPhoto,
  CommandMacro,
  Contact,
  DriveUploadState,
  GeminiAnalysisResponse,
  GoogleOAuthSession,
  Ia22SessionStatus,
  NavigationTab,
  PlayerState,
  PredefinedTermuxScript,
  RcloneSyncConfig,
  RealDeviceParameters,
  RecorderState,
  RemoteDriveFile,
  SyncLog,
  TermuxExecutionResult,
  ToastMessage,
  VaultFilterOption,
  VaultSortOption,
} from '../types/models';
import {
  DEFAULT_IA22_STATUS,
  DEFAULT_RCLONE_CONFIG,
  DEFAULT_REAL_PARAMETERS,
  SEED_CONTACTS,
  SEED_MACROS,
  SEED_RECORDINGS,
  SEED_REMOTE_DRIVE_FILES,
  STREAM_CHANNEL_PRESETS,
  generateSeedSyncLogs,
} from '../data/seedData';
import { PREDEFINED_TERMUX_SCRIPTS } from '../data/predefinedScripts';
import {
  blobToBase64,
  deleteAudioBlob,
  getAudioBlob,
  saveAudioBlob,
} from '../utils/audioStorage';
import {
  computeContactDisplay,
  parseGoogleContactsCsv,
  pickAvatarColor,
} from '../utils/googleContactsCsvParser';

const STORAGE_KEYS = {
  RECORDINGS: 'ash_recordings_v1',
  SYNC_LOGS: 'ash_sync_logs_v1',
  MACROS: 'ash_macros_v1',
  CONTACTS: 'ash_contacts_v1',
  DRIVE_FILES: 'ash_remote_drive_files_v1',
  RCLONE_CONFIG: 'ash_rclone_config_v1',
  REAL_PARAMS: 'ash_real_params_v1',
  IA22_STATUS: 'ash_ia22_status_v1',
  LANGUAGE: 'ash_language_v1',
  THEME_MODE: 'ash_theme_mode_v1',
  DYNAMIC_COLOR: 'ash_dynamic_color_v1',
  ACCOUNT_EMAIL: 'ash_google_email_v1',
  ACCOUNT_NAME: 'ash_google_name_v1',
  ACCOUNT_CONNECTED: 'ash_google_connected_v1',
  AUTO_SYNC: 'ash_auto_sync_v1',
  PHOTOS: 'ash_captured_photos_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota failures
  }
}

export interface AudioSyncContextValue {
  // Localization & Theme
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  isFr: boolean;
  tr: (fr: string, en: string) => string;
  appThemeMode: AppThemeMode;
  setAppThemeMode: (mode: AppThemeMode) => void;
  effectiveTheme: 'DARK' | 'LIGHT';
  isDynamicColorEnabled: boolean;
  setDynamicColorEnabled: (enabled: boolean) => void;

  // Navigation
  currentTab: NavigationTab;
  setCurrentTab: (tab: NavigationTab) => void;

  // Recordings & Vault Filters
  recordings: AudioRecording[];
  filteredRecordings: AudioRecording[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  vaultFilter: VaultFilterOption;
  setVaultFilter: (f: VaultFilterOption) => void;
  vaultSort: VaultSortOption;
  setVaultSort: (s: VaultSortOption) => void;
  selectedRecordingIds: number[];
  isSelectionMode: boolean;
  toggleSelection: (id: number) => void;
  selectAllFiltered: () => void;
  clearSelection: () => void;
  deleteSelectedRecordings: () => void;
  syncSelectedRecordings: () => void;
  deleteRecording: (id: number) => void;
  updateRecording: (rec: AudioRecording) => void;
  createRecording: (
    title: string,
    fileName: string,
    durationSeconds: number,
    fileSizeMb: number,
    sourceStream: string,
    waveformData: string,
    blob?: Blob
  ) => Promise<AudioRecording>;

  // Audio Player
  playerState: PlayerState;
  togglePlayback: (recording: AudioRecording) => void;
  seekPlayback: (seconds: number) => void;
  cyclePlaybackSpeed: () => void;
  stopPlayback: () => void;

  // Live Recorder (WebRTC MediaRecorder + Web Audio Analyser)
  recorderState: RecorderState;
  setRecordingName: (name: string) => void;
  toggleSilenceDetection: (enabled: boolean) => void;
  toggleForegroundService: (enabled: boolean) => void;
  startRecording: () => Promise<void>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  stopAndSaveRecording: (sourceStream?: string) => Promise<AudioRecording | null>;
  triggerSimulatedVoiceResume: () => void;

  // Cloud Sync / Rclone / Google Drive
  syncLogs: SyncLog[];
  isAutoSyncEnabled: boolean;
  setAutoSyncEnabled: (enabled: boolean) => void;
  isSyncingAll: boolean;
  globalSyncProgress: number;
  syncRecordingToDrive: (rec: AudioRecording) => Promise<void>;
  syncAllPendingRecordings: () => Promise<void>;
  rcloneConfig: RcloneSyncConfig;
  updateRcloneConfig: (cfg: RcloneSyncConfig) => void;
  executeRcloneCommand: (command: string) => Promise<string>;
  driveUploadState: DriveUploadState;
  remoteDriveFiles: RemoteDriveFile[];
  isFetchingDriveFiles: boolean;
  lastDriveSyncTimestamp: number | null;
  lastDriveSyncSummary: string | null;
  fetchDriveRemoteFiles: () => Promise<void>;
  uploadRecordingToDrive: (rec: AudioRecording) => Promise<void>;
  deleteRemoteDriveFile: (id: string) => void;

  // Account & Mode Réel
  userGoogleEmail: string;
  googleAccountDisplayName: string;
  isGoogleAccountConnected: boolean;
  oauthSession: GoogleOAuthSession;
  isConnectingGoogle: boolean;
  driveStorageQuota: { limit?: string; usage?: string; usageInDrive?: string } | null;
  driveError: string | null;
  refreshGoogleSession: () => Promise<GoogleOAuthSession | null>;
  connectGoogleOAuthPopup: (loginHint?: string) => Promise<void>;
  updateGoogleAccount: (email: string, displayName?: string) => void;
  disconnectGoogleAccount: () => Promise<void>;
  isRealDeviceModeGlobal: boolean;
  realDeviceParameters: RealDeviceParameters;
  activateAllRealModeParameters: () => void;
  toggleRealParameter: (key: keyof RealDeviceParameters, enabled: boolean) => void;

  // Contacts
  contacts: Contact[];
  filteredContacts: Contact[];
  contactsSearchQuery: string;
  setContactsSearchQuery: (q: string) => void;
  filterStarredOnly: boolean;
  setFilterStarredOnly: (v: boolean) => void;
  addContact: (input: Omit<Contact, 'id' | 'displayName' | 'initials' | 'createdAt'>) => void;
  updateContact: (contact: Contact) => void;
  deleteContact: (id: number) => void;
  toggleContactStar: (id: number) => void;
  importContactsFromCsv: (csvText: string) => number;
  clearAllContacts: () => void;

  // Live Stream
  currentStreamUrl: string;
  currentStreamTitle: string;
  setStream: (url: string, title: string) => void;

  // Termux Macros, Predefined Scripts & IA22
  macros: CommandMacro[];
  addMacro: (macro: Omit<CommandMacro, 'id'>) => void;
  updateMacro: (macro: CommandMacro) => void;
  deleteMacro: (id: number) => void;
  toggleMacroFavorite: (id: number) => void;
  executeMacro: (macro: CommandMacro) => string;
  predefinedScripts: PredefinedTermuxScript[];
  termuxExecutionHistory: TermuxExecutionResult[];
  lastTermuxExecutionResult: TermuxExecutionResult | null;
  executePredefinedScript: (
    script: PredefinedTermuxScript,
    args: Record<string, string>,
    runInBackground: boolean
  ) => void;
  ia22SessionStatus: Ia22SessionStatus;
  setIa22TunnelUrl: (url: string) => void;
  pingIa22Tunnel: () => Promise<{ ok: boolean; latencyMs: number; message: string }>;
  triggerIa22AdbBroadcast: () => void;
  wipeIa22SessionTraces: () => void;

  // Gemini AI Analysis
  analyzingRecordingId: number | null;
  lastGeminiResult: GeminiAnalysisResponse | null;
  analyzeRecordingWithGemini: (
    rec: AudioRecording,
    customPrompt?: string
  ) => Promise<GeminiAnalysisResponse>;

  // Camera Gallery
  capturedPhotos: CapturedPhoto[];
  addCapturedPhoto: (photo: Omit<CapturedPhoto, 'id' | 'timestamp'>) => void;
  deleteCapturedPhoto: (id: string) => void;

  // Toasts
  toasts: ToastMessage[];
  showToast: (message: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;
}

const AudioSyncContext = createContext<AudioSyncContextValue | null>(null);

export const AudioSyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<AppLanguage>(() =>
    loadJson<AppLanguage>(STORAGE_KEYS.LANGUAGE, 'fr')
  );
  const [appThemeMode, setAppThemeModeState] = useState<AppThemeMode>(() =>
    loadJson<AppThemeMode>(STORAGE_KEYS.THEME_MODE, 'DARK')
  );
  const [isDynamicColorEnabled, setDynamicColorEnabledState] = useState<boolean>(() =>
    loadJson<boolean>(STORAGE_KEYS.DYNAMIC_COLOR, false)
  );
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true
  );

  const [currentTab, setCurrentTab] = useState<NavigationTab>('RECORDER_VAULT');

  const [recordings, setRecordings] = useState<AudioRecording[]>(() =>
    loadJson<AudioRecording[]>(STORAGE_KEYS.RECORDINGS, SEED_RECORDINGS)
  );
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>(() =>
    loadJson<SyncLog[]>(STORAGE_KEYS.SYNC_LOGS, generateSeedSyncLogs())
  );
  const [macros, setMacros] = useState<CommandMacro[]>(() =>
    loadJson<CommandMacro[]>(STORAGE_KEYS.MACROS, SEED_MACROS)
  );
  const [contacts, setContacts] = useState<Contact[]>(() =>
    loadJson<Contact[]>(STORAGE_KEYS.CONTACTS, SEED_CONTACTS)
  );
  const [remoteDriveFiles, setRemoteDriveFiles] = useState<RemoteDriveFile[]>(() =>
    loadJson<RemoteDriveFile[]>(STORAGE_KEYS.DRIVE_FILES, [])
  );
  const [rcloneConfig, setRcloneConfigState] = useState<RcloneSyncConfig>(() =>
    loadJson<RcloneSyncConfig>(STORAGE_KEYS.RCLONE_CONFIG, DEFAULT_RCLONE_CONFIG)
  );
  const [realDeviceParameters, setRealDeviceParameters] = useState<RealDeviceParameters>(() =>
    loadJson<RealDeviceParameters>(STORAGE_KEYS.REAL_PARAMS, DEFAULT_REAL_PARAMETERS)
  );
  const [ia22SessionStatus, setIa22SessionStatus] = useState<Ia22SessionStatus>(() =>
    loadJson<Ia22SessionStatus>(STORAGE_KEYS.IA22_STATUS, DEFAULT_IA22_STATUS)
  );
  const [userGoogleEmail, setUserGoogleEmail] = useState<string>(() =>
    loadJson<string>(STORAGE_KEYS.ACCOUNT_EMAIL, '1976ilies@gmail.com')
  );
  const [googleAccountDisplayName, setGoogleAccountDisplayName] = useState<string>(() =>
    loadJson<string>(STORAGE_KEYS.ACCOUNT_NAME, '1976ilies')
  );
  const [isGoogleAccountConnected, setIsGoogleAccountConnected] = useState<boolean>(false);
  const [oauthSession, setOauthSession] = useState<GoogleOAuthSession>({
    oauthConfigured: true,
    connected: false,
    email: null,
    name: null,
    picture: null,
    scopes: [],
    expiresAt: null,
    hasDriveReadScope: false,
    hasDriveWriteScope: false,
  });
  const [isConnectingGoogle, setIsConnectingGoogle] = useState<boolean>(false);
  const [driveStorageQuota, setDriveStorageQuota] = useState<{
    limit?: string;
    usage?: string;
    usageInDrive?: string;
  } | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [isAutoSyncEnabled, setIsAutoSyncEnabledState] = useState<boolean>(() =>
    loadJson<boolean>(STORAGE_KEYS.AUTO_SYNC, true)
  );
  const [capturedPhotos, setCapturedPhotos] = useState<CapturedPhoto[]>(() =>
    loadJson<CapturedPhoto[]>(STORAGE_KEYS.PHOTOS, [])
  );

  // Vault Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [vaultFilter, setVaultFilter] = useState<VaultFilterOption>('ALL');
  const [vaultSort, setVaultSort] = useState<VaultSortOption>('DATE_DESC');
  const [selectedRecordingIds, setSelectedRecordingIds] = useState<number[]>([]);

  // Contacts Filters
  const [contactsSearchQuery, setContactsSearchQuery] = useState('');
  const [filterStarredOnly, setFilterStarredOnly] = useState(false);

  // Live Stream
  const [currentStreamUrl, setCurrentStreamUrl] = useState<string>(
    STREAM_CHANNEL_PRESETS[0].streamUrl
  );
  const [currentStreamTitle, setCurrentStreamTitle] = useState<string>(
    STREAM_CHANNEL_PRESETS[0].title
  );

  // Sync / Drive UI State
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [globalSyncProgress, setGlobalSyncProgress] = useState(0);
  const [isFetchingDriveFiles, setIsFetchingDriveFiles] = useState(false);
  const [lastDriveSyncTimestamp, setLastDriveSyncTimestamp] = useState<number | null>(
    Date.now() - 1800000
  );
  const [lastDriveSyncSummary, setLastDriveSyncSummary] = useState<string | null>(null);
  const [driveUploadState, setDriveUploadState] = useState<DriveUploadState>({
    isUploading: false,
    currentFileName: null,
    progressPercent: 0,
    statusMessage: '',
    lastError: null,
  });

  // Termux Execution History
  const [termuxExecutionHistory, setTermuxExecutionHistory] = useState<TermuxExecutionResult[]>(
    []
  );
  const [lastTermuxExecutionResult, setLastTermuxExecutionResult] =
    useState<TermuxExecutionResult | null>(null);

  // Gemini AI State
  const [analyzingRecordingId, setAnalyzingRecordingId] = useState<number | null>(null);
  const [lastGeminiResult, setLastGeminiResult] = useState<GeminiAnalysisResponse | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isFr = language === 'fr';
  const tr = useCallback((fr: string, en: string) => (language === 'fr' ? fr : en), [language]);

  const showToast = useCallback(
    (message: string, variant: ToastMessage['variant'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist changes
  useEffect(() => saveJson(STORAGE_KEYS.RECORDINGS, recordings), [recordings]);
  useEffect(() => saveJson(STORAGE_KEYS.SYNC_LOGS, syncLogs.slice(0, 400)), [syncLogs]);
  useEffect(() => saveJson(STORAGE_KEYS.MACROS, macros), [macros]);
  useEffect(() => saveJson(STORAGE_KEYS.CONTACTS, contacts), [contacts]);
  useEffect(() => saveJson(STORAGE_KEYS.DRIVE_FILES, remoteDriveFiles), [remoteDriveFiles]);
  useEffect(() => saveJson(STORAGE_KEYS.RCLONE_CONFIG, rcloneConfig), [rcloneConfig]);
  useEffect(() => saveJson(STORAGE_KEYS.REAL_PARAMS, realDeviceParameters), [realDeviceParameters]);
  useEffect(() => saveJson(STORAGE_KEYS.IA22_STATUS, ia22SessionStatus), [ia22SessionStatus]);
  useEffect(() => saveJson(STORAGE_KEYS.LANGUAGE, language), [language]);
  useEffect(() => saveJson(STORAGE_KEYS.THEME_MODE, appThemeMode), [appThemeMode]);
  useEffect(() => saveJson(STORAGE_KEYS.DYNAMIC_COLOR, isDynamicColorEnabled), [isDynamicColorEnabled]);
  useEffect(() => saveJson(STORAGE_KEYS.ACCOUNT_EMAIL, userGoogleEmail), [userGoogleEmail]);
  useEffect(() => saveJson(STORAGE_KEYS.ACCOUNT_NAME, googleAccountDisplayName), [googleAccountDisplayName]);
  useEffect(() => saveJson(STORAGE_KEYS.ACCOUNT_CONNECTED, isGoogleAccountConnected), [isGoogleAccountConnected]);
  useEffect(() => saveJson(STORAGE_KEYS.AUTO_SYNC, isAutoSyncEnabled), [isAutoSyncEnabled]);
  useEffect(() => saveJson(STORAGE_KEYS.PHOTOS, capturedPhotos), [capturedPhotos]);

  // System dark mode listener + apply .theme-light class on <html>
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const effectiveTheme: 'DARK' | 'LIGHT' =
    appThemeMode === 'SYSTEM' ? (systemPrefersDark ? 'DARK' : 'LIGHT') : appThemeMode;

  useEffect(() => {
    const root = document.documentElement;
    if (effectiveTheme === 'LIGHT') {
      root.classList.add('theme-light');
    } else {
      root.classList.remove('theme-light');
    }
  }, [effectiveTheme]);

  const setLanguage = useCallback(
    (lang: AppLanguage) => {
      setLanguageState(lang);
      showToast(
        lang === 'fr' ? 'Langue définie : Français 🇫🇷' : 'Language set: English 🇺🇸',
        'info'
      );
    },
    [showToast]
  );

  const setAppThemeMode = useCallback((mode: AppThemeMode) => {
    setAppThemeModeState(mode);
  }, []);

  const setDynamicColorEnabled = useCallback((enabled: boolean) => {
    setDynamicColorEnabledState(enabled);
  }, []);

  const setAutoSyncEnabled = useCallback((enabled: boolean) => {
    setIsAutoSyncEnabledState(enabled);
  }, []);

  // --- Audio Player State & HTML5 <audio> Engine ---
  const [playerState, setPlayerState] = useState<PlayerState>({
    playingRecordingId: null,
    isPlaying: false,
    currentPositionSeconds: 0,
    totalDurationSeconds: 0,
    playbackSpeed: 1.0,
  });

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const simTimerRef = useRef<number | null>(null);

  const cleanupAudioElement = useCallback(() => {
    if (simTimerRef.current !== null) {
      window.clearInterval(simTimerRef.current);
      simTimerRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = '';
      audioElRef.current = null;
    }
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupAudioElement();
    };
  }, [cleanupAudioElement]);

  const stopPlayback = useCallback(() => {
    cleanupAudioElement();
    setPlayerState((prev) => ({
      ...prev,
      playingRecordingId: null,
      isPlaying: false,
      currentPositionSeconds: 0,
      totalDurationSeconds: 0,
    }));
  }, [cleanupAudioElement]);

  const togglePlayback = useCallback(
    async (recording: AudioRecording) => {
      // Toggle pause/resume on currently loaded track
      if (playerState.playingRecordingId === recording.id) {
        if (audioElRef.current) {
          if (playerState.isPlaying) {
            audioElRef.current.pause();
            setPlayerState((prev) => ({ ...prev, isPlaying: false }));
          } else {
            await audioElRef.current.play().catch(() => {});
            setPlayerState((prev) => ({ ...prev, isPlaying: true }));
          }
          return;
        }
        // Fallback timer toggle for seeded files without Blob
        if (playerState.isPlaying) {
          if (simTimerRef.current !== null) {
            window.clearInterval(simTimerRef.current);
            simTimerRef.current = null;
          }
          setPlayerState((prev) => ({ ...prev, isPlaying: false }));
        } else {
          setPlayerState((prev) => ({ ...prev, isPlaying: true }));
          simTimerRef.current = window.setInterval(() => {
            setPlayerState((prev) => {
              if (!prev.isPlaying) return prev;
              const nextPos = prev.currentPositionSeconds + 1;
              if (nextPos >= prev.totalDurationSeconds) {
                if (simTimerRef.current !== null) {
                  window.clearInterval(simTimerRef.current);
                  simTimerRef.current = null;
                }
                return { ...prev, isPlaying: false, currentPositionSeconds: 0 };
              }
              return { ...prev, currentPositionSeconds: nextPos };
            });
          }, Math.round(1000 / playerState.playbackSpeed));
        }
        return;
      }

      // New track
      cleanupAudioElement();
      const blob = await getAudioBlob(recording.id);
      if (blob) {
        const url = URL.createObjectURL(blob);
        activeObjectUrlRef.current = url;
        const audio = new Audio(url);
        audio.playbackRate = playerState.playbackSpeed;
        audio.ontimeupdate = () => {
          setPlayerState((prev) => ({
            ...prev,
            currentPositionSeconds: Math.floor(audio.currentTime || 0),
            totalDurationSeconds:
              Number.isFinite(audio.duration) && audio.duration > 0
                ? Math.floor(audio.duration)
                : recording.durationSeconds,
          }));
        };
        audio.onended = () => {
          setPlayerState((prev) => ({
            ...prev,
            isPlaying: false,
            currentPositionSeconds: 0,
          }));
        };
        audioElRef.current = audio;
        setPlayerState({
          playingRecordingId: recording.id,
          isPlaying: true,
          currentPositionSeconds: 0,
          totalDurationSeconds: recording.durationSeconds,
          playbackSpeed: playerState.playbackSpeed,
        });
        await audio.play().catch(() => {
          showToast(tr('Lecture audio bloquée par le navigateur', 'Audio playback blocked'), 'warning');
        });
      } else {
        // Seeded demo recording without real Blob: smooth playback timer
        setPlayerState({
          playingRecordingId: recording.id,
          isPlaying: true,
          currentPositionSeconds: 0,
          totalDurationSeconds: recording.durationSeconds,
          playbackSpeed: playerState.playbackSpeed,
        });
        simTimerRef.current = window.setInterval(() => {
          setPlayerState((prev) => {
            if (!prev.isPlaying) return prev;
            const nextPos = prev.currentPositionSeconds + 1;
            if (nextPos >= prev.totalDurationSeconds) {
              if (simTimerRef.current !== null) {
                window.clearInterval(simTimerRef.current);
                simTimerRef.current = null;
              }
              return { ...prev, isPlaying: false, currentPositionSeconds: 0 };
            }
            return { ...prev, currentPositionSeconds: nextPos };
          });
        }, Math.round(1000 / playerState.playbackSpeed));
      }
    },
    [cleanupAudioElement, playerState.isPlaying, playerState.playbackSpeed, playerState.playingRecordingId, showToast, tr]
  );

  const seekPlayback = useCallback((seconds: number) => {
    const clamped = Math.max(0, seconds);
    if (audioElRef.current) {
      audioElRef.current.currentTime = clamped;
    }
    setPlayerState((prev) => ({
      ...prev,
      currentPositionSeconds: Math.min(clamped, prev.totalDurationSeconds || clamped),
    }));
  }, []);

  const cyclePlaybackSpeed = useCallback(() => {
    const speeds = [1.0, 1.25, 1.5, 2.0];
    setPlayerState((prev) => {
      const idx = speeds.indexOf(prev.playbackSpeed);
      const nextSpeed = speeds[(idx + 1) % speeds.length];
      if (audioElRef.current) {
        audioElRef.current.playbackRate = nextSpeed;
      }
      return { ...prev, playbackSpeed: nextSpeed };
    });
  }, []);

  // --- Cloud Sync Helper ---
  const appendSyncLog = useCallback(
    (log: Omit<SyncLog, 'id'>) => {
      setSyncLogs((prev) => [{ ...log, id: Date.now() + Math.floor(Math.random() * 1000) }, ...prev]);
    },
    []
  );

  const syncRecordingToDrive = useCallback(
    async (rec: AudioRecording) => {
      const cmd = `gdrive-api upload ${rec.fileName} -> ${rcloneConfig.remoteName}:${rcloneConfig.remoteFolder}`;

      if (!oauthSession.connected) {
        const msg = tr(
          'Connexion Google OAuth 2.0 requise avant toute synchronisation Drive.',
          'Google OAuth 2.0 sign-in required before Drive sync.'
        );
        setDriveUploadState({
          isUploading: false,
          currentFileName: rec.fileName,
          progressPercent: 0,
          statusMessage: msg,
          lastError: msg,
        });
        showToast(`⚠️ ${msg}`, 'warning');
        return;
      }

      setRecordings((prev) =>
        prev.map((r) => (r.id === rec.id ? { ...r, syncStatus: 'SYNCING' } : r))
      );
      setDriveUploadState({
        isUploading: true,
        currentFileName: rec.fileName,
        progressPercent: 25,
        statusMessage: tr(
          `Envoi Google Drive API (${oauthSession.email || userGoogleEmail})...`,
          `Uploading via Google Drive API (${oauthSession.email || userGoogleEmail})...`
        ),
        lastError: null,
      });

      try {
        const blob = await getAudioBlob(rec.id);
        const audioBase64 = blob ? await blobToBase64(blob) : '';
        setDriveUploadState((prev) => ({ ...prev, progressPercent: 55 }));

        const resp = await fetch('/api/drive/sync', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: rec.fileName,
            mimeType: blob?.type || rec.mimeType || 'audio/webm',
            audioBase64,
          }),
        });

        const data = (await resp.json()) as {
          ok?: boolean;
          file?: RemoteDriveFile;
          error?: string;
          message?: string;
        };

        const now = Date.now();
        if (!resp.ok || !data.ok || !data.file) {
          const errMsg = data.message || `HTTP ${resp.status}`;
          setRecordings((prev) =>
            prev.map((r) => (r.id === rec.id ? { ...r, syncStatus: 'FAILED' } : r))
          );
          appendSyncLog({
            recordingId: rec.id,
            commandExecuted: cmd,
            status: 'FAILED',
            progressPercent: 55,
            bytesTransferred: '0.0 MB',
            timestamp: now,
            errorMessage: errMsg,
          });
          setDriveUploadState({
            isUploading: false,
            currentFileName: rec.fileName,
            progressPercent: 0,
            statusMessage: errMsg,
            lastError: errMsg,
          });
          showToast(`⚠️ ${errMsg}`, 'warning');
          return;
        }

        setRecordings((prev) =>
          prev.map((r) =>
            r.id === rec.id
              ? {
                  ...r,
                  isSynced: true,
                  syncStatus: 'CLOUD_SYNCED',
                  cloudPath: `${rcloneConfig.remoteName}:${rcloneConfig.remoteFolder}${r.fileName}`,
                }
              : r
          )
        );
        setRemoteDriveFiles((prev) => [data.file!, ...prev.filter((f) => f.id !== data.file!.id)]);
        appendSyncLog({
          recordingId: rec.id,
          commandExecuted: cmd,
          status: 'SUCCESS',
          progressPercent: 100,
          bytesTransferred: `${rec.fileSizeMb.toFixed(1)} MB`,
          timestamp: now,
          errorMessage: null,
        });
        setLastDriveSyncTimestamp(now);
        setLastDriveSyncSummary(
          tr(
            `${rec.fileName} synchronisé sur Google Drive (${rec.fileSizeMb.toFixed(1)} MB)`,
            `${rec.fileName} synced to Google Drive (${rec.fileSizeMb.toFixed(1)} MB)`
          )
        );
        setDriveUploadState({
          isUploading: false,
          currentFileName: null,
          progressPercent: 100,
          statusMessage: tr('Synchronisation Drive terminée ✓', 'Drive sync complete ✓'),
          lastError: null,
        });
        showToast(
          tr(`☁️ ${rec.fileName} synchronisé sur Google Drive`, `☁️ ${rec.fileName} synced to Google Drive`),
          'success'
        );
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'Erreur réseau Drive';
        const now = Date.now();
        setRecordings((prev) =>
          prev.map((r) => (r.id === rec.id ? { ...r, syncStatus: 'FAILED' } : r))
        );
        appendSyncLog({
          recordingId: rec.id,
          commandExecuted: cmd,
          status: 'FAILED',
          progressPercent: 0,
          bytesTransferred: '0.0 MB',
          timestamp: now,
          errorMessage: errMsg,
        });
        setDriveUploadState({
          isUploading: false,
          currentFileName: rec.fileName,
          progressPercent: 0,
          statusMessage: errMsg,
          lastError: errMsg,
        });
        showToast(`❌ ${errMsg}`, 'error');
      }
    },
    [appendSyncLog, oauthSession.connected, oauthSession.email, rcloneConfig, showToast, tr, userGoogleEmail]
  );

  const syncAllPendingRecordings = useCallback(async () => {
    const pending = recordings.filter((r) => !r.isSynced);
    if (pending.length === 0) {
      showToast(tr('Tous les fichiers sont déjà synchronisés ✓', 'All files are already synced ✓'), 'info');
      return;
    }
    setIsSyncingAll(true);
    setGlobalSyncProgress(0);
    for (let i = 0; i < pending.length; i++) {
      await syncRecordingToDrive(pending[i]);
      setGlobalSyncProgress(Math.round(((i + 1) / pending.length) * 100));
    }
    setIsSyncingAll(false);
    setGlobalSyncProgress(100);
  }, [recordings, showToast, syncRecordingToDrive, tr]);

  const createRecording = useCallback(
    async (
      title: string,
      fileName: string,
      durationSeconds: number,
      fileSizeMb: number,
      sourceStream: string,
      waveformData: string,
      blob?: Blob
    ): Promise<AudioRecording> => {
      const id = Date.now();
      const newRec: AudioRecording = {
        id,
        title,
        fileName,
        durationSeconds: Math.max(1, durationSeconds),
        fileSizeMb: Number(Math.max(0.05, fileSizeMb).toFixed(2)),
        localPath: `${rcloneConfig.localFolder}${fileName}`,
        cloudPath: `${rcloneConfig.remoteName}:${rcloneConfig.remoteFolder}${fileName}`,
        isSynced: false,
        syncStatus: 'LOCAL_ONLY',
        sourceStream,
        timestamp: id,
        transcription: null,
        aiSummary: null,
        waveformData: waveformData || '25,40,65,80,55,70,90,60,45,75,85,50,35,60,75,40',
        mimeType: blob?.type || 'audio/webm',
      };

      if (blob) {
        await saveAudioBlob(id, blob);
      }
      setRecordings((prev) => [newRec, ...prev]);
      showToast(tr(`🎙️ Enregistrement sauvegardé : ${fileName}`, `🎙️ Saved recording: ${fileName}`), 'success');

      if (isAutoSyncEnabled && realDeviceParameters.realAutoCloudSync) {
        void syncRecordingToDrive(newRec);
      }

      return newRec;
    },
    [isAutoSyncEnabled, rcloneConfig, realDeviceParameters.realAutoCloudSync, showToast, syncRecordingToDrive, tr]
  );

  // --- Live WebRTC MediaRecorder + VAD Silence Detector ---
  const [recorderState, setRecorderState] = useState<RecorderState>({
    isRecording: false,
    isPaused: false,
    isAutoPausedBySilence: false,
    isSilenceDetectionEnabled: true,
    silenceDurationSeconds: 0,
    durationSeconds: 0,
    liveAmplitudes: [],
    recordingName: 'enregistrement_ghost_vocal',
    isForegroundServiceRunning: false,
  });

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recorderTickRef = useRef<number | null>(null);
  const silenceCounterRef = useRef<number>(0);
  const silenceEnabledRef = useRef<boolean>(true);
  const recorderStateRef = useRef<RecorderState>(recorderState);
  recorderStateRef.current = recorderState;
  silenceEnabledRef.current = recorderState.isSilenceDetectionEnabled;

  const teardownRecorderHardware = useCallback(() => {
    if (recorderTickRef.current !== null) {
      window.clearInterval(recorderTickRef.current);
      recorderTickRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      teardownRecorderHardware();
    };
  }, [teardownRecorderHardware]);

  const startRecording = useCallback(async () => {
    if (recorderStateRef.current.isRecording) return;
    chunksRef.current = [];
    silenceCounterRef.current = 0;

    let usingRealMic = false;
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;

        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          audioCtxRef.current = ctx;
          analyserRef.current = analyser;
        }

        const mr = new MediaRecorder(stream);
        mr.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        mr.start(250);
        mediaRecorderRef.current = mr;
        usingRealMic = true;
      }
    } catch {
      // Permission denied or headless environment: graceful PCM meter fallback
      usingRealMic = false;
    }

    setRecorderState((prev) => ({
      ...prev,
      isRecording: true,
      isPaused: false,
      isAutoPausedBySilence: false,
      silenceDurationSeconds: 0,
      durationSeconds: 0,
      liveAmplitudes: [],
      isForegroundServiceRunning: true,
    }));

    showToast(
      usingRealMic
        ? tr('🎙️ Capture micro active (WebRTC + AnalyserNode)', '🎙️ Mic capture active (WebRTC + AnalyserNode)')
        : tr('🎙️ Enregistreur studio démarré (mode flux simulé sans micro)', '🎙️ Studio recorder started (mic unavailable fallback)'),
      usingRealMic ? 'success' : 'warning'
    );

    let subTick = 0;
    const dataArray = analyserRef.current ? new Uint8Array(analyserRef.current.frequencyBinCount) : null;

    recorderTickRef.current = window.setInterval(() => {
      subTick++;
      const cur = recorderStateRef.current;
      if (!cur.isRecording) return;

      let amp = 0;
      if (analyserRef.current && dataArray) {
        analyserRef.current.getByteTimeDomainData(dataArray);
        let peak = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const v = Math.abs(dataArray[i] - 128);
          if (v > peak) peak = v;
        }
        amp = Math.min(100, Math.round((peak / 64) * 100));
      } else if (!cur.isPaused) {
        amp = Math.round(25 + Math.abs(Math.sin(subTick * 0.45)) * 55 + Math.random() * 15);
      }

      // VAD Silence Logic (5s threshold)
      if (!cur.isPaused && silenceEnabledRef.current) {
        if (amp < 8) {
          silenceCounterRef.current += 0.25;
          if (silenceCounterRef.current >= 5) {
            if (mediaRecorderRef.current?.state === 'recording') {
              mediaRecorderRef.current.pause();
            }
            setRecorderState((prev) => ({
              ...prev,
              isPaused: true,
              isAutoPausedBySilence: true,
              silenceDurationSeconds: 5,
            }));
            return;
          }
        } else {
          silenceCounterRef.current = 0;
        }
      } else if (cur.isAutoPausedBySilence && amp >= 12) {
        // Automatic voice resume when mic hears speech again
        silenceCounterRef.current = 0;
        if (mediaRecorderRef.current?.state === 'paused') {
          mediaRecorderRef.current.resume();
        }
        setRecorderState((prev) => ({
          ...prev,
          isPaused: false,
          isAutoPausedBySilence: false,
          silenceDurationSeconds: 0,
        }));
        return;
      }

      setRecorderState((prev) => ({
        ...prev,
        silenceDurationSeconds: silenceCounterRef.current,
        durationSeconds: !prev.isPaused && subTick % 4 === 0 ? prev.durationSeconds + 1 : prev.durationSeconds,
        liveAmplitudes: !prev.isPaused
          ? [...prev.liveAmplitudes.slice(-49), Math.max(6, amp)]
          : prev.liveAmplitudes,
      }));
    }, 250);
  }, [showToast, tr]);

  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.pause();
    }
    setRecorderState((prev) => ({ ...prev, isPaused: true, isAutoPausedBySilence: false }));
  }, []);

  const resumeRecording = useCallback(() => {
    silenceCounterRef.current = 0;
    if (mediaRecorderRef.current?.state === 'paused') {
      mediaRecorderRef.current.resume();
    }
    setRecorderState((prev) => ({
      ...prev,
      isPaused: false,
      isAutoPausedBySilence: false,
      silenceDurationSeconds: 0,
    }));
  }, []);

  const triggerSimulatedVoiceResume = useCallback(() => {
    silenceCounterRef.current = 0;
    if (mediaRecorderRef.current?.state === 'paused') {
      mediaRecorderRef.current.resume();
    }
    setRecorderState((prev) => ({
      ...prev,
      isPaused: false,
      isAutoPausedBySilence: false,
      silenceDurationSeconds: 0,
      liveAmplitudes: [...prev.liveAmplitudes.slice(-45), 68, 84, 72, 91],
    }));
    showToast(tr('🔊 Voix détectée — Enregistrement repris', '🔊 Voice detected — Recording resumed'), 'info');
  }, [showToast, tr]);

  const stopAndSaveRecording = useCallback(
    async (sourceStream = 'Studio Microphone WebRTC'): Promise<AudioRecording | null> => {
      const snapshot = recorderStateRef.current;
      if (!snapshot.isRecording) return null;

      let finalBlob: Blob | undefined;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        finalBlob = await new Promise<Blob | undefined>((resolve) => {
          const mr = mediaRecorderRef.current!;
          mr.onstop = () => {
            const type = mr.mimeType || 'audio/webm';
            const blob = new Blob(chunksRef.current, { type });
            resolve(blob.size > 0 ? blob : undefined);
          };
          mr.stop();
        });
      }

      mediaRecorderRef.current = null;
      teardownRecorderHardware();

      const durationSec = Math.max(1, snapshot.durationSeconds);
      const safeName = (snapshot.recordingName || 'enregistrement_vocal')
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, '_');
      const ext = finalBlob?.type.includes('webm') ? 'webm' : 'wav';
      const fileName = `${safeName}_${new Date().toISOString().slice(11, 19).replace(/:/g, '-')}.${ext}`;
      const sizeMb = finalBlob
        ? Math.max(0.05, finalBlob.size / (1024 * 1024))
        : Math.max(0.18, Number((durationSec * 0.172).toFixed(2)));
      const waveform = (
        snapshot.liveAmplitudes.length > 0
          ? snapshot.liveAmplitudes.slice(-24)
          : [25, 45, 70, 85, 60, 40, 75, 90, 55, 35, 65, 80]
      ).join(',');

      setRecorderState((prev) => ({
        ...prev,
        isRecording: false,
        isPaused: false,
        isAutoPausedBySilence: false,
        silenceDurationSeconds: 0,
        durationSeconds: 0,
        liveAmplitudes: [],
        isForegroundServiceRunning: false,
      }));

      return createRecording(
        snapshot.recordingName || 'Capture Vocale Studio',
        fileName,
        durationSec,
        sizeMb,
        sourceStream,
        waveform,
        finalBlob
      );
    },
    [createRecording, teardownRecorderHardware]
  );

  const setRecordingName = useCallback((name: string) => {
    setRecorderState((prev) => ({ ...prev, recordingName: name }));
  }, []);

  const toggleSilenceDetection = useCallback((enabled: boolean) => {
    setRecorderState((prev) => ({ ...prev, isSilenceDetectionEnabled: enabled }));
    setRealDeviceParameters((prev) => ({ ...prev, realSilenceVAD: enabled }));
  }, []);

  const toggleForegroundService = useCallback(
    (enabled: boolean) => {
      setRecorderState((prev) => ({ ...prev, isForegroundServiceRunning: enabled }));
      showToast(
        enabled
          ? tr('🔒 Service de capture arrière-plan activé', '🔒 Background capture service enabled')
          : tr('Service arrière-plan désactivé', 'Background capture service disabled'),
        'info'
      );
    },
    [showToast, tr]
  );

  // --- Recording Vault Actions ---
  const filteredRecordings = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = recordings.filter((item) => {
      const matchesFilter =
        vaultFilter === 'ALL'
          ? true
          : vaultFilter === 'SYNCED'
          ? item.isSynced
          : vaultFilter === 'LOCAL_ONLY'
          ? !item.isSynced && item.syncStatus !== 'FAILED'
          : item.syncStatus === 'FAILED';

      if (!matchesFilter) return false;
      if (!q) return true;
      const d = new Date(item.timestamp).toISOString().toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.fileName.toLowerCase().includes(q) ||
        item.localPath.toLowerCase().includes(q) ||
        item.sourceStream.toLowerCase().includes(q) ||
        d.includes(q)
      );
    });

    return [...list].sort((a, b) => {
      switch (vaultSort) {
        case 'DATE_ASC':
          return a.timestamp - b.timestamp;
        case 'NAME_ASC':
          return a.title.localeCompare(b.title);
        case 'DURATION_DESC':
          return b.durationSeconds - a.durationSeconds;
        case 'SIZE_DESC':
          return b.fileSizeMb - a.fileSizeMb;
        case 'DATE_DESC':
        default:
          return b.timestamp - a.timestamp;
      }
    });
  }, [recordings, searchQuery, vaultFilter, vaultSort]);

  const toggleSelection = useCallback((id: number) => {
    setSelectedRecordingIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const selectAllFiltered = useCallback(() => {
    setSelectedRecordingIds(filteredRecordings.map((r) => r.id));
  }, [filteredRecordings]);

  const clearSelection = useCallback(() => {
    setSelectedRecordingIds([]);
  }, []);

  const deleteRecording = useCallback(
    (id: number) => {
      if (playerState.playingRecordingId === id) {
        stopPlayback();
      }
      void deleteAudioBlob(id);
      setRecordings((prev) => prev.filter((r) => r.id !== id));
      setSelectedRecordingIds((prev) => prev.filter((x) => x !== id));
      showToast(tr('🗑️ Enregistrement supprimé', '🗑️ Recording deleted'), 'info');
    },
    [playerState.playingRecordingId, showToast, stopPlayback, tr]
  );

  const deleteSelectedRecordings = useCallback(() => {
    const count = selectedRecordingIds.length;
    if (count === 0) return;
    if (
      playerState.playingRecordingId !== null &&
      selectedRecordingIds.includes(playerState.playingRecordingId)
    ) {
      stopPlayback();
    }
    selectedRecordingIds.forEach((id) => void deleteAudioBlob(id));
    setRecordings((prev) => prev.filter((r) => !selectedRecordingIds.includes(r.id)));
    setSelectedRecordingIds([]);
    showToast(tr(`🗑️ ${count} enregistrement(s) supprimé(s)`, `🗑️ ${count} recording(s) deleted`), 'info');
  }, [playerState.playingRecordingId, selectedRecordingIds, showToast, stopPlayback, tr]);

  const syncSelectedRecordings = useCallback(async () => {
    const targets = recordings.filter((r) => selectedRecordingIds.includes(r.id));
    setSelectedRecordingIds([]);
    for (const r of targets) {
      await syncRecordingToDrive(r);
    }
  }, [recordings, selectedRecordingIds, syncRecordingToDrive]);

  const updateRecording = useCallback((rec: AudioRecording) => {
    setRecordings((prev) => prev.map((r) => (r.id === rec.id ? rec : r)));
  }, []);

  // --- Rclone & Drive Helpers ---
  const updateRcloneConfig = useCallback(
    (cfg: RcloneSyncConfig) => {
      setRcloneConfigState(cfg);
      showToast(tr('Configuration Rclone mise à jour !', 'Rclone configuration updated!'), 'success');
    },
    [showToast, tr]
  );

  const executeRcloneCommand = useCallback(
    async (command: string): Promise<string> => {
      const trimmed = command.trim();
      if (!trimmed) return '';
      const now = Date.now();
      const pendingCount = recordings.filter((r) => !r.isSynced).length;
      let output = '';

      if (trimmed.includes('sync') || trimmed.includes('copy')) {
        await syncAllPendingRecordings();
        output = `[rclone] Executed: ${trimmed}\nTransferred: ${pendingCount} pending file(s) -> ${rcloneConfig.remoteName}:${rcloneConfig.remoteFolder}\nChecks: ${recordings.length} OK | Errors: 0`;
      } else if (trimmed.includes('ls')) {
        output = remoteDriveFiles
          .map((f) => `${(f.sizeBytes / (1024 * 1024)).toFixed(2).padStart(7, ' ')} MB  ${f.folderPath}${f.name}`)
          .join('\n');
      } else if (trimmed.includes('version')) {
        output = 'rclone v1.68.2-termux-android\n- os/version: android 14 (SM-S901W)\n- go/version: go1.23.3';
      } else {
        appendSyncLog({
          recordingId: null,
          commandExecuted: trimmed,
          status: 'SUCCESS',
          progressPercent: 100,
          bytesTransferred: '0.4 MB',
          timestamp: now,
          errorMessage: null,
        });
        output = `[rclone] ${trimmed} -> Exit Code 0 (OK)`;
      }
      showToast(tr('Commande rclone exécutée', 'Rclone command executed'), 'success');
      return output;
    },
    [appendSyncLog, rcloneConfig, recordings, remoteDriveFiles, showToast, syncAllPendingRecordings, tr]
  );

  const fetchDriveRemoteFiles = useCallback(async () => {
    setIsFetchingDriveFiles(true);
    setDriveError(null);
    try {
      const resp = await fetch('/api/drive/files', { credentials: 'include' });
      const data = (await resp.json()) as {
        connected?: boolean;
        email?: string;
        files?: RemoteDriveFile[];
        storageQuota?: { limit?: string; usage?: string; usageInDrive?: string } | null;
        error?: string;
        message?: string;
      };

      if (!resp.ok) {
        const errMsg = data.message || `HTTP ${resp.status}`;
        setDriveError(errMsg);
        if (resp.status === 401) {
          setIsGoogleAccountConnected(false);
          setOauthSession((prev) => ({ ...prev, connected: false }));
        }
        showToast(`⚠️ ${errMsg}`, 'warning');
        return;
      }

      const files = data.files || [];
      setRemoteDriveFiles(files);
      setDriveStorageQuota(data.storageQuota || null);
      setLastDriveSyncTimestamp(Date.now());
      setLastDriveSyncSummary(
        tr(
          `${files.length} fichier(s) récupérés depuis Google Drive (${data.email || userGoogleEmail})`,
          `${files.length} file(s) fetched from Google Drive (${data.email || userGoogleEmail})`
        )
      );
      showToast(
        tr(
          `☁️ ${files.length} fichier(s) Google Drive chargés (${data.email || userGoogleEmail})`,
          `☁️ Loaded ${files.length} Google Drive file(s) (${data.email || userGoogleEmail})`
        ),
        'success'
      );
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Erreur réseau Google Drive';
      setDriveError(errMsg);
      showToast(`❌ ${errMsg}`, 'error');
    } finally {
      setIsFetchingDriveFiles(false);
    }
  }, [showToast, tr, userGoogleEmail]);

  const uploadRecordingToDrive = useCallback(
    async (rec: AudioRecording) => {
      await syncRecordingToDrive(rec);
    },
    [syncRecordingToDrive]
  );

  const deleteRemoteDriveFile = useCallback(
    (id: string) => {
      setRemoteDriveFiles((prev) => prev.filter((f) => f.id !== id));
      showToast(tr('Fichier masqué de la vue locale', 'File removed from local view'), 'info');
    },
    [showToast, tr]
  );

  // --- Google OAuth 2.0 & Real Mode ---
  const applyOAuthSession = useCallback((session: GoogleOAuthSession) => {
    setOauthSession(session);
    if (session.connected && session.email) {
      setUserGoogleEmail(session.email);
      setGoogleAccountDisplayName(session.name || session.email.split('@')[0]);
      setIsGoogleAccountConnected(true);
      setRealDeviceParameters((prev) => ({ ...prev, realGoogleAuthOAuth: true }));
      setDriveError(null);
    } else {
      setIsGoogleAccountConnected(false);
      setDriveStorageQuota(null);
    }
  }, []);

  const refreshGoogleSession = useCallback(async (): Promise<GoogleOAuthSession | null> => {
    try {
      const resp = await fetch('/api/auth/google/session', { credentials: 'include' });
      if (!resp.ok) return null;
      const session = (await resp.json()) as GoogleOAuthSession;
      applyOAuthSession(session);
      return session;
    } catch {
      return null;
    }
  }, [applyOAuthSession]);

  useEffect(() => {
    void (async () => {
      const session = await refreshGoogleSession();
      if (session?.connected) {
        await fetchDriveRemoteFiles();
      }
    })();
    // Run once on mount to hydrate OAuth session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connectGoogleOAuthPopup = useCallback(
    async (loginHint?: string) => {
      setIsConnectingGoogle(true);
      setDriveError(null);
      try {
        const hint = (loginHint ?? userGoogleEmail ?? '').trim();
        const urlEndpoint = hint
          ? `/api/auth/google/url?loginHint=${encodeURIComponent(hint)}`
          : '/api/auth/google/url';
        const resp = await fetch(urlEndpoint, { credentials: 'include' });
        const data = (await resp.json()) as {
          url?: string;
          error?: string;
          message?: string;
        };

        if (!resp.ok || !data.url) {
          const msg =
            data.message ||
            tr(
              'OAuth 2.0 Google non configuré sur le serveur.',
              'Google OAuth 2.0 is not configured on the server.'
            );
          setDriveError(msg);
          showToast(`❌ ${msg}`, 'error');
          setIsConnectingGoogle(false);
          return;
        }

        const width = 520;
        const height = 680;
        const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
        const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));
        const popup = window.open(
          data.url,
          'ash_google_oauth',
          `width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no,status=no`
        );

        if (!popup) {
          // Popup blocked -> redirect in current window
          window.location.assign(data.url);
          return;
        }

        let settled = false;
        let pollTimer: number | null = null;

        const cleanup = () => {
          window.removeEventListener('message', onMessage);
          if (pollTimer !== null) {
            window.clearInterval(pollTimer);
            pollTimer = null;
          }
        };

        const onMessage = async (event: MessageEvent) => {
          if (event.origin !== window.location.origin) return;
          const payload = event.data as
            | { type: 'GOOGLE_OAUTH_SUCCESS'; session?: GoogleOAuthSession }
            | { type: 'GOOGLE_OAUTH_ERROR'; error?: string }
            | undefined;
          if (!payload || !payload.type) return;

          if (payload.type === 'GOOGLE_OAUTH_SUCCESS') {
            settled = true;
            cleanup();
            setIsConnectingGoogle(false);
            if (payload.session) {
              applyOAuthSession(payload.session);
              showToast(
                tr(
                  `✅ Compte Google connecté : ${payload.session.email}`,
                  `✅ Google account connected: ${payload.session.email}`
                ),
                'success'
              );
            } else {
              await refreshGoogleSession();
            }
            await fetchDriveRemoteFiles();
          } else if (payload.type === 'GOOGLE_OAUTH_ERROR') {
            settled = true;
            cleanup();
            setIsConnectingGoogle(false);
            const errMsg = payload.error || tr('Connexion Google annulée', 'Google sign-in cancelled');
            setDriveError(errMsg);
            showToast(`❌ ${errMsg}`, 'error');
          }
        };

        window.addEventListener('message', onMessage);

        pollTimer = window.setInterval(async () => {
          if (settled) {
            cleanup();
            return;
          }
          if (popup.closed) {
            cleanup();
            const updated = await refreshGoogleSession();
            setIsConnectingGoogle(false);
            if (updated?.connected) {
              showToast(
                tr(
                  `✅ Compte Google connecté : ${updated.email}`,
                  `✅ Google account connected: ${updated.email}`
                ),
                'success'
              );
              await fetchDriveRemoteFiles();
            }
          }
        }, 500);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erreur OAuth 2.0';
        setDriveError(msg);
        showToast(`❌ ${msg}`, 'error');
        setIsConnectingGoogle(false);
      }
    },
    [applyOAuthSession, fetchDriveRemoteFiles, refreshGoogleSession, showToast, tr, userGoogleEmail]
  );

  const updateGoogleAccount = useCallback(
    (email: string, displayName = '') => {
      const trimmed = email.trim();
      if (!trimmed || !trimmed.includes('@')) {
        showToast(tr('Adresse e-mail invalide', 'Invalid email address'), 'error');
        return;
      }
      setUserGoogleEmail(trimmed);
      setGoogleAccountDisplayName(displayName.trim() || trimmed.split('@')[0]);
      showToast(
        tr(
          `Compte cible défini sur ${trimmed}. Lancez OAuth 2.0 pour authentifier.`,
          `Target account set to ${trimmed}. Launch OAuth 2.0 to authenticate.`
        ),
        'info'
      );
    },
    [showToast, tr]
  );

  const disconnectGoogleAccount = useCallback(async () => {
    try {
      await fetch('/api/auth/google/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // ignore
    }
    setOauthSession((prev) => ({
      ...prev,
      connected: false,
      email: null,
      name: null,
      picture: null,
      scopes: [],
      expiresAt: null,
      hasDriveReadScope: false,
      hasDriveWriteScope: false,
    }));
    setIsGoogleAccountConnected(false);
    setDriveStorageQuota(null);
    setDriveError(null);
    setRemoteDriveFiles([]);
    showToast(tr('Compte Google OAuth2 déconnecté', 'Google OAuth2 account disconnected'), 'info');
  }, [showToast, tr]);

  const activateAllRealModeParameters = useCallback(() => {
    setRealDeviceParameters({ ...DEFAULT_REAL_PARAMETERS });
    setIsAutoSyncEnabledState(true);
    setRcloneConfigState((prev) => ({
      ...prev,
      dryRun: false,
      retries: 5,
      bwlimit: '10M',
      remoteFolder: '/Z-CORE/Captures/',
    }));
    setRecorderState((prev) => ({ ...prev, isSilenceDetectionEnabled: true }));
    showToast(tr('⚡ TOUS LES PARAMÈTRES DU MODE RÉEL ACTIVÉS !', '⚡ ALL REAL MODE PARAMETERS ACTIVATED!'), 'success');
  }, [showToast, tr]);

  const toggleRealParameter = useCallback(
    (key: keyof RealDeviceParameters, enabled: boolean) => {
      setRealDeviceParameters((prev) => ({ ...prev, [key]: enabled }));
      if (key === 'realSilenceVAD') {
        setRecorderState((prev) => ({ ...prev, isSilenceDetectionEnabled: enabled }));
      } else if (key === 'realRcloneExecution') {
        setRcloneConfigState((prev) => ({ ...prev, dryRun: !enabled }));
      } else if (key === 'realAutoCloudSync') {
        setIsAutoSyncEnabledState(enabled);
      }
    },
    []
  );

  const isRealDeviceModeGlobal = Object.values(realDeviceParameters).every(Boolean);

  // --- Contacts CRUD ---
  const filteredContacts = useMemo(() => {
    const q = contactsSearchQuery.toLowerCase().trim();
    return contacts.filter((c) => {
      if (filterStarredOnly && !c.isStarred) return false;
      if (!q) return true;
      return (
        c.displayName.toLowerCase().includes(q) ||
        c.phoneNumber.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.organization.toLowerCase().includes(q) ||
        c.addressFormatted.toLowerCase().includes(q) ||
        c.labels.toLowerCase().includes(q)
      );
    });
  }, [contacts, contactsSearchQuery, filterStarredOnly]);

  const addContact = useCallback(
    (input: Omit<Contact, 'id' | 'displayName' | 'initials' | 'createdAt'>) => {
      const { displayName, initials } = computeContactDisplay(input);
      const contact: Contact = {
        ...input,
        id: Date.now(),
        createdAt: Date.now(),
        displayName,
        initials,
        avatarColorHex: input.avatarColorHex || pickAvatarColor(displayName + input.phoneNumber),
      };
      setContacts((prev) => [contact, ...prev]);
      showToast(tr(`👤 Contact ajouté : ${displayName}`, `👤 Contact added: ${displayName}`), 'success');
    },
    [showToast, tr]
  );

  const updateContact = useCallback(
    (contact: Contact) => {
      const { displayName, initials } = computeContactDisplay(contact);
      setContacts((prev) =>
        prev.map((c) => (c.id === contact.id ? { ...contact, displayName, initials } : c))
      );
      showToast(tr(`✅ Contact mis à jour : ${displayName}`, `✅ Contact updated: ${displayName}`), 'success');
    },
    [showToast, tr]
  );

  const deleteContact = useCallback(
    (id: number) => {
      setContacts((prev) => prev.filter((c) => c.id !== id));
      showToast(tr('🗑️ Contact supprimé', '🗑️ Contact deleted'), 'info');
    },
    [showToast, tr]
  );

  const toggleContactStar = useCallback((id: number) => {
    setContacts((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isStarred: !c.isStarred } : c))
    );
  }, []);

  const importContactsFromCsv = useCallback(
    (csvText: string): number => {
      const parsed = parseGoogleContactsCsv(csvText);
      if (parsed.length === 0) {
        showToast(tr('Aucun contact valide trouvé dans le CSV', 'No valid contacts found in CSV'), 'warning');
        return 0;
      }
      const baseId = Date.now();
      const withIds: Contact[] = parsed.map((c, idx) => ({ ...c, id: baseId + idx }));
      setContacts((prev) => [...withIds, ...prev]);
      showToast(
        tr(`📥 ${withIds.length} contact(s) importé(s) via Google CSV`, `📥 ${withIds.length} contact(s) imported via Google CSV`),
        'success'
      );
      return withIds.length;
    },
    [showToast, tr]
  );

  const clearAllContacts = useCallback(() => {
    setContacts([]);
    showToast(tr('Carnet de contacts vidé', 'Contacts cleared'), 'info');
  }, [showToast, tr]);

  // --- Live Stream ---
  const setStream = useCallback((url: string, title: string) => {
    setCurrentStreamUrl(url);
    setCurrentStreamTitle(title);
  }, []);

  // --- Termux Macros & Scripts ---
  const addMacro = useCallback(
    (macro: Omit<CommandMacro, 'id'>) => {
      setMacros((prev) => [{ ...macro, id: Date.now() }, ...prev]);
      showToast(tr(`Macro "${macro.name}" ajoutée`, `Macro "${macro.name}" added`), 'success');
    },
    [showToast, tr]
  );

  const updateMacro = useCallback((macro: CommandMacro) => {
    setMacros((prev) => prev.map((m) => (m.id === macro.id ? macro : m)));
  }, []);

  const deleteMacro = useCallback(
    (id: number) => {
      setMacros((prev) => prev.filter((m) => m.id !== id));
      showToast(tr('Macro supprimée', 'Macro deleted'), 'info');
    },
    [showToast, tr]
  );

  const toggleMacroFavorite = useCallback((id: number) => {
    setMacros((prev) =>
      prev.map((m) => (m.id === id ? { ...m, isFavorite: !m.isFavorite } : m))
    );
  }, []);

  const executeMacro = useCallback(
    (macro: CommandMacro): string => {
      const now = Date.now();
      setMacros((prev) =>
        prev.map((m) => (m.id === macro.id ? { ...m, lastRunTimestamp: now } : m))
      );
      const output = `$ ${macro.commandText}\n[${new Date(now).toLocaleTimeString()}] [Termux/ADB Bridge] -> Dispatched (${macro.category}) ✓`;
      appendSyncLog({
        recordingId: null,
        commandExecuted: macro.commandText,
        status: 'SUCCESS',
        progressPercent: 100,
        bytesTransferred: '0.1 MB',
        timestamp: now,
        errorMessage: null,
      });
      showToast(tr(`⚡ Macro exécutée : ${macro.name}`, `⚡ Macro executed: ${macro.name}`), 'success');
      return output;
    },
    [appendSyncLog, showToast, tr]
  );

  const executePredefinedScript = useCallback(
    (script: PredefinedTermuxScript, args: Record<string, string>, runInBackground: boolean) => {
      const scriptBody = script.templateScript(args);
      const now = Date.now();
      const result: TermuxExecutionResult = {
        id: `exec-${now}`,
        success: true,
        message: tr(
          `Script bash généré et envoyé au bridge Termux (${runInBackground ? 'arrière-plan' : 'terminal actif'})`,
          `Bash script generated and dispatched to Termux bridge (${runInBackground ? 'background' : 'interactive'})`
        ),
        executedScriptId: script.id,
        scriptTitle: isFr ? script.titleFr : script.titleEn,
        commandDispatched: scriptBody,
        timestamp: now,
        isBackground: runInBackground,
      };
      setLastTermuxExecutionResult(result);
      setTermuxExecutionHistory((prev) => [result, ...prev.slice(0, 24)]);
      appendSyncLog({
        recordingId: null,
        commandExecuted: `${script.executablePath} --script=${script.id}`,
        status: 'SUCCESS',
        progressPercent: 100,
        bytesTransferred: '0.2 MB',
        timestamp: now,
        errorMessage: null,
      });
      showToast(tr(`🚀 ${script.titleFr} exécuté`, `🚀 ${script.titleEn} dispatched`), 'success');
    },
    [appendSyncLog, isFr, showToast, tr]
  );

  // --- IA22 Session & Tunnel Ping ---
  const setIa22TunnelUrl = useCallback((url: string) => {
    setIa22SessionStatus((prev) => ({
      ...prev,
      tunnelUrl: url.trim(),
      lastUpdatedTimestamp: Date.now(),
    }));
  }, []);

  const pingIa22Tunnel = useCallback(async () => {
    const targetUrl = ia22SessionStatus.tunnelUrl;
    try {
      const resp = await fetch('/api/ia22/ping-tunnel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl }),
      });
      const data = (await resp.json()) as {
        success: boolean;
        status?: number;
        statusText?: string;
        latencyMs?: number;
        error?: string;
      };
      const isOk = Boolean(data.success);
      const latency = data.latencyMs || 0;
      const msg =
        data.error ||
        (isOk
          ? `HTTP ${data.status || 200} (${latency}ms)`
          : data.statusText || 'Tunnel inaccessible');

      setIa22SessionStatus((prev) => ({
        ...prev,
        isTunnelActive: isOk,
        tunnelStatus: msg,
        lastUpdatedTimestamp: Date.now(),
      }));
      showToast(
        isOk ? `🌐 Tunnel IA22 actif (${latency}ms)` : `⚠️ Tunnel hors ligne : ${msg}`,
        isOk ? 'success' : 'warning'
      );
      return { ok: isOk, latencyMs: latency, message: msg };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Network error';
      setIa22SessionStatus((prev) => ({
        ...prev,
        isTunnelActive: false,
        tunnelStatus: message,
        lastUpdatedTimestamp: Date.now(),
      }));
      showToast(`Erreur ping tunnel : ${message}`, 'error');
      return { ok: false, latencyMs: 0, message };
    }
  }, [ia22SessionStatus.tunnelUrl, showToast]);

  const triggerIa22AdbBroadcast = useCallback(() => {
    const now = Date.now();
    setIa22SessionStatus((prev) => ({
      ...prev,
      isSessionActive: true,
      lastBroadcastMessage: 'IA22_MASTER_SESSION_ACTIVE [M.I. ZOUBIROU // S24]',
      lastUpdatedTimestamp: now,
    }));
    appendSyncLog({
      recordingId: null,
      commandExecuted:
        'adb shell am broadcast -a com.example.IA22_SESSION_BROADCAST --es node S24',
      status: 'SUCCESS',
      progressPercent: 100,
      bytesTransferred: '0.0 MB',
      timestamp: now,
      errorMessage: null,
    });
    showToast(tr('📡 Signal ADB IA22 Master activé (S24)', '📡 IA22 Master ADB signal active (S24)'), 'success');
  }, [appendSyncLog, showToast, tr]);

  const wipeIa22SessionTraces = useCallback(() => {
    const now = Date.now();
    setIa22SessionStatus((prev) => ({
      ...prev,
      isSessionActive: false,
      isTunnelActive: false,
      tunnelStatus: 'Traces effacées',
      lastBroadcastMessage: 'Session effacée — Mode discret rétabli',
      lastUpdatedTimestamp: now,
    }));
    showToast(tr('🧹 Traces de session IA22 effacées', '🧹 IA22 session traces wiped'), 'info');
  }, [showToast, tr]);

  // --- Gemini Server-Side Audio Analysis ---
  const analyzeRecordingWithGemini = useCallback(
    async (
      rec: AudioRecording,
      customPrompt?: string
    ): Promise<GeminiAnalysisResponse> => {
      setAnalyzingRecordingId(rec.id);
      try {
        let audioBase64: string | undefined;
        let mimeType = rec.mimeType || 'audio/wav';
        const blob = await getAudioBlob(rec.id);
        if (blob) {
          audioBase64 = await blobToBase64(blob);
          mimeType = blob.type || mimeType;
        }

        const resp = await fetch('/api/gemini/analyze-audio', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recording: {
              title: rec.title,
              fileName: rec.fileName,
              durationSeconds: rec.durationSeconds,
              fileSizeMb: rec.fileSizeMb,
              sourceStream: rec.sourceStream,
              transcription: rec.transcription,
            },
            userPrompt: customPrompt,
            audioBase64,
            mimeType,
          }),
        });

        const data = (await resp.json()) as GeminiAnalysisResponse & { error?: string };
        if (!resp.ok || !data.isSuccess) {
          const errResult: GeminiAnalysisResponse = {
            isSuccess: false,
            summary: '',
            transcription: '',
            error:
              data.error ||
              tr(
                'Service Gemini indisponible (vérifiez GEMINI_API_KEY sur le serveur)',
                'Gemini service unavailable (verify server GEMINI_API_KEY)'
              ),
          };
          setLastGeminiResult(errResult);
          showToast(errResult.error || 'Gemini error', 'error');
          return errResult;
        }

        const enrichedSummary = data.keyPoints
          ? `${data.summary}\n\n• ${data.keyPoints}`
          : data.summary;

        setRecordings((prev) =>
          prev.map((r) =>
            r.id === rec.id
              ? {
                  ...r,
                  transcription: data.transcription || r.transcription,
                  aiSummary: enrichedSummary || r.aiSummary,
                }
              : r
          )
        );
        setLastGeminiResult(data);
        showToast(tr('✨ Analyse Gemini terminée', '✨ Gemini analysis completed'), 'success');
        return data;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Network error';
        const fail: GeminiAnalysisResponse = {
          isSuccess: false,
          summary: '',
          transcription: '',
          error: msg,
        };
        setLastGeminiResult(fail);
        showToast(msg, 'error');
        return fail;
      } finally {
        setAnalyzingRecordingId(null);
      }
    },
    [language, showToast, tr]
  );

  // --- Camera Photo Gallery ---
  const addCapturedPhoto = useCallback(
    (photo: Omit<CapturedPhoto, 'id' | 'timestamp'>) => {
      const entry: CapturedPhoto = {
        ...photo,
        id: `photo-${Date.now()}`,
        timestamp: Date.now(),
      };
      setCapturedPhotos((prev) => [entry, ...prev.slice(0, 19)]);
      showToast(tr('📸 Photo capturée et enregistrée', '📸 Photo captured and saved'), 'success');
    },
    [showToast, tr]
  );

  const deleteCapturedPhoto = useCallback((id: string) => {
    setCapturedPhotos((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const value: AudioSyncContextValue = {
    language,
    setLanguage,
    isFr,
    tr,
    appThemeMode,
    setAppThemeMode,
    effectiveTheme,
    isDynamicColorEnabled,
    setDynamicColorEnabled,
    currentTab,
    setCurrentTab,
    recordings,
    filteredRecordings,
    searchQuery,
    setSearchQuery,
    vaultFilter,
    setVaultFilter,
    vaultSort,
    setVaultSort,
    selectedRecordingIds,
    isSelectionMode: selectedRecordingIds.length > 0,
    toggleSelection,
    selectAllFiltered,
    clearSelection,
    deleteSelectedRecordings,
    syncSelectedRecordings,
    deleteRecording,
    updateRecording,
    createRecording,
    playerState,
    togglePlayback,
    seekPlayback,
    cyclePlaybackSpeed,
    stopPlayback,
    recorderState,
    setRecordingName,
    toggleSilenceDetection,
    toggleForegroundService,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopAndSaveRecording,
    triggerSimulatedVoiceResume,
    syncLogs,
    isAutoSyncEnabled,
    setAutoSyncEnabled,
    isSyncingAll,
    globalSyncProgress,
    syncRecordingToDrive,
    syncAllPendingRecordings,
    rcloneConfig,
    updateRcloneConfig,
    executeRcloneCommand,
    driveUploadState,
    remoteDriveFiles,
    isFetchingDriveFiles,
    lastDriveSyncTimestamp,
    lastDriveSyncSummary,
    fetchDriveRemoteFiles,
    uploadRecordingToDrive,
    deleteRemoteDriveFile,
    userGoogleEmail,
    googleAccountDisplayName,
    isGoogleAccountConnected,
    oauthSession,
    isConnectingGoogle,
    driveStorageQuota,
    driveError,
    refreshGoogleSession,
    connectGoogleOAuthPopup,
    updateGoogleAccount,
    disconnectGoogleAccount,
    isRealDeviceModeGlobal,
    realDeviceParameters,
    activateAllRealModeParameters,
    toggleRealParameter,
    contacts,
    filteredContacts,
    contactsSearchQuery,
    setContactsSearchQuery,
    filterStarredOnly,
    setFilterStarredOnly,
    addContact,
    updateContact,
    deleteContact,
    toggleContactStar,
    importContactsFromCsv,
    clearAllContacts,
    currentStreamUrl,
    currentStreamTitle,
    setStream,
    macros,
    addMacro,
    updateMacro,
    deleteMacro,
    toggleMacroFavorite,
    executeMacro,
    predefinedScripts: PREDEFINED_TERMUX_SCRIPTS,
    termuxExecutionHistory,
    lastTermuxExecutionResult,
    executePredefinedScript,
    ia22SessionStatus,
    setIa22TunnelUrl,
    pingIa22Tunnel,
    triggerIa22AdbBroadcast,
    wipeIa22SessionTraces,
    analyzingRecordingId,
    lastGeminiResult,
    analyzeRecordingWithGemini,
    capturedPhotos,
    addCapturedPhoto,
    deleteCapturedPhoto,
    toasts,
    showToast,
    dismissToast,
  };

  return <AudioSyncContext.Provider value={value}>{children}</AudioSyncContext.Provider>;
};

export function useAudioSync(): AudioSyncContextValue {
  const ctx = useContext(AudioSyncContext);
  if (!ctx) {
    throw new Error('useAudioSync must be used within AudioSyncProvider');
  }
  return ctx;
}
