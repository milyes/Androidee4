import React from 'react';
import {
  Play,
  Pause,
  CloudUpload,
  CheckCircle2,
  RefreshCw,
  AlertCircle,
  Sparkles,
  Trash2,
  Clock,
  HardDrive,
  CheckSquare,
  Square,
  FileAudio,
} from 'lucide-react';
import { AudioRecording } from '../types/models';
import { useAudioSync } from '../context/AudioSyncContext';
import { AudioWaveformVisualizer } from './AudioWaveformVisualizer';

interface AudioPlayerCardProps {
  recording: AudioRecording;
  onOpenDetail: (recording: AudioRecording) => void;
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const AudioPlayerCard: React.FC<AudioPlayerCardProps> = ({
  recording,
  onOpenDetail,
}) => {
  const {
    tr,
    playerState,
    togglePlayback,
    seekPlayback,
    cyclePlaybackSpeed,
    syncRecordingToDrive,
    analyzeRecordingWithGemini,
    analyzingRecordingId,
    deleteRecording,
    selectedRecordingIds,
    isSelectionMode,
    toggleSelection,
  } = useAudioSync();

  const isCurrentTrack = playerState.playingRecordingId === recording.id;
  const isPlayingThis = isCurrentTrack && playerState.isPlaying;
  const totalSec = isCurrentTrack && playerState.totalDurationSeconds > 0
    ? playerState.totalDurationSeconds
    : recording.durationSeconds;
  const currentPos = isCurrentTrack ? playerState.currentPositionSeconds : 0;
  const progressRatio = totalSec > 0 ? currentPos / totalSec : 0;
  const isSelected = selectedRecordingIds.includes(recording.id);
  const isAnalyzing = analyzingRecordingId === recording.id;

  const statusBadge =
    recording.syncStatus === 'CLOUD_SYNCED'
      ? {
          label: tr('Synchronisé Drive', 'Drive Synced'),
          icon: CheckCircle2,
          cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
        }
      : recording.syncStatus === 'SYNCING'
      ? {
          label: tr('Synchronisation...', 'Syncing...'),
          icon: RefreshCw,
          cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
        }
      : recording.syncStatus === 'FAILED'
      ? {
          label: tr('Échec Sync', 'Sync Failed'),
          icon: AlertCircle,
          cls: 'bg-red-500/15 text-red-400 border-red-500/30',
        }
      : {
          label: tr('Local Uniquement', 'Local Only'),
          icon: HardDrive,
          cls: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
        };

  const StatusIcon = statusBadge.icon;

  return (
    <div
      className={`rounded-2xl border p-4 transition-all ${
        isSelected
          ? 'border-[var(--ash-primary)] bg-[var(--ash-primary)]/10 shadow-lg'
          : 'border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] hover:border-[var(--ash-primary)]/50'
      }`}
    >
      {/* Top Row */}
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => toggleSelection(recording.id)}
          className="mt-0.5 text-[var(--ash-text-secondary)] hover:text-[var(--ash-primary)] transition-colors"
          title={tr('Sélectionner', 'Select')}
        >
          {isSelected ? (
            <CheckSquare className="w-5 h-5 text-[var(--ash-primary)]" />
          ) : (
            <Square className={`w-5 h-5 ${isSelectionMode ? 'opacity-90' : 'opacity-45'}`} />
          )}
        </button>

        <div
          className="flex-1 min-w-0 cursor-pointer"
          onClick={() => onOpenDetail(recording)}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <FileAudio className="w-4 h-4 text-[var(--ash-primary)] shrink-0" />
              <h3 className="font-bold text-sm text-[var(--ash-text-primary)] truncate">
                {recording.title}
              </h3>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge.cls}`}
            >
              <StatusIcon
                className={`w-3 h-3 ${recording.syncStatus === 'SYNCING' ? 'animate-spin' : ''}`}
              />
              {statusBadge.label}
            </span>
          </div>

          <p className="text-[11px] font-mono text-[var(--ash-text-secondary)] truncate mt-0.5">
            {recording.fileName} • {recording.sourceStream}
          </p>

          <div className="flex items-center gap-3 text-[11px] text-[var(--ash-text-secondary)] mt-1">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatDuration(recording.durationSeconds)}
            </span>
            <span>{recording.fileSizeMb.toFixed(1)} MB</span>
            <span>{new Date(recording.timestamp).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      {/* Waveform + Scrub Slider */}
      <div className="mt-3 space-y-1.5">
        <AudioWaveformVisualizer
          waveformData={recording.waveformData}
          progressRatio={progressRatio}
          isPlaying={isPlayingThis}
          heightClass="h-11"
        />

        {isCurrentTrack && (
          <div className="flex items-center gap-2 px-1">
            <span className="text-[10px] font-mono text-[var(--ash-primary)] w-10">
              {formatDuration(currentPos)}
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(1, totalSec)}
              value={currentPos}
              onChange={(e) => seekPlayback(Number(e.target.value))}
              className="flex-1 accent-[var(--ash-primary)] h-1.5 cursor-pointer"
            />
            <span className="text-[10px] font-mono text-[var(--ash-text-secondary)] w-10 text-right">
              {formatDuration(totalSec)}
            </span>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="mt-3 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void togglePlayback(recording)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              isPlayingThis
                ? 'bg-[var(--ash-secondary)] text-white'
                : 'bg-[var(--ash-primary)] text-slate-950 hover:opacity-90'
            }`}
          >
            {isPlayingThis ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlayingThis ? tr('Pause', 'Pause') : tr('Écouter', 'Play')}
          </button>

          <button
            type="button"
            onClick={cyclePlaybackSpeed}
            className="px-2.5 py-1.5 rounded-xl text-[11px] font-mono font-bold border border-[var(--ash-outline)]/50 text-[var(--ash-text-secondary)] hover:text-[var(--ash-text-primary)]"
            title={tr('Vitesse de lecture', 'Playback speed')}
          >
            {playerState.playbackSpeed}x
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {!recording.isSynced && (
            <button
              type="button"
              onClick={() => void syncRecordingToDrive(recording)}
              disabled={recording.syncStatus === 'SYNCING'}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 disabled:opacity-50"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              Drive
            </button>
          )}

          <button
            type="button"
            onClick={() => void analyzeRecordingWithGemini(recording)}
            disabled={isAnalyzing}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-violet-500/15 text-violet-300 border border-violet-500/30 hover:bg-violet-500/25 disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
            {isAnalyzing ? tr('Analyse...', 'Analyzing...') : 'IA'}
          </button>

          <button
            type="button"
            onClick={() => onOpenDetail(recording)}
            className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border border-[var(--ash-outline)]/50 text-[var(--ash-text-secondary)] hover:text-[var(--ash-text-primary)]"
          >
            {tr('Détails', 'Details')}
          </button>

          <button
            type="button"
            onClick={() => deleteRecording(recording.id)}
            className="p-1.5 rounded-xl text-red-400/80 hover:text-red-400 hover:bg-red-500/10"
            title={tr('Supprimer', 'Delete')}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Inline AI / Transcription Preview Strip */}
      {(recording.aiSummary || recording.transcription) && (
        <div
          onClick={() => onOpenDetail(recording)}
          className="mt-3 p-2.5 rounded-xl bg-[var(--ash-surface-variant)]/50 border border-[var(--ash-outline)]/30 cursor-pointer hover:border-[var(--ash-primary)]/40"
        >
          <p className="text-[11px] text-[var(--ash-text-secondary)] line-clamp-2">
            <span className="font-bold text-[var(--ash-primary)] mr-1">
              {recording.aiSummary ? '✨ IA :' : '📝 Note :'}
            </span>
            {recording.aiSummary || recording.transcription}
          </p>
        </div>
      )}
    </div>
  );
};
