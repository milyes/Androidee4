import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CloudUpload,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Search,
  Clock,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';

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
  } = useAudioSync();

  const [syncedSearch, setSyncedSearch] = useState('');
  const [logFilter, setLogFilter] = useState<'ALL' | 'SUCCESS' | 'IN_PROGRESS' | 'FAILED'>('ALL');

  const pendingRecordings = useMemo(
    () => recordings.filter((r) => !r.isSynced),
    [recordings]
  );

  const syncedRecordings = useMemo(() => {
    const q = syncedSearch.toLowerCase().trim();
    return recordings.filter(
      (r) =>
        r.isSynced &&
        (!q || r.fileName.toLowerCase().includes(q) || r.cloudPath.toLowerCase().includes(q))
    );
  }, [recordings, syncedSearch]);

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
        <span className="text-[11px] font-mono text-cyan-400">{userGoogleEmail}</span>
      </div>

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

      {/* Synced Files Search */}
      <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-[var(--ash-text-primary)]">
            {tr(`Fichiers Confirmés sur Drive (${syncedRecordings.length})`, `Confirmed on Drive (${syncedRecordings.length})`)}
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

        <div className="space-y-2">
          {syncedRecordings.map((r) => (
            <div
              key={r.id}
              className="p-3 rounded-xl bg-[var(--ash-bg)] border border-emerald-500/25 flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <div className="font-bold text-[var(--ash-text-primary)] truncate">{r.fileName}</div>
                <div className="text-[11px] font-mono text-emerald-400 truncate">{r.cloudPath}</div>
              </div>
              <span className="font-mono text-[11px] shrink-0">{r.fileSizeMb.toFixed(1)} MB</span>
            </div>
          ))}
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
