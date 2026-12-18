import React, { useMemo, useState } from 'react';
import {
  Cloud,
  CloudUpload,
  RefreshCw,
  Terminal,
  Zap,
  CheckCircle2,
  AlertCircle,
  HardDrive,
  FolderOpen,
  Trash2,
  Play,
  Sliders,
  KeyRound,
  ExternalLink,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { NetsecureProLicenseCard } from '../components/NetsecureProLicenseCard';
import { SyncProgressDashboard } from '../components/SyncProgressDashboard';

export const CloudSyncScreen: React.FC = () => {
  const {
    tr,
    setCurrentTab,
    recordings,
    syncLogs,
    isAutoSyncEnabled,
    setAutoSyncEnabled,
    isSyncingAll,
    globalSyncProgress,
    syncAllPendingRecordings,
    syncRecordingToDrive,
    rcloneConfig,
    updateRcloneConfig,
    executeRcloneCommand,
    remoteDriveFiles,
    isFetchingDriveFiles,
    fetchDriveRemoteFiles,
    deleteRemoteDriveFile,
    userGoogleEmail,
    isGoogleAccountConnected,
    oauthSession,
    isConnectingGoogle,
    driveError,
    connectGoogleOAuthPopup,
    isRealDeviceModeGlobal,
    activateAllRealModeParameters,
  } = useAudioSync();

  const [tableFilter, setTableFilter] = useState<'ALL' | 'UNSYNCED' | 'SYNCED' | 'SYNCING'>('ALL');
  const [cliCommand, setCliCommand] = useState(
    `rclone copy ${rcloneConfig.localFolder} ${rcloneConfig.remoteName}:${rcloneConfig.remoteFolder} --progress`
  );
  const [cliOutput, setCliOutput] = useState<string>(
    '[rclone v1.68.2] Ready. Select a preset or run any rclone command.'
  );

  const syncedCount = recordings.filter((r) => r.isSynced).length;
  const pendingCount = recordings.length - syncedCount;
  const totalMb = recordings.reduce((acc, r) => acc + r.fileSizeMb, 0);

  const tableRecordings = useMemo(() => {
    return recordings.filter((r) => {
      if (tableFilter === 'SYNCED') return r.isSynced;
      if (tableFilter === 'UNSYNCED') return !r.isSynced;
      if (tableFilter === 'SYNCING') return r.syncStatus === 'SYNCING';
      return true;
    });
  }, [recordings, tableFilter]);

  const handleRunCli = async (cmdToRun = cliCommand) => {
    setCliCommand(cmdToRun);
    const out = await executeRcloneCommand(cmdToRun);
    setCliOutput(out);
  };

  return (
    <div className="space-y-5">
      {/* Storage Summary Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)]">
          <div className="text-[10px] uppercase font-bold text-[var(--ash-text-secondary)]">
            {tr('Total Fichiers', 'Total Files')}
          </div>
          <div className="text-xl font-extrabold text-[var(--ash-text-primary)] mt-1">
            {recordings.length}
          </div>
        </div>
        <div className="p-3.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10">
          <div className="text-[10px] uppercase font-bold text-emerald-300">
            {tr('Synchronisés Drive', 'Synced Drive')}
          </div>
          <div className="text-xl font-extrabold text-emerald-400 mt-1">{syncedCount}</div>
        </div>
        <div className="p-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/10">
          <div className="text-[10px] uppercase font-bold text-amber-300">
            {tr('En Attente', 'Pending')}
          </div>
          <div className="text-xl font-extrabold text-amber-400 mt-1">{pendingCount}</div>
        </div>
        <div className="p-3.5 rounded-2xl border border-cyan-500/30 bg-cyan-500/10">
          <div className="text-[10px] uppercase font-bold text-cyan-300">
            {tr('Volume Audio', 'Audio Size')}
          </div>
          <div className="text-xl font-extrabold text-cyan-300 mt-1">{totalMb.toFixed(1)} MB</div>
        </div>
      </div>

      {/* Real Mode Master Banner */}
      <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-300">
            <Zap className="w-4 h-4" />
            {isRealDeviceModeGlobal
              ? tr('MODE RÉEL Z-CORE ACTIF (9/9)', 'Z-CORE REAL MODE ACTIVE (9/9)')
              : tr('MODE PERSONNALISÉ ACTIF', 'CUSTOM MODE ACTIVE')}
          </div>
          <p className="text-xs text-[var(--ash-text-secondary)] mt-0.5">
            {tr(
              'Transmission réelle rclone sans dry-run, DAC 44.1 kHz et session OAuth2 Google Drive.',
              'Live rclone execution without dry-run, 44.1 kHz DAC, and Google Drive OAuth2 session.'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={activateAllRealModeParameters}
          className="px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold"
        >
          ⚡ {tr('Activer Tout (Mode Réel)', 'Activate All (Real Mode)')}
        </button>
      </div>

      <NetsecureProLicenseCard />

      {/* Google Account & Drive File Manager Card */}
      <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-[var(--ash-text-secondary)]">
              {tr('Compte Google Drive Connecté (Mode Réel)', 'Connected Google Drive Account (Real Mode)')}
            </div>
            <div className="text-sm font-extrabold text-[var(--ash-text-primary)] flex items-center gap-2 flex-wrap">
              {oauthSession.email || userGoogleEmail}
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  isGoogleAccountConnected
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                {isGoogleAccountConnected
                  ? tr('OAuth2 Actif ✓', 'OAuth2 Active ✓')
                  : tr('Non Connecté', 'Not Connected')}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {!isGoogleAccountConnected && (
              <button
                type="button"
                disabled={isConnectingGoogle}
                onClick={() => void connectGoogleOAuthPopup(userGoogleEmail)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 text-xs font-extrabold"
              >
                <KeyRound className="w-3.5 h-3.5" />
                {isConnectingGoogle
                  ? tr('Connexion...', 'Connecting...')
                  : tr('Connecter Google', 'Connect Google')}
              </button>
            )}
            <button
              type="button"
              onClick={() => void fetchDriveRemoteFiles()}
              disabled={isFetchingDriveFiles}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-xs font-bold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isFetchingDriveFiles ? 'animate-spin' : ''}`} />
              {tr('Lister Drive', 'List Drive')}
            </button>
            <button
              type="button"
              onClick={() => setCurrentTab('GOOGLE_DRIVE_SYNC')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-bold"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              {tr('Statut Sync Drive', 'Drive Sync Status')}
            </button>
          </div>
        </div>

        {driveError && (
          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200">
            {driveError}
          </div>
        )}

        {/* Remote Drive Files Preview */}
        <div className="space-y-1.5 max-h-48 overflow-y-auto">
          {remoteDriveFiles.length === 0 ? (
            <div className="p-3 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/25 text-xs text-[var(--ash-text-secondary)]">
              {isGoogleAccountConnected
                ? tr('Cliquez sur "Lister Drive" pour charger les fichiers Google Drive.', 'Click "List Drive" to load Google Drive files.')
                : tr('Connectez votre compte Google OAuth 2.0 pour afficher votre Google Drive réel.', 'Connect your Google OAuth 2.0 account to view your real Google Drive.')}
            </div>
          ) : (
            remoteDriveFiles.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/25 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-mono font-bold text-[var(--ash-text-primary)] truncate">
                    {f.name}
                  </div>
                  <div className="text-[10px] text-[var(--ash-text-secondary)]">
                    {f.mimeType} • {(f.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {f.webViewLink && (
                    <a
                      href={f.webViewLink}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg text-cyan-300 hover:bg-cyan-500/10"
                      title={tr('Ouvrir sur Google Drive', 'Open in Google Drive')}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteRemoteDriveFile(f.id)}
                    className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Recharts 30-Day Sync Dashboard */}
      <SyncProgressDashboard onViewAllLogsClick={() => setCurrentTab('GOOGLE_DRIVE_SYNC')} />

      {/* Cloud Sync Engine Card */}
      <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Cloud className="w-5 h-5 text-[var(--ash-primary)]" />
            <div>
              <h3 className="font-bold text-sm text-[var(--ash-text-primary)]">
                {tr('Moteur de Synchronisation Cloud', 'Cloud Sync Engine')}
              </h3>
              <p className="text-[11px] text-[var(--ash-text-secondary)]">
                {rcloneConfig.remoteName}:{rcloneConfig.remoteFolder}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <span>Auto-Sync</span>
              <input
                type="checkbox"
                checked={isAutoSyncEnabled}
                onChange={(e) => setAutoSyncEnabled(e.target.checked)}
                className="w-4 h-4 accent-[var(--ash-primary)]"
              />
            </label>

            <button
              type="button"
              onClick={() => void syncAllPendingRecordings()}
              disabled={isSyncingAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold disabled:opacity-50"
            >
              <CloudUpload className="w-4 h-4" />
              {isSyncingAll ? `${globalSyncProgress}%` : tr('Synchroniser Tout', 'Sync All')}
            </button>
          </div>
        </div>

        {isSyncingAll && (
          <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-all duration-200"
              style={{ width: `${globalSyncProgress}%` }}
            />
          </div>
        )}
      </div>

      {/* Rclone Service Config */}
      <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--ash-text-primary)]">
          <Sliders className="w-4 h-4 text-[var(--ash-primary)]" />
          {tr('Configuration Service Rclone', 'Rclone Service Configuration')}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div>
            <label className="text-[10px] font-bold text-[var(--ash-text-secondary)]">Remote</label>
            <input
              type="text"
              value={rcloneConfig.remoteName}
              onChange={(e) =>
                updateRcloneConfig({ ...rcloneConfig, remoteName: e.target.value })
              }
              className="w-full mt-1 px-3 py-1.5 rounded-lg bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 font-mono"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-[var(--ash-text-secondary)]">
              Remote Folder
            </label>
            <input
              type="text"
              value={rcloneConfig.remoteFolder}
              onChange={(e) =>
                updateRcloneConfig({ ...rcloneConfig, remoteFolder: e.target.value })
              }
              className="w-full mt-1 px-3 py-1.5 rounded-lg bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 font-mono"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-[var(--ash-text-secondary)]">
              BW Limit / Transfers
            </label>
            <div className="flex gap-2 mt-1">
              <input
                type="text"
                value={rcloneConfig.bwlimit}
                onChange={(e) =>
                  updateRcloneConfig({ ...rcloneConfig, bwlimit: e.target.value })
                }
                className="w-1/2 px-2.5 py-1.5 rounded-lg bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 font-mono"
              />
              <input
                type="number"
                min={1}
                max={16}
                value={rcloneConfig.transfers}
                onChange={(e) =>
                  updateRcloneConfig({ ...rcloneConfig, transfers: Number(e.target.value) || 4 })
                }
                className="w-1/2 px-2.5 py-1.5 rounded-lg bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 font-mono"
              />
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-4 text-xs pt-1">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={rcloneConfig.onlyOnWifi}
              onChange={(e) =>
                updateRcloneConfig({ ...rcloneConfig, onlyOnWifi: e.target.checked })
              }
              className="accent-[var(--ash-primary)]"
            />
            {tr('Wi-Fi Uniquement', 'Wi-Fi Only')}
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={rcloneConfig.onlyWhileCharging}
              onChange={(e) =>
                updateRcloneConfig({ ...rcloneConfig, onlyWhileCharging: e.target.checked })
              }
              className="accent-[var(--ash-primary)]"
            />
            {tr('En charge uniquement', 'While Charging')}
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={rcloneConfig.dryRun}
              onChange={(e) => updateRcloneConfig({ ...rcloneConfig, dryRun: e.target.checked })}
              className="accent-amber-400"
            />
            Dry-Run
          </label>
        </div>
      </div>

      {/* Local Audio Files Sync Table */}
      <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-[var(--ash-text-primary)]">
            {tr('Table de Synchronisation Audio Locale', 'Local Audio Sync Table')}
          </h3>
          <div className="flex gap-1.5">
            {(['ALL', 'UNSYNCED', 'SYNCED', 'SYNCING'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setTableFilter(f)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                  tableFilter === f
                    ? 'bg-[var(--ash-primary)] text-slate-950 border-[var(--ash-primary)]'
                    : 'border-[var(--ash-outline)]/40 text-[var(--ash-text-secondary)]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {tableRecordings.map((r) => (
            <div
              key={r.id}
              className="p-3 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/30 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <div className="font-bold text-[var(--ash-text-primary)] truncate">{r.fileName}</div>
                <div className="text-[11px] font-mono text-[var(--ash-text-secondary)] truncate">
                  {r.localPath} → {r.cloudPath}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px]">{r.fileSizeMb.toFixed(1)} MB</span>
                {r.isSynced ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400 font-bold text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5" /> SYNCED
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => void syncRecordingToDrive(r)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold text-[11px]"
                  >
                    <HardDrive className="w-3 h-3" /> Sync
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Rclone CLI Console */}
      <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--ash-text-primary)]">
          <Terminal className="w-4 h-4 text-cyan-400" />
          Console CLI Rclone
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            `rclone copy ${rcloneConfig.localFolder} ${rcloneConfig.remoteName}:${rcloneConfig.remoteFolder} --progress`,
            `rclone sync ${rcloneConfig.localFolder} ${rcloneConfig.remoteName}:${rcloneConfig.remoteFolder} --fast-list`,
            `rclone ls ${rcloneConfig.remoteName}:${rcloneConfig.remoteFolder}`,
            'rclone version',
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => void handleRunCli(preset)}
              className="px-2.5 py-1 rounded-lg bg-slate-950/60 border border-slate-700 text-[10px] font-mono text-cyan-300 hover:border-cyan-400"
            >
              {preset.split(' ').slice(0, 3).join(' ')}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={cliCommand}
            onChange={(e) => setCliCommand(e.target.value)}
            className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-emerald-300"
          />
          <button
            type="button"
            onClick={() => void handleRunCli()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-bold"
          >
            <Play className="w-3.5 h-3.5" /> Run
          </button>
        </div>
        <pre className="p-3 rounded-xl bg-slate-950 text-slate-300 text-[11px] font-mono whitespace-pre-wrap max-h-40 overflow-y-auto">
          {cliOutput}
        </pre>
      </div>

      {/* Recent Transfer Logs */}
      <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-[var(--ash-text-primary)]">
            {tr('Journaux Récents (Top 10)', 'Recent Transfer Logs (Top 10)')}
          </h3>
          <button
            type="button"
            onClick={() => setCurrentTab('GOOGLE_DRIVE_SYNC')}
            className="text-xs font-bold text-[var(--ash-primary)] hover:underline"
          >
            {tr('Tout voir', 'View all')}
          </button>
        </div>
        <div className="space-y-1.5">
          {syncLogs.slice(0, 10).map((log) => (
            <div
              key={log.id}
              className="p-2.5 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/25 flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0 flex items-center gap-2">
                {log.status === 'SUCCESS' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="font-mono text-[11px] text-[var(--ash-text-primary)] truncate">
                    {log.commandExecuted}
                  </div>
                  <div className="text-[10px] text-[var(--ash-text-secondary)]">
                    {new Date(log.timestamp).toLocaleString()} • {log.bytesTransferred}
                    {log.errorMessage ? ` • ${log.errorMessage}` : ''}
                  </div>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                  log.status === 'SUCCESS'
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'bg-red-500/15 text-red-400'
                }`}
              >
                {log.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
