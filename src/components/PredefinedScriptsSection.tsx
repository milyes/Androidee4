import React, { useMemo, useState } from 'react';
import {
  Terminal,
  Search,
  X,
  Play,
  Code2,
  Copy,
  CheckCircle2,
  Clock,
  SlidersHorizontal,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import {
  PredefinedTermuxScript,
  TermuxScriptCategory,
} from '../types/models';

const CATEGORY_LABELS: Record<TermuxScriptCategory, { fr: string; en: string }> = {
  RCLONE_CLOUD: { fr: 'Rclone Cloud', en: 'Rclone Cloud' },
  AUDIO_PROCESSING: { fr: 'Traitement Audio', en: 'Audio Processing' },
  STORAGE_SYSTEM: { fr: 'Stockage & Système', en: 'Storage & System' },
  TELEMETRY_GHOST: { fr: 'Télémétrie Ghost', en: 'Ghost Telemetry' },
  DIAGNOSTICS: { fr: 'Diagnostics', en: 'Diagnostics' },
  TERMUX_API: { fr: 'Termux API', en: 'Termux API' },
};

export const PredefinedScriptsSection: React.FC = () => {
  const {
    predefinedScripts,
    lastTermuxExecutionResult,
    termuxExecutionHistory,
    executePredefinedScript,
    showToast,
    isFr,
    tr,
  } = useAudioSync();

  const [categoryFilter, setCategoryFilter] = useState<TermuxScriptCategory | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [argScript, setArgScript] = useState<PredefinedTermuxScript | null>(null);
  const [customArgs, setCustomArgs] = useState<Record<string, string>>({});
  const [runInBg, setRunInBg] = useState(true);
  const [previewScript, setPreviewScript] = useState<PredefinedTermuxScript | null>(null);

  const filteredScripts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return predefinedScripts.filter((s) => {
      if (categoryFilter !== 'ALL' && s.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        s.titleFr.toLowerCase().includes(q) ||
        s.titleEn.toLowerCase().includes(q) ||
        s.descriptionFr.toLowerCase().includes(q) ||
        s.descriptionEn.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, predefinedScripts, searchQuery]);

  const openRunWithArgs = (script: PredefinedTermuxScript) => {
    const defaults: Record<string, string> = {};
    script.arguments.forEach((a) => {
      defaults[a.key] = a.defaultValue;
    });
    setCustomArgs(defaults);
    setRunInBg(script.defaultRunInBackground);
    setArgScript(script);
  };

  const getDefaultScriptBody = (script: PredefinedTermuxScript) => {
    const defaults: Record<string, string> = {};
    script.arguments.forEach((a) => {
      defaults[a.key] = a.defaultValue;
    });
    return script.templateScript(defaults);
  };

  const copyScript = (text: string) => {
    void navigator.clipboard.writeText(text);
    showToast(tr('Script bash copié', 'Bash script copied'), 'info');
  };

  return (
    <div className="space-y-4">
      {/* Status Banner */}
      <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-[var(--ash-primary)]" />
            <h3 className="font-bold text-sm text-[var(--ash-text-primary)]">
              {tr(
                "Moteur d'Intents Termux (RUN_COMMAND)",
                'Termux Intent Engine (RUN_COMMAND)'
              )}
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Web Bridge • 15 Scripts Prêts
          </span>
        </div>
        <p className="text-xs text-[var(--ash-text-secondary)]">
          {tr(
            'Catalogue complet des 15 scripts bash Termux & Rclone avec paramétrage dynamique des arguments et journalisation des exécutions.',
            'Full catalog of 15 Termux & Rclone bash scripts with dynamic argument configuration and execution history.'
          )}
        </p>

        {lastTermuxExecutionResult && (
          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="min-w-0 flex-1 text-xs">
              <div className="font-bold text-emerald-300 truncate">
                {lastTermuxExecutionResult.scriptTitle} •{' '}
                {new Date(lastTermuxExecutionResult.timestamp).toLocaleTimeString()}
              </div>
              <div className="text-[11px] text-[var(--ash-text-secondary)] truncate">
                {lastTermuxExecutionResult.message}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Search & Category Filter */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--ash-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tr('Rechercher un script pré-défini...', 'Search predefined script...')}
            className="w-full pl-9 pr-9 py-2 rounded-xl bg-[var(--ash-surface)] border border-[var(--ash-outline)]/40 text-xs text-[var(--ash-text-primary)] placeholder:text-[var(--ash-text-secondary)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ash-text-secondary)] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('ALL')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
              categoryFilter === 'ALL'
                ? 'bg-[var(--ash-primary)] text-slate-950 border-[var(--ash-primary)]'
                : 'bg-[var(--ash-surface)] text-[var(--ash-text-secondary)] border-[var(--ash-outline)]/40'
            }`}
          >
            {tr('Tous (15)', 'All (15)')}
          </button>
          {(Object.keys(CATEGORY_LABELS) as TermuxScriptCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                categoryFilter === cat
                  ? 'bg-[var(--ash-primary)] text-slate-950 border-[var(--ash-primary)]'
                  : 'bg-[var(--ash-surface)] text-[var(--ash-text-secondary)] border-[var(--ash-outline)]/40'
              }`}
            >
              {isFr ? CATEGORY_LABELS[cat].fr : CATEGORY_LABELS[cat].en}
            </button>
          ))}
        </div>
      </div>

      {/* Scripts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredScripts.map((script) => (
          <div
            key={script.id}
            className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-3.5 flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-bold text-sm text-[var(--ash-text-primary)]">
                  {isFr ? script.titleFr : script.titleEn}
                </h4>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[var(--ash-primary)]/15 text-[var(--ash-primary)] shrink-0">
                  {isFr
                    ? CATEGORY_LABELS[script.category].fr
                    : CATEGORY_LABELS[script.category].en}
                </span>
              </div>
              <p className="text-xs text-[var(--ash-text-secondary)] mt-1 leading-relaxed">
                {isFr ? script.descriptionFr : script.descriptionEn}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-mono text-[var(--ash-text-secondary)]">
                <span className="px-1.5 py-0.5 rounded bg-black/25">{script.workDir}</span>
                {script.arguments.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-300">
                    {script.arguments.length} arg(s)
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--ash-outline)]/20">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPreviewScript(script)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--ash-surface-variant)]/60 text-[var(--ash-text-primary)] hover:bg-[var(--ash-surface-variant)]"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  Bash
                </button>
                <button
                  type="button"
                  onClick={() => copyScript(getDefaultScriptBody(script))}
                  className="p-1.5 rounded-lg text-[var(--ash-text-secondary)] hover:text-[var(--ash-primary)]"
                  title={tr('Copier script', 'Copy script')}
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  script.arguments.length > 0
                    ? openRunWithArgs(script)
                    : executePredefinedScript(script, {}, script.defaultRunInBackground)
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-bold hover:opacity-90"
              >
                {script.arguments.length > 0 ? (
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                {script.arguments.length > 0
                  ? tr('Configurer & Lancer', 'Configure & Run')
                  : tr('Exécuter', 'Run')}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Execution History Log */}
      {termuxExecutionHistory.length > 0 && (
        <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--ash-text-primary)]">
            <Clock className="w-4 h-4 text-[var(--ash-primary)]" />
            {tr('Historique des Exécutions Bridge', 'Bridge Execution Log')}
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {termuxExecutionHistory.map((item) => (
              <div
                key={item.id}
                className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] font-mono space-y-1"
              >
                <div className="flex justify-between text-emerald-400 font-bold">
                  <span>{item.scriptTitle}</span>
                  <span>{new Date(item.timestamp).toLocaleTimeString()}</span>
                </div>
                <pre className="text-slate-300 whitespace-pre-wrap break-all text-[10px]">
                  {item.commandDispatched}
                </pre>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Arguments Modal */}
      {argScript && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[var(--ash-surface)] border border-[var(--ash-outline)]/50 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-[var(--ash-text-primary)]">
                {isFr ? argScript.titleFr : argScript.titleEn}
              </h4>
              <button
                type="button"
                onClick={() => setArgScript(null)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {argScript.arguments.map((arg) => (
                <div key={arg.key} className="space-y-1">
                  <label className="block text-xs font-bold text-[var(--ash-text-primary)]">
                    {isFr ? arg.labelFr : arg.labelEn}
                  </label>
                  <p className="text-[11px] text-[var(--ash-text-secondary)]">
                    {isFr ? arg.descriptionFr : arg.descriptionEn}
                  </p>
                  {arg.options ? (
                    <select
                      value={customArgs[arg.key] ?? arg.defaultValue}
                      onChange={(e) =>
                        setCustomArgs((prev) => ({ ...prev, [arg.key]: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/50 text-xs text-[var(--ash-text-primary)]"
                    >
                      {arg.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={arg.isSecret ? 'password' : 'text'}
                      value={customArgs[arg.key] ?? arg.defaultValue}
                      onChange={(e) =>
                        setCustomArgs((prev) => ({ ...prev, [arg.key]: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/50 text-xs font-mono text-[var(--ash-text-primary)]"
                    />
                  )}
                </div>
              ))}

              <label className="flex items-center gap-2 text-xs text-[var(--ash-text-secondary)] pt-1">
                <input
                  type="checkbox"
                  checked={runInBg}
                  onChange={(e) => setRunInBg(e.target.checked)}
                  className="accent-[var(--ash-primary)]"
                />
                {tr('Exécuter en arrière-plan (Wake Lock)', 'Run in background (Wake Lock)')}
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setArgScript(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-[var(--ash-outline)]/50"
              >
                {tr('Annuler', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  executePredefinedScript(argScript, customArgs, runInBg);
                  setArgScript(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-bold"
              >
                <Play className="w-3.5 h-3.5" />
                {tr('Exécuter Script', 'Execute Script')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bash Preview Modal */}
      {previewScript && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[var(--ash-surface)] border border-[var(--ash-outline)]/50 rounded-2xl max-w-xl w-full p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-[var(--ash-text-primary)]">
                {isFr ? previewScript.titleFr : previewScript.titleEn}
              </h4>
              <button
                type="button"
                onClick={() => setPreviewScript(null)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="p-3.5 rounded-xl bg-slate-950 text-cyan-300 text-xs font-mono overflow-x-auto max-h-80 whitespace-pre-wrap">
              {getDefaultScriptBody(previewScript)}
            </pre>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => copyScript(getDefaultScriptBody(previewScript))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-bold"
              >
                <Copy className="w-3.5 h-3.5" />
                {tr('Copier Bash', 'Copy Bash')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
