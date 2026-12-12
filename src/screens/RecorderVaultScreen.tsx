import React, { useState } from 'react';
import {
  Mic,
  Pause,
  Play,
  Square,
  Search,
  X,
  CloudUpload,
  Trash2,
  CheckSquare,
  SlidersHorizontal,
  Volume2,
  Waves,
  ArrowUpDown,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { AudioRecording, VaultFilterOption, VaultSortOption } from '../types/models';
import { AudioWaveformVisualizer } from '../components/AudioWaveformVisualizer';
import { AudioPlayerCard, formatDuration } from '../components/AudioPlayerCard';
import { RecordingDetailDialog } from '../components/RecordingDetailDialog';

export const RecorderVaultScreen: React.FC = () => {
  const {
    tr,
    setCurrentTab,
    recorderState,
    setRecordingName,
    toggleSilenceDetection,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopAndSaveRecording,
    triggerSimulatedVoiceResume,
    recordings,
    filteredRecordings,
    searchQuery,
    setSearchQuery,
    vaultFilter,
    setVaultFilter,
    vaultSort,
    setVaultSort,
    selectedRecordingIds,
    isSelectionMode,
    selectAllFiltered,
    clearSelection,
    deleteSelectedRecordings,
    syncSelectedRecordings,
  } = useAudioSync();

  const [detailRecording, setDetailRecording] = useState<AudioRecording | null>(null);
  const syncedCount = recordings.filter((r) => r.isSynced).length;
  const totalMb = recordings.reduce((acc, r) => acc + r.fileSizeMb, 0);

  return (
    <div className="space-y-5">
      {/* Top Studio Quick Links & KPI Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setCurrentTab('VOICE_RECORDER')}
          className="flex items-center justify-between p-4 rounded-2xl border border-[var(--ash-primary)]/40 bg-[var(--ash-surface)] hover:bg-[var(--ash-primary)]/10 text-left transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--ash-primary)]/20 flex items-center justify-center">
              <Mic className="w-5 h-5 text-[var(--ash-primary)]" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-[var(--ash-text-primary)]">
                {tr('Studio Micro (Avant-Plan)', 'Voice Studio (Foreground)')}
              </div>
              <div className="text-[11px] text-[var(--ash-text-secondary)]">
                {tr('Capture continue & auto-scroll waveform', 'Continuous capture & auto-scroll waveform')}
              </div>
            </div>
          </div>
          <span className="text-xs font-bold text-[var(--ash-primary)]">→</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentTab('LIVE_RECORDING')}
          className="flex items-center justify-between p-4 rounded-2xl border border-emerald-500/35 bg-[var(--ash-surface)] hover:bg-emerald-500/10 text-left transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
              <Waves className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-[var(--ash-text-primary)]">
                {tr('Enregistreur Waveform', 'Waveform Recorder')}
              </div>
              <div className="text-[11px] text-[var(--ash-text-secondary)]">
                {tr('Studio MediaRecorder 44.1 kHz & Crête dB', '44.1 kHz MediaRecorder Studio & Peak dB')}
              </div>
            </div>
          </div>
          <span className="text-xs font-bold text-emerald-400">→</span>
        </button>
      </div>

      {/* Interactive Hero Recorder Card */}
      <div className="rounded-2xl border border-[var(--ash-primary)]/45 bg-gradient-to-br from-[var(--ash-surface)] to-slate-900/90 p-5 space-y-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  recorderState.isRecording
                    ? recorderState.isPaused
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-red-500 animate-ping'
                    : 'bg-cyan-400'
                }`}
              />
              <h2 className="font-extrabold text-base text-[var(--ash-text-primary)]">
                {tr('Enregistreur Vocal Z-CORE (WebRTC)', 'Z-CORE Voice Recorder (WebRTC)')}
              </h2>
            </div>
            <p className="text-xs text-[var(--ash-text-secondary)] mt-0.5">
              {recorderState.isAutoPausedBySilence
                ? tr(
                    '⏸️ Pause automatique (5s de silence détectées) — Parlez pour reprendre',
                    '⏸️ Auto-paused (5s silence detected) — Speak to resume'
                  )
                : recorderState.isRecording
                ? recorderState.isPaused
                  ? tr('Enregistrement en pause', 'Recording paused')
                  : tr('Capture audio haute fidélité en cours...', 'High-fidelity audio capture active...')
                : tr('Prêt à capturer et synchroniser automatiquement sur Drive', 'Ready to capture and auto-sync to Drive')}
            </p>
          </div>

          <div className="text-2xl font-mono font-extrabold text-[var(--ash-primary)]">
            {formatDuration(recorderState.durationSeconds)}
          </div>
        </div>

        {/* Name Input & VAD Silence Toggle */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
          <input
            type="text"
            value={recorderState.recordingName}
            disabled={recorderState.isRecording}
            onChange={(e) => setRecordingName(e.target.value)}
            placeholder={tr("Nom de l'enregistrement", 'Recording name')}
            className="px-3.5 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs font-mono text-[var(--ash-text-primary)] disabled:opacity-60"
          />

          <label className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs cursor-pointer">
            <span className="font-semibold text-[var(--ash-text-primary)]">
              {tr('VAD Pause Auto Silence (5s)', 'VAD Auto-Silence Pause (5s)')}
            </span>
            <input
              type="checkbox"
              checked={recorderState.isSilenceDetectionEnabled}
              onChange={(e) => toggleSilenceDetection(e.target.checked)}
              className="w-4 h-4 accent-[var(--ash-primary)]"
            />
          </label>
        </div>

        {/* Live Waveform */}
        <AudioWaveformVisualizer
          isLive
          liveAmplitudes={recorderState.liveAmplitudes}
          heightClass="h-16"
          barCount={44}
        />

        {/* Recorder Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {!recorderState.isRecording ? (
              <button
                type="button"
                onClick={() => void startRecording()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--ash-primary)] text-slate-950 font-extrabold text-xs hover:opacity-90 shadow-lg"
              >
                <Mic className="w-4 h-4" />
                {tr('Démarrer Capture', 'Start Recording')}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={recorderState.isPaused ? resumeRecording : pauseRecording}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs"
                >
                  {recorderState.isPaused ? (
                    <Play className="w-4 h-4" />
                  ) : (
                    <Pause className="w-4 h-4" />
                  )}
                  {recorderState.isPaused ? tr('Reprendre', 'Resume') : tr('Pause', 'Pause')}
                </button>

                <button
                  type="button"
                  onClick={() => void stopAndSaveRecording('Coffre Vocal Z-CORE')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-500 text-white font-extrabold text-xs"
                >
                  <Square className="w-4 h-4" />
                  {tr('Stop & Sauvegarder', 'Stop & Save')}
                </button>

                {recorderState.isAutoPausedBySilence && (
                  <button
                    type="button"
                    onClick={triggerSimulatedVoiceResume}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold text-xs"
                  >
                    <Volume2 className="w-4 h-4" />
                    {tr('Détecter Voix', 'Detect Voice')}
                  </button>
                )}
              </>
            )}
          </div>

          <div className="text-[11px] font-mono text-[var(--ash-text-secondary)]">
            {recordings.length} {tr('fichiers', 'files')} • {syncedCount}/{recordings.length} Drive •{' '}
            {totalMb.toFixed(1)} MB
          </div>
        </div>
      </div>

      {/* Vault Search, Filter Chips, Sort & Batch Actions */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[var(--ash-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr('Rechercher titre, nom, date, flux...', 'Search title, file, date, stream...')}
              className="w-full pl-9 pr-9 py-2 rounded-xl bg-[var(--ash-surface)] border border-[var(--ash-outline)]/40 text-xs text-[var(--ash-text-primary)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ash-text-secondary)]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="w-4 h-4 text-[var(--ash-text-secondary)]" />
            <select
              value={vaultSort}
              onChange={(e) => setVaultSort(e.target.value as VaultSortOption)}
              className="px-3 py-2 rounded-xl bg-[var(--ash-surface)] border border-[var(--ash-outline)]/40 text-xs text-[var(--ash-text-primary)]"
            >
              <option value="DATE_DESC">{tr('Plus récents', 'Newest First')}</option>
              <option value="DATE_ASC">{tr('Plus anciens', 'Oldest First')}</option>
              <option value="NAME_ASC">{tr('Nom (A-Z)', 'Name (A-Z)')}</option>
              <option value="DURATION_DESC">{tr('Durée (Max)', 'Duration (Max)')}</option>
              <option value="SIZE_DESC">{tr('Taille (Max)', 'Size (Max)')}</option>
            </select>
          </div>
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--ash-text-secondary)] mr-1" />
            {(
              [
                ['ALL', tr('Tous', 'All')],
                ['SYNCED', tr('Synchronisés', 'Synced')],
                ['LOCAL_ONLY', tr('Locaux', 'Local Only')],
                ['FAILED', tr('Échecs', 'Failed')],
              ] as Array<[VaultFilterOption, string]>
            ).map(([f, label]) => (
              <button
                key={f}
                type="button"
                onClick={() => setVaultFilter(f)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                  vaultFilter === f
                    ? 'bg-[var(--ash-primary)] text-slate-950 border-[var(--ash-primary)]'
                    : 'bg-[var(--ash-surface)] text-[var(--ash-text-secondary)] border-[var(--ash-outline)]/40'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={isSelectionMode ? clearSelection : selectAllFiltered}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--ash-primary)] hover:underline"
          >
            <CheckSquare className="w-3.5 h-3.5" />
            {isSelectionMode
              ? tr('Annuler sélection', 'Clear Selection')
              : tr('Tout sélectionner', 'Select All')}
          </button>
        </div>

        {/* Batch Action Bar */}
        {isSelectionMode && (
          <div className="p-3 rounded-xl bg-[var(--ash-primary)]/15 border border-[var(--ash-primary)]/40 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[var(--ash-text-primary)]">
              {selectedRecordingIds.length}{' '}
              {tr('élément(s) sélectionné(s)', 'item(s) selected')}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void syncSelectedRecordings()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                {tr('Sync Drive', 'Sync Drive')}
              </button>
              <button
                type="button"
                onClick={deleteSelectedRecordings}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500 text-white text-xs font-bold"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {tr('Supprimer', 'Delete')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Recordings List */}
      {filteredRecordings.length === 0 ? (
        <div className="p-8 rounded-2xl border border-dashed border-[var(--ash-outline)]/40 text-center space-y-2">
          <p className="text-sm font-bold text-[var(--ash-text-primary)]">
            {tr('Aucun enregistrement trouvé', 'No recordings match your filter')}
          </p>
          <p className="text-xs text-[var(--ash-text-secondary)]">
            {tr(
              'Démarrez une capture micro ci-dessus ou réinitialisez vos filtres.',
              'Start a mic capture above or reset your filters.'
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRecordings.map((rec) => (
            <AudioPlayerCard
              key={rec.id}
              recording={rec}
              onOpenDetail={setDetailRecording}
            />
          ))}
        </div>
      )}

      <RecordingDetailDialog
        recording={detailRecording}
        onClose={() => setDetailRecording(null)}
      />
    </div>
  );
};
