import React, { useState } from 'react';
import { Sparkles, FileAudio, Play, Copy, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { formatDuration } from '../components/AudioPlayerCard';

export const AiStudioScreen: React.FC = () => {
  const {
    tr,
    recordings,
    analyzeRecordingWithGemini,
    analyzingRecordingId,
    lastGeminiResult,
    showToast,
  } = useAudioSync();

  const [selectedId, setSelectedId] = useState<number>(recordings[0]?.id || 1);
  const [customPrompt, setCustomPrompt] = useState('');

  const selectedRecording =
    recordings.find((r) => r.id === selectedId) || recordings[0] || null;
  const isAnalyzing = selectedRecording ? analyzingRecordingId === selectedRecording.id : false;

  const handleAnalyze = async () => {
    if (!selectedRecording) return;
    await analyzeRecordingWithGemini(selectedRecording, customPrompt.trim() || undefined);
  };

  return (
    <div className="space-y-5">
      {/* Studio Banner */}
      <div className="rounded-2xl border border-violet-500/40 bg-gradient-to-br from-[var(--ash-surface)] to-violet-950/30 p-5 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-violet-500/20 border border-violet-400/30 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-violet-300" />
          </div>
          <div>
            <h2 className="font-extrabold text-base text-[var(--ash-text-primary)]">
              {tr('Studio IA Gemini — Analyse & Transcription', 'Gemini AI Studio — Audio Analysis')}
            </h2>
            <p className="text-xs text-[var(--ash-text-secondary)]">
              {tr(
                'Analyse vocale multimodale sécurisée côté serveur (/api/gemini/analyze-audio)',
                'Server-side multimodal audio analysis (/api/gemini/analyze-audio)'
              )}
            </p>
          </div>
        </div>

        {/* Select Recording */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-[var(--ash-text-secondary)]">
            {tr('Enregistrement cible', 'Target Audio Recording')}
          </label>
          <select
            value={selectedRecording?.id || ''}
            onChange={(e) => setSelectedId(Number(e.target.value))}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/50 text-xs font-semibold text-[var(--ash-text-primary)]"
          >
            {recordings.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title} ({r.fileName} • {formatDuration(r.durationSeconds)})
              </option>
            ))}
          </select>
        </div>

        {/* Custom Instruction */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-[var(--ash-text-secondary)]">
            {tr('Instruction personnalisée (optionnel)', 'Custom Instruction (optional)')}
          </label>
          <textarea
            rows={2}
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder={tr(
              'Ex: Extraire les actions prioritaires, mots-clés techniques et résumé exécutif...',
              'Ex: Extract action items, technical keywords, and executive summary...'
            )}
            className="w-full p-3 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs text-[var(--ash-text-primary)]"
          />
        </div>

        <button
          type="button"
          onClick={() => void handleAnalyze()}
          disabled={!selectedRecording || isAnalyzing}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-500 text-white font-extrabold text-xs hover:bg-violet-400 disabled:opacity-50"
        >
          <Play className={`w-4 h-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
          {isAnalyzing
            ? tr('Analyse Gemini en cours...', 'Running Gemini Analysis...')
            : tr('Lancer Analyse Gemini IA', 'Run Gemini AI Analysis')}
        </button>
      </div>

      {/* Output Card */}
      {selectedRecording && (
        <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--ash-text-primary)]">
              <FileAudio className="w-4 h-4 text-[var(--ash-primary)]" />
              {selectedRecording.fileName}
            </div>
            {lastGeminiResult && !lastGeminiResult.isSuccess && (
              <span className="inline-flex items-center gap-1 text-xs text-amber-400 font-semibold">
                <AlertTriangle className="w-3.5 h-3.5" />
                {lastGeminiResult.error}
              </span>
            )}
            {lastGeminiResult?.isSuccess && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" /> OK
              </span>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-violet-300">
                {tr('Résumé IA & Points Clés', 'AI Summary & Key Points')}
              </span>
              {selectedRecording.aiSummary && (
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(selectedRecording.aiSummary || '');
                    showToast(tr('Résumé copié', 'Summary copied'), 'info');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-cyan-300 hover:underline"
                >
                  <Copy className="w-3 h-3" /> {tr('Copier', 'Copy')}
                </button>
              )}
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--ash-bg)] border border-violet-500/25 text-xs leading-relaxed whitespace-pre-wrap">
              {selectedRecording.aiSummary ||
                tr('Aucun résumé IA généré pour le moment.', 'No AI summary generated yet.')}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold text-cyan-300">
              {tr('Transcription Complète', 'Full Transcription')}
            </span>
            <div className="p-3.5 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/35 text-xs leading-relaxed whitespace-pre-wrap">
              {selectedRecording.transcription ||
                tr('Aucune transcription disponible.', 'No transcription available.')}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
