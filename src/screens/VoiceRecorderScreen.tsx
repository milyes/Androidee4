import React, { useState } from 'react';
import { ArrowLeft, Mic, Pause, Play, Square, Lock, CheckCircle2 } from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { AudioWaveformVisualizer } from '../components/AudioWaveformVisualizer';
import { AudioPlayerCard, formatDuration } from '../components/AudioPlayerCard';
import { RecordingDetailDialog } from '../components/RecordingDetailDialog';
import { AudioRecording } from '../types/models';

export const VoiceRecorderScreen: React.FC = () => {
  const {
    tr,
    setCurrentTab,
    recorderState,
    setRecordingName,
    toggleForegroundService,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopAndSaveRecording,
    recordings,
  } = useAudioSync();

  const [detailRec, setDetailRec] = useState<AudioRecording | null>(null);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setCurrentTab('RECORDER_VAULT')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--ash-surface)] border border-[var(--ash-outline)]/40 text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          {tr('Retour au Coffre', 'Back to Vault')}
        </button>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
          <Lock className="w-3 h-3" /> AUTO-SCROLL LOCKED
        </span>
      </div>

      {/* Foreground Capture Card */}
      <div className="rounded-2xl border border-[var(--ash-primary)]/40 bg-[var(--ash-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--ash-text-primary)]">
              {tr('Studio Micro (Service Avant-Plan)', 'Voice Studio (Foreground Service)')}
            </h2>
            <p className="text-xs text-[var(--ash-text-secondary)]">
              {tr(
                'Capture continue WebRTC avec maintien de flux et défilement verrouillé en temps réel.',
                'Continuous WebRTC capture with foreground lock and real-time auto-scroll waveform.'
              )}
            </p>
          </div>
          <div className="text-3xl font-mono font-extrabold text-[var(--ash-primary)]">
            {formatDuration(recorderState.durationSeconds)}
          </div>
        </div>

        <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/35 cursor-pointer">
          <div className="flex items-center gap-2 text-xs font-bold">
            <CheckCircle2
              className={`w-4 h-4 ${
                recorderState.isForegroundServiceRunning ? 'text-emerald-400' : 'text-slate-500'
              }`}
            />
            {tr(
              'Maintien Capture Arrière-Plan / Notification Active',
              'Background Capture Lock / Active Notification'
            )}
          </div>
          <input
            type="checkbox"
            checked={recorderState.isForegroundServiceRunning}
            onChange={(e) => toggleForegroundService(e.target.checked)}
            className="w-4 h-4 accent-[var(--ash-primary)]"
          />
        </label>

        <input
          type="text"
          value={recorderState.recordingName}
          disabled={recorderState.isRecording}
          onChange={(e) => setRecordingName(e.target.value)}
          placeholder={tr('Nom de la session micro...', 'Mic session name...')}
          className="w-full px-3.5 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs font-mono text-[var(--ash-text-primary)]"
        />

        <AudioWaveformVisualizer
          isLive
          liveAmplitudes={recorderState.liveAmplitudes}
          heightClass="h-24"
          barCount={48}
        />

        <div className="flex flex-wrap gap-2">
          {!recorderState.isRecording ? (
            <button
              type="button"
              onClick={() => void startRecording()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--ash-primary)] text-slate-950 font-extrabold text-xs"
            >
              <Mic className="w-4 h-4" />
              {tr('Lancer Capture Avant-Plan', 'Start Foreground Capture')}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={recorderState.isPaused ? resumeRecording : pauseRecording}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs"
              >
                {recorderState.isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                {recorderState.isPaused ? tr('Reprendre', 'Resume') : tr('Pause', 'Pause')}
              </button>
              <button
                type="button"
                onClick={() => void stopAndSaveRecording('Voice Studio Foreground')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-500 text-white font-extrabold text-xs"
              >
                <Square className="w-4 h-4" />
                {tr('Arrêter & Enregistrer', 'Stop & Save')}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Saved Recordings */}
      <div className="space-y-3">
        <h3 className="font-bold text-sm text-[var(--ash-text-primary)]">
          {tr(`Fichiers Capturés (${recordings.length})`, `Captured Files (${recordings.length})`)}
        </h3>
        {recordings.map((rec) => (
          <AudioPlayerCard key={rec.id} recording={rec} onOpenDetail={setDetailRec} />
        ))}
      </div>

      <RecordingDetailDialog recording={detailRec} onClose={() => setDetailRec(null)} />
    </div>
  );
};
