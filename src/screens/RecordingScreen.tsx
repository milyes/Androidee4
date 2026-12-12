import React, { useMemo, useState } from 'react';
import { ArrowLeft, Mic, Pause, Play, Square, Search, Waves } from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { AudioWaveformVisualizer } from '../components/AudioWaveformVisualizer';
import { AudioPlayerCard, formatDuration } from '../components/AudioPlayerCard';
import { RecordingDetailDialog } from '../components/RecordingDetailDialog';
import { AudioRecording } from '../types/models';

export const RecordingScreen: React.FC = () => {
  const {
    tr,
    setCurrentTab,
    recorderState,
    setRecordingName,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopAndSaveRecording,
    recordings,
  } = useAudioSync();

  const [historySearch, setHistorySearch] = useState('');
  const [detailRec, setDetailRec] = useState<AudioRecording | null>(null);

  const latestPeak = useMemo(() => {
    const amps = recorderState.liveAmplitudes;
    if (amps.length === 0) return 0;
    return amps[amps.length - 1];
  }, [recorderState.liveAmplitudes]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.toLowerCase().trim();
    if (!q) return recordings;
    return recordings.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.fileName.toLowerCase().includes(q) ||
        r.sourceStream.toLowerCase().includes(q)
    );
  }, [historySearch, recordings]);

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
        <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-400 border border-emerald-500/35">
          MEDIARECORDER • 44.1 kHz
        </span>
      </div>

      {/* MediaRecorder Studio Card */}
      <div className="rounded-2xl border border-emerald-500/40 bg-[var(--ash-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center">
              <Waves className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="font-extrabold text-base text-[var(--ash-text-primary)]">
                {tr('Studio Enregistreur Waveform', 'Waveform Recording Studio')}
              </h2>
              <p className="text-[11px] font-mono text-[var(--ash-text-secondary)]">
                {tr('Crête PCM :', 'PCM Peak:')} {latestPeak}% •{' '}
                {recorderState.isRecording ? tr('ACTIF', 'RECORDING') : tr('VEILLE', 'IDLE')}
              </p>
            </div>
          </div>
          <div className="text-3xl font-mono font-extrabold text-emerald-400">
            {formatDuration(recorderState.durationSeconds)}
          </div>
        </div>

        {/* Peak Progress Meter */}
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] font-mono text-[var(--ash-text-secondary)]">
            <span>INPUT GAIN METER</span>
            <span>{latestPeak}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-400 transition-all duration-150"
              style={{ width: `${latestPeak}%` }}
            />
          </div>
        </div>

        <input
          type="text"
          value={recorderState.recordingName}
          disabled={recorderState.isRecording}
          onChange={(e) => setRecordingName(e.target.value)}
          className="w-full px-3.5 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs font-mono text-[var(--ash-text-primary)]"
        />

        <AudioWaveformVisualizer
          isLive
          liveAmplitudes={recorderState.liveAmplitudes}
          heightClass="h-20"
          barCount={44}
        />

        <div className="flex flex-wrap gap-2">
          {!recorderState.isRecording ? (
            <button
              type="button"
              onClick={() => void startRecording()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs"
            >
              <Mic className="w-4 h-4" />
              {tr('Démarrer Studio', 'Start Studio')}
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
                onClick={() => void stopAndSaveRecording('Waveform Studio MediaRecorder')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-500 text-white font-extrabold text-xs"
              >
                <Square className="w-4 h-4" />
                {tr('Stop & Sauvegarder', 'Stop & Save')}
              </button>
            </>
          )}
        </div>
      </div>

      {/* History Search */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--ash-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={historySearch}
            onChange={(e) => setHistorySearch(e.target.value)}
            placeholder={tr('Filtrer l’historique MediaRecorder...', 'Filter MediaRecorder history...')}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--ash-surface)] border border-[var(--ash-outline)]/40 text-xs text-[var(--ash-text-primary)]"
          />
        </div>
        <div className="space-y-3">
          {filteredHistory.map((rec) => (
            <AudioPlayerCard key={rec.id} recording={rec} onOpenDetail={setDetailRec} />
          ))}
        </div>
      </div>

      <RecordingDetailDialog recording={detailRec} onClose={() => setDetailRec(null)} />
    </div>
  );
};
