import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CloudUpload,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Search,
  Clock,
  KeyRound,
  ExternalLink,
  HardDrive,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';

function formatBytesToHuman(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export const GoogleDriveSyncScreen: React.FC = () => {
  const {
    tr,
    setCurrentTab,
    recordings,
    syncLogs,
    isSyncingAll,
    globalSyncProgress,
    syncAllPendingRecordings,
    syncRecordingToDrive,
    lastDriveSyncTimestamp,
    lastDriveSyncSummary,
    userGoogleEmail,
    oauthSession,
    isConnectingGoogle,
    isFetchingDriveFiles,
    remoteDriveFiles,
    driveStorageQuota,
    driveError,
    connectGoogleOAuthPopup,
    fetchDriveRemoteFiles,
  } = useAudioSync();

  const [syncedSearch, setSyncedSearch] = useState('');
  const [logFilter, setLogFilter] = useState<'ALL' | 'SUCCESS' | 'IN_PROGRESS' | 'FAILED'>('ALL');

  const pendingRecordings = useMemo(
    () => recordings.filter((r) => !r.isSynced),
    [recordings]
  );

  const filteredRemoteFiles = useMemo(() => {
    const q = syncedSearch.toLowerCase().trim();
    return remoteDriveFiles.filter(
      (f) => !q || f.name.toLowerCase().includes(q) || f.mimeType.toLowerCase().includes(q)
    );
  }, [remoteDriveFiles, syncedSearch]);

  const filteredLogs = useMemo(() => {
    return syncLogs.filter((l) => logFilter === 'ALL' || l.status === logFilter).slice(0, 60);
  }, [syncLogs, logFilter]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setCurrentTab('CLOUD_SYNC')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--ash-surface)] border border-[var(--ash-outline)]/40 text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          {tr('Retour Cloud Sync', 'Back to Cloud Sync')}
        </button>
        <div className="flex items-center gap-2">
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              oauthSession.connected
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'bg-amber-500/15 text-amber-300'
            }`}
          >
            {oauthSession.connected ? 'OAuth2 LIVE' : 'OAuth2 REQUIS'}
          </span>
          <span className="text-[11px] font-mono text-cyan-400">
            {oauthSession.email || userGoogleEmail}
          </span>
        </div>
      </div>

      {/* Live OAuth Connection Strip */}
      {!oauthSession.connected ? (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-sm font-extrabold text-amber-300">
              {tr(
                'Connecter votre compte Google en Mode Réel',
                'Connect Your Google Account in Real Mode'
              )}
            </div>
            <p className="text-xs text-[var(--ash-text-secondary)]">
              {tr(
                'Authentifiez votre compte Google via OAuth 2.0 pour lire votre Google Drive réel et vérifier le quota.',
                'Authenticate via Google OAuth 2.0 to read your live Google Drive files and quota.'
              )}
            </p>
          </div>
          <button
            type="button"
            disabled={isConnectingGoogle}
            onClick={() => void connectGoogleOAuthPopup(userGoogleEmail)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-extrabold text-xs"
          >
            <KeyRound className="w-4 h-4" />
            {isConnectingGoogle
              ? tr('Connexion...', 'Connecting...')
              : tr('Connecter Google (OAuth 2.0)', 'Connect Google (OAuth 2.0)')}
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-cyan-500/35 bg-[var(--ash-surface)] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {oauthSession.picture && (
              <img
                src={oauthSession.picture}
                alt={oauthSession.name || 'Google'}
                className="w-10 h-10 rounded-full border border-emerald-400/50"
                referrerPolicy="no-referrer"
              />
            )}
            <div>
              <div className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {oauthSession.email}
              </div>
              <div className="text-[11px] text-[var(--ash-text-secondary)] flex flex-wrap items-center gap-2 mt-0.5">
                <span>
                  {oauthSession.hasDriveWriteScope
                    ? tr('Mode Drive : Lecture + Upload', 'Drive Mode: Read + Upload')
                    : tr('Mode Drive : Lecture & Métadonnées (API v3)', 'Drive Mode: Read & Metadata (API v3)')}
                </span>
                {driveStorageQuota?.usageInDrive && (
                  <span className="font-mono text-cyan-300 inline-flex items-center gap-1">
                    <HardDrive className="w-3 h-3" />
                    {formatBytesToHuman(Number(driveStorageQuota.usageInDrive))}
                    {driveStorageQuota.limit
                      ? ` / ${formatBytesToHuman(Number(driveStorageQuota.limit))}`
                      : ''}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={isFetchingDriveFiles}
            onClick={() => void fetchDriveRemoteFiles()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 text-xs font-bold"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetchingDriveFiles ? 'animate-spin' : ''}`} />
            {tr('Actualiser Drive API', 'Refresh Drive API')}
          </button>
        </div>
      )}

      {driveError && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/35 text-xs text-red-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{driveError}</span>
        </div>
      )}

      {/* Hero Manual Sync Card */}
      <div className="rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-[var(--ash-surface)] to-emerald-950/30 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-extrabold text-lg text-[var(--ash-text-primary)]">
              {tr('Centre de Synchronisation Google Drive', 'Google Drive Sync Center')}
            </h2>
            <p className="text-xs text-[var(--ash-text-secondary)]">
              {lastDriveSyncSummary ||
                (lastDriveSyncTimestamp
                  ? `${tr('Dernière synchro :', 'Last sync:')} ${new Date(
                      lastDriveSyncTimestamp
                    ).toLocaleString()}`
                  : tr('Prêt pour synchronisation manuelle', 'Ready for manual sync'))}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void syncAllPendingRecordings()}
            disabled={isSyncingAll}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncingAll ? 'animate-spin' : ''}`} />
            {isSyncingAll
              ? `${tr('Envoi...', 'Uploading...')} ${globalSyncProgress}%`
              : tr('Synchroniser Maintenant', 'Sync Now')}
          </button>
        </div>

        {pendingRecordings.length > 0 && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/35 space-y-2">
            <div className="text-xs font-bold text-amber-300">
              {pendingRecordings.length}{' '}
              {tr("fichier(s) en attente d'envoi vers Drive", 'file(s) queued for Drive upload')}
            </div>
            <div className="space-y-1.5">
              {pendingRecordings.map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-center justify-between gap-2 text-xs bg-black/25 px-3 py-2 rounded-lg"
                >
                  <span className="font-mono truncate">{rec.fileName}</span>
                  <button
                    type="button"
                    onClick={() => void syncRecordingToDrive(rec)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500 text-slate-950 font-bold text-[11px] shrink-0"
                  >
                    <CloudUpload className="w-3 h-3" /> Upload
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Live Google Drive Files Search */}
      <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-[var(--ash-text-primary)]">
            {tr(
              `Fichiers Google Drive (${filteredRemoteFiles.length})`,
              `Google Drive Files (${filteredRemoteFiles.length})`
            )}
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[var(--ash-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={syncedSearch}
              onChange={(e) => setSyncedSearch(e.target.value)}
              placeholder={tr('Rechercher fichier Drive...', 'Search Drive file...')}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs"
            />
          </div>
        </div>

        <div className="space-y-2 max-h-80 overflow-y-auto">
          {filteredRemoteFiles.length === 0 ? (
            <div className="p-4 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/25 text-xs text-[var(--ash-text-secondary)] text-center">
              {oauthSession.connected
                ? tr('Aucun fichier trouvé sur Google Drive.', 'No files found on Google Drive.')
                : tr(
                    'Connectez votre compte Google via OAuth 2.0 pour charger vos fichiers Drive réels.',
                    'Connect your Google account via OAuth 2.0 to load your real Drive files.'
                  )}
            </div>
          ) : (
            filteredRemoteFiles.map((f) => (
              <div
                key={f.id}
                className="p-3 rounded-xl bg-[var(--ash-bg)] border border-emerald-500/25 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-[var(--ash-text-primary)] truncate">{f.name}</div>
                  <div className="text-[11px] font-mono text-emerald-400 truncate">
                    {f.mimeType} • {new Date(f.modifiedTime).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-[11px]">
                    {f.sizeBytes > 0 ? formatBytesToHuman(f.sizeBytes) : 'Google Doc / Folder'}
                  </span>
                  {f.webViewLink && (
                    <a
                      href={f.webViewLink}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500/25"
                      title={tr('Ouvrir dans Google Drive', 'Open in Google Drive')}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Complete Sync Logs with Filter */}
      <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-[var(--ash-text-primary)]">
            {tr('Historique Complet des Transferts', 'Full Transfer Logs')}
          </h3>
          <div className="flex gap-1.5">
            {(['ALL', 'SUCCESS', 'IN_PROGRESS', 'FAILED'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setLogFilter(status)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                  logFilter === status
                    ? 'bg-[var(--ash-primary)] text-slate-950 border-[var(--ash-primary)]'
                    : 'border-[var(--ash-outline)]/40 text-[var(--ash-text-secondary)]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 max-h-96 overflow-y-auto">
          {filteredLogs.map((log) => (
            <div
              key={log.id}
              className="p-2.5 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/25 flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0 flex items-center gap-2">
                {log.status === 'SUCCESS' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : log.status === 'IN_PROGRESS' ? (
                  <Clock className="w-4 h-4 text-amber-400 shrink-0" />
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
              <span className="font-mono text-[10px] font-bold shrink-0">{log.progressPercent}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
