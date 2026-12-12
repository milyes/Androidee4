import React, { useEffect, useState } from 'react';
import {
  X,
  Play,
  Pause,
  Sparkles,
  CloudUpload,
  Copy,
  Save,
  Download,
  FileText,
  Info,
  Search,
} from 'lucide-react';
import { AudioRecording } from '../types/models';
import { useAudioSync } from '../context/AudioSyncContext';
import { formatDuration } from './AudioPlayerCard';
import { getAudioBlob } from '../utils/audioStorage';

interface RecordingDetailDialogProps {
  recording: AudioRecording | null;
  onClose: () => void;
}

export const RecordingDetailDialog: React.FC<RecordingDetailDialogProps> = ({
  recording,
  onClose,
}) => {
  const {
    tr,
    playerState,
    togglePlayback,
    seekPlayback,
    syncRecordingToDrive,
    analyzeRecordingWithGemini,
    analyzingRecordingId,
    updateRecording,
    showToast,
  } = useAudioSync();

  const [activeTab, setActiveTab] = useState<'TRANSCRIPTION' | 'SUMMARY' | 'INFO'>('TRANSCRIPTION');
  const [transcriptionDraft, setTranscriptionDraft] = useState('');
  const [noteSearch, setNoteSearch] = useState('');
  const [hasBlob, setHasBlob] = useState(false);

  useEffect(() => {
    if (!recording) return;
    setTranscriptionDraft(recording.transcription || '');
    setNoteSearch('');
    void getAudioBlob(recording.id).then((b) => setHasBlob(Boolean(b)));
  }, [recording]);

  if (!recording) return null;

  const isCurrentTrack = playerState.playingRecordingId === recording.id;
  const isPlayingThis = isCurrentTrack && playerState.isPlaying;
  const currentPos = isCurrentTrack ? playerState.currentPositionSeconds : 0;
  const totalSec = isCurrentTrack && playerState.totalDurationSeconds > 0
    ? playerState.totalDurationSeconds
    : recording.durationSeconds;
  const isAnalyzing = analyzingRecordingId === recording.id;

  const handleSaveTranscription = () => {
    updateRecording({ ...recording, transcription: transcriptionDraft });
    showToast(tr('📝 Transcription sauvegardée', '📝 Transcription saved'), 'success');
  };

  const handleDownloadBlob = async () => {
    const blob = await getAudioBlob(recording.id);
    if (!blob) {
      showToast(
        tr(
          'Fichier de démonstration sans flux binaire local',
          'Demo recording has no local binary blob'
        ),
        'warning'
      );
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = recording.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyText = (txt: string) => {
    void navigator.clipboard.writeText(txt);
    showToast(tr('Copié dans le presse-papiers', 'Copied to clipboard'), 'info');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[var(--ash-surface)] border border-[var(--ash-outline)]/50 rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-extrabold text-base text-[var(--ash-text-primary)] truncate">
              {recording.title}
            </h3>
            <p className="text-xs font-mono text-[var(--ash-text-secondary)] truncate">
              {recording.fileName} • {recording.fileSizeMb.toFixed(1)} MB
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-[var(--ash-text-secondary)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mini Player */}
        <div className="p-3.5 rounded-xl bg-[var(--ash-surface-variant)]/40 border border-[var(--ash-outline)]/30 flex items-center gap-3">
          <button
            type="button"
            onClick={() => void togglePlayback(recording)}
            className="w-10 h-10 rounded-full bg-[var(--ash-primary)] text-slate-950 flex items-center justify-center shrink-0"
          >
            {isPlayingThis ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>
          <div className="flex-1 space-y-1">
            <input
              type="range"
              min={0}
              max={Math.max(1, totalSec)}
              value={currentPos}
              onChange={(e) => seekPlayback(Number(e.target.value))}
              className="w-full accent-[var(--ash-primary)] cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-[var(--ash-text-secondary)]">
              <span>{formatDuration(currentPos)}</span>
              <span>{formatDuration(totalSec)}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void analyzeRecordingWithGemini(recording)}
            disabled={isAnalyzing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-violet-500/20 text-violet-300 border border-violet-500/40 text-xs font-bold shrink-0 disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
            {isAnalyzing ? tr('Analyse...', 'Analyzing...') : 'Gemini IA'}
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-[var(--ash-outline)]/30 pb-2">
          {(
            [
              ['TRANSCRIPTION', tr('Transcription & Notes', 'Transcription & Notes'), FileText],
              ['SUMMARY', tr('Résumé IA Gemini', 'Gemini AI Summary'), Sparkles],
              ['INFO', tr('Infos & Cloud', 'File Info & Cloud'), Info],
            ] as const
          ).map(([tab, label, Icon]) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                activeTab === tab
                  ? 'bg-[var(--ash-primary)] text-slate-950'
                  : 'text-[var(--ash-text-secondary)] hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Tab Contents */}
        {activeTab === 'TRANSCRIPTION' && (
          <div className="space-y-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--ash-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={noteSearch}
                onChange={(e) => setNoteSearch(e.target.value)}
                placeholder={tr('Rechercher un mot-clé dans la transcription...', 'Search transcription...')}
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs text-[var(--ash-text-primary)]"
              />
            </div>

            {noteSearch && transcriptionDraft && (
              <div className="text-[11px] text-cyan-300 font-mono">
                {transcriptionDraft.toLowerCase().includes(noteSearch.toLowerCase())
                  ? tr('✓ Mot-clé trouvé dans la transcription', '✓ Keyword matched in transcription')
                  : tr('Aucune occurrence trouvée', 'No matches found')}
              </div>
            )}

            <textarea
              rows={6}
              value={transcriptionDraft}
              onChange={(e) => setTranscriptionDraft(e.target.value)}
              placeholder={tr('Saisissez ou lancez Gemini IA pour générer la transcription...', 'Type or run Gemini IA to transcribe...')}
              className="w-full p-3 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs leading-relaxed text-[var(--ash-text-primary)]"
            />

            <div className="flex flex-wrap justify-between gap-2">
              <button
                type="button"
                onClick={() => copyText(transcriptionDraft)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--ash-outline)]/50 text-xs font-semibold"
              >
                <Copy className="w-3.5 h-3.5" />
                {tr('Copier', 'Copy')}
              </button>
              <button
                type="button"
                onClick={handleSaveTranscription}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-bold"
              >
                <Save className="w-3.5 h-3.5" />
                {tr('Sauvegarder Modifications', 'Save Changes')}
              </button>
            </div>
          </div>
        )}

        {activeTab === 'SUMMARY' && (
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-[var(--ash-bg)] border border-violet-500/30 text-xs leading-relaxed text-[var(--ash-text-primary)] whitespace-pre-wrap">
              {recording.aiSummary ||
                tr(
                  'Aucun résumé IA généré pour ce fichier. Cliquez sur « Gemini IA » ci-dessus pour analyser.',
                  'No AI summary yet. Click "Gemini IA" above to analyze this recording.'
                )}
            </div>
            {recording.aiSummary && (
              <button
                type="button"
                onClick={() => copyText(recording.aiSummary || '')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--ash-outline)]/50 text-xs font-semibold"
              >
                <Copy className="w-3.5 h-3.5" />
                {tr('Copier le résumé', 'Copy summary')}
              </button>
            )}
          </div>
        )}

        {activeTab === 'INFO' && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono">
              <div className="p-3 rounded-xl bg-[var(--ash-bg)]">
                <div className="text-[10px] text-[var(--ash-text-secondary)]">LOCAL PATH</div>
                <div className="text-[var(--ash-text-primary)] break-all mt-0.5">
                  {recording.localPath}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--ash-bg)]">
                <div className="text-[10px] text-[var(--ash-text-secondary)]">CLOUD PATH (RCLONE)</div>
                <div className="text-cyan-300 break-all mt-0.5">{recording.cloudPath}</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--ash-bg)]">
                <div className="text-[10px] text-[var(--ash-text-secondary)]">SOURCE STREAM</div>
                <div className="text-[var(--ash-text-primary)] mt-0.5">{recording.sourceStream}</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--ash-bg)]">
                <div className="text-[10px] text-[var(--ash-text-secondary)]">STATUS</div>
                <div className="text-emerald-400 font-bold mt-0.5">{recording.syncStatus}</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {!recording.isSynced && (
                <button
                  type="button"
                  onClick={() => void syncRecordingToDrive(recording)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs"
                >
                  <CloudUpload className="w-4 h-4" />
                  {tr('Synchroniser vers Google Drive', 'Sync to Google Drive')}
                </button>
              )}
              {hasBlob && (
                <button
                  type="button"
                  onClick={() => void handleDownloadBlob()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--ash-outline)]/60 font-bold text-xs"
                >
                  <Download className="w-4 h-4" />
                  {tr('Télécharger Audio Local', 'Download Local Audio')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
