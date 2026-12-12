import React, { useMemo, useState } from 'react';
import {
  Terminal,
  Plus,
  Play,
  Star,
  Trash2,
  Copy,
  BookOpen,
  X,
  Radio,
  Code2,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { PredefinedScriptsSection } from '../components/PredefinedScriptsSection';
import { IA22SessionCard } from '../components/IA22SessionCard';

export const TermuxMacroScreen: React.FC = () => {
  const {
    tr,
    macros,
    addMacro,
    deleteMacro,
    toggleMacroFavorite,
    executeMacro,
    showToast,
  } = useAudioSync();

  const [activeTab, setActiveTab] = useState<'SCRIPTS' | 'IA22' | 'MACROS'>('SCRIPTS');
  const [macroCatFilter, setMacroCatFilter] = useState<string>('ALL');
  const [adHocCmd, setAdHocCmd] = useState('termux-wake-lock');
  const [consoleLog, setConsoleLog] = useState(
    '$ Audio Sync Hub Termux/ADB Shell Bridge Ready.\n$ Select any macro or run a custom command below.'
  );
  const [showAddMacroModal, setShowAddMacroModal] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);

  const [newMacro, setNewMacro] = useState({
    name: '',
    category: 'TERMUX',
    commandText: '',
    description: '',
  });

  const filteredMacros = useMemo(() => {
    return macros.filter((m) => macroCatFilter === 'ALL' || m.category === macroCatFilter);
  }, [macroCatFilter, macros]);

  const handleRunMacro = (macro: (typeof macros)[number]) => {
    const output = executeMacro(macro);
    setConsoleLog((prev) => `${prev}\n${output}`);
  };

  const handleRunAdHoc = () => {
    if (!adHocCmd.trim()) return;
    const output = `$ ${adHocCmd.trim()}\n[${new Date().toLocaleTimeString()}] Dispatched to bridge -> OK (0)`;
    setConsoleLog((prev) => `${prev}\n${output}`);
    showToast(tr('Commande ad-hoc envoyée', 'Ad-hoc command dispatched'), 'success');
  };

  const handleCreateMacro = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMacro.name.trim() || !newMacro.commandText.trim()) return;
    addMacro({
      name: newMacro.name.trim(),
      category: newMacro.category,
      commandText: newMacro.commandText.trim(),
      description: newMacro.description.trim() || 'Custom macro',
      isFavorite: false,
    });
    setNewMacro({ name: '', category: 'TERMUX', commandText: '', description: '' });
    setShowAddMacroModal(false);
  };

  return (
    <div className="space-y-5">
      {/* Header & 3 Sub-Tabs */}
      <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-5 h-5 text-[var(--ash-primary)]" />
            <h2 className="font-extrabold text-base text-[var(--ash-text-primary)]">
              {tr('Centre Termux, Scripts & IA22 S24', 'Termux, Scripts & IA22 S24 Hub')}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setShowGuideModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--ash-outline)]/50 text-xs font-bold"
          >
            <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
            {tr('Guide Termux', 'Termux Guide')}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['SCRIPTS', tr('15 Scripts Pré-définis', '15 Predefined Scripts'), Code2],
              ['IA22', tr('IA22 & Node S24', 'IA22 & S24 Node'), Radio],
              ['MACROS', tr('Macros & Console', 'Macros & Console'), Terminal],
            ] as const
          ).map(([tab, label, Icon]) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                activeTab === tab
                  ? 'bg-[var(--ash-primary)] text-slate-950'
                  : 'bg-[var(--ash-bg)] text-[var(--ash-text-secondary)] hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'SCRIPTS' && <PredefinedScriptsSection />}

      {activeTab === 'IA22' && <IA22SessionCard />}

      {activeTab === 'MACROS' && (
        <div className="space-y-4">
          {/* Macro Filters & Add */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {['ALL', 'RCLONE', 'TERMUX', 'ADB', 'Z_GHOST'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setMacroCatFilter(cat)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold border ${
                    macroCatFilter === cat
                      ? 'bg-[var(--ash-primary)] text-slate-950 border-[var(--ash-primary)]'
                      : 'bg-[var(--ash-surface)] text-[var(--ash-text-secondary)] border-[var(--ash-outline)]/40'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowAddMacroModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-extrabold"
            >
              <Plus className="w-4 h-4" />
              {tr('Nouvelle Macro', 'New Macro')}
            </button>
          </div>

          {/* Macro Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredMacros.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-sm text-[var(--ash-text-primary)]">{m.name}</h4>
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-mono text-[10px] font-bold">
                        {m.category}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleMacroFavorite(m.id)}
                        className="p-1 rounded hover:bg-white/5"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            m.isFavorite ? 'text-amber-400 fill-amber-400' : 'text-slate-500'
                          }`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMacro(m.id)}
                        className="p-1 rounded hover:bg-red-500/10 text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--ash-text-secondary)] mt-1.5">{m.description}</p>
                  <pre className="mt-2 p-2.5 rounded-xl bg-slate-950 text-emerald-300 text-[11px] font-mono overflow-x-auto">
                    {m.commandText}
                  </pre>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(m.commandText);
                      showToast(tr('Commande copiée', 'Command copied'), 'info');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[var(--ash-outline)]/50 text-xs font-semibold"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {tr('Copier', 'Copy')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRunMacro(m)}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {tr('Exécuter', 'Run')}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Ad-Hoc Terminal Console */}
          <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 space-y-3">
            <h3 className="font-bold text-sm text-[var(--ash-text-primary)]">
              {tr('Console Shell Ad-Hoc', 'Ad-Hoc Shell Console')}
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={adHocCmd}
                onChange={(e) => setAdHocCmd(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-cyan-300"
              />
              <button
                type="button"
                onClick={handleRunAdHoc}
                className="px-4 py-2 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-extrabold"
              >
                Run
              </button>
            </div>
            <pre className="p-3 rounded-xl bg-slate-950 text-slate-300 text-[11px] font-mono whitespace-pre-wrap max-h-48 overflow-y-auto">
              {consoleLog}
            </pre>
          </div>
        </div>
      )}

      {/* Add Macro Modal */}
      {showAddMacroModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateMacro}
            className="bg-[var(--ash-surface)] border border-[var(--ash-outline)]/50 rounded-2xl max-w-md w-full p-5 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[var(--ash-text-primary)]">
                {tr('Ajouter une Macro', 'Add Macro')}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddMacroModal(false)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              placeholder={tr('Nom de la macro', 'Macro name')}
              value={newMacro.name}
              onChange={(e) => setNewMacro((m) => ({ ...m, name: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs"
            />
            <select
              value={newMacro.category}
              onChange={(e) => setNewMacro((m) => ({ ...m, category: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs"
            >
              <option value="RCLONE">RCLONE</option>
              <option value="TERMUX">TERMUX</option>
              <option value="ADB">ADB</option>
              <option value="Z_GHOST">Z_GHOST</option>
            </select>
            <textarea
              rows={3}
              placeholder="rclone copy ./storage/ gdrive:/Z-CORE/"
              value={newMacro.commandText}
              onChange={(e) => setNewMacro((m) => ({ ...m, commandText: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-emerald-300"
            />
            <input
              type="text"
              placeholder={tr('Description', 'Description')}
              value={newMacro.description}
              onChange={(e) => setNewMacro((m) => ({ ...m, description: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddMacroModal(false)}
                className="px-3.5 py-2 rounded-xl border border-[var(--ash-outline)]/50 text-xs font-semibold"
              >
                {tr('Annuler', 'Cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-extrabold"
              >
                {tr('Créer', 'Create')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Termux Setup Guide Modal */}
      {showGuideModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[var(--ash-surface)] border border-[var(--ash-outline)]/50 rounded-2xl max-w-lg w-full p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[var(--ash-text-primary)]">
                {tr('Guide d’installation Termux & Rclone', 'Termux & Rclone Setup Guide')}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="p-3.5 rounded-xl bg-slate-950 text-cyan-300 text-xs font-mono whitespace-pre-wrap">
{`1. pkg update && pkg upgrade -y
2. pkg install rclone ffmpeg termux-api openssh -y
3. termux-setup-storage
4. echo "allow-external-apps = true" >> ~/.termux/termux.properties
5. rclone config (Create remote named "gdrive")`}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
