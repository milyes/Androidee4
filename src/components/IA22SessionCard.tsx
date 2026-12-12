import React, { useState } from 'react';
import {
  Radio,
  ExternalLink,
  Copy,
  RefreshCw,
  Terminal,
  Trash2,
  Edit3,
  Check,
  ShieldAlert,
  Wifi,
  Unlock,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { IA22_WINDOWS_BATCH_SCRIPT } from '../data/seedData';
import { Ia22DirectMediaPanel } from './Ia22DirectMediaPanel';

export const IA22SessionCard: React.FC = () => {
  const {
    ia22SessionStatus,
    setIa22TunnelUrl,
    pingIa22Tunnel,
    triggerIa22AdbBroadcast,
    wipeIa22SessionTraces,
    showToast,
    tr,
  } = useAudioSync();

  const [isPinging, setIsPinging] = useState(false);
  const [showUrlEdit, setShowUrlEdit] = useState(false);
  const [urlDraft, setUrlDraft] = useState(ia22SessionStatus.tunnelUrl);
  const [showBatModal, setShowBatModal] = useState(false);
  const [showDirectPanel, setShowDirectPanel] = useState(false);

  const copyText = (text: string, label: string) => {
    void navigator.clipboard.writeText(text);
    showToast(tr(`${label} copié`, `${label} copied`), 'info');
  };

  const handlePing = async () => {
    setIsPinging(true);
    await pingIa22Tunnel();
    setIsPinging(false);
  };

  return (
    <div className="rounded-2xl border border-cyan-500/35 bg-[var(--ash-surface)] p-4 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center">
            <Radio className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[var(--ash-text-primary)]">
              IA22 Core Update — Windows &amp; S24 Node
            </h3>
            <p className="text-[11px] font-mono text-[var(--ash-text-secondary)]">
              Operator: {ia22SessionStatus.operatorName} • Node: {ia22SessionStatus.deviceNode}
            </p>
          </div>
        </div>

        <span
          className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${
            ia22SessionStatus.isSessionActive
              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
              : 'bg-slate-500/15 text-slate-300 border-slate-500/30'
          }`}
        >
          {ia22SessionStatus.isSessionActive
            ? tr('SESSION S24 ACTIVE', 'S24 SESSION ACTIVE')
            : tr('VEILLE / READY', 'STANDBY')}
        </span>
      </div>

      {/* Broadcast Status + Gatekeeper Code */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="p-3 rounded-xl bg-[var(--ash-surface-variant)]/40 border border-[var(--ash-outline)]/30">
          <div className="text-[10px] uppercase font-bold text-[var(--ash-text-secondary)]">
            {tr('Dernier Signal Broadcast', 'Last Broadcast Signal')}
          </div>
          <div className="text-xs font-mono text-[var(--ash-text-primary)] mt-1 break-all">
            {ia22SessionStatus.lastBroadcastMessage}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-2">
          <div>
            <div className="text-[10px] uppercase font-bold text-amber-300">
              Gatekeeper PIN (Logic Cover)
            </div>
            <div className="text-lg font-mono font-extrabold tracking-widest text-white">
              979V11
            </div>
          </div>
          <button
            type="button"
            onClick={() => copyText('979V11', 'Code Gatekeeper 979V11')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-xs font-bold"
          >
            <Copy className="w-3.5 h-3.5" />
            {tr('Copier', 'Copy')}
          </button>
        </div>
      </div>

      {/* Cloudflare Tunnel Card */}
      <div className="p-3.5 rounded-xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface-variant)]/25 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Wifi
              className={`w-4 h-4 ${
                ia22SessionStatus.isTunnelActive ? 'text-emerald-400' : 'text-amber-400'
              }`}
            />
            <span className="text-xs font-bold text-[var(--ash-text-primary)]">
              Tunnel Cloudflare (Ghost)
            </span>
          </div>
          <span className="text-[11px] font-mono text-[var(--ash-text-secondary)]">
            {ia22SessionStatus.tunnelStatus}
          </span>
        </div>

        {showUrlEdit ? (
          <div className="flex gap-2">
            <input
              type="text"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--ash-surface)] border border-[var(--ash-outline)] text-xs font-mono text-[var(--ash-text-primary)]"
            />
            <button
              type="button"
              onClick={() => {
                setIa22TunnelUrl(urlDraft);
                setShowUrlEdit(false);
                showToast(tr('URL tunnel mise à jour', 'Tunnel URL updated'), 'success');
              }}
              className="px-3 py-1.5 rounded-lg bg-[var(--ash-primary)] text-slate-950 text-xs font-bold inline-flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" /> OK
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 text-xs font-mono text-cyan-300 bg-slate-950/50 px-3 py-2 rounded-lg">
            <span className="truncate">{ia22SessionStatus.tunnelUrl}</span>
            <button
              type="button"
              onClick={() => {
                setUrlDraft(ia22SessionStatus.tunnelUrl);
                setShowUrlEdit(true);
              }}
              className="text-slate-400 hover:text-white shrink-0"
              title={tr('Modifier URL', 'Edit URL')}
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handlePing()}
            disabled={isPinging}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-bold hover:bg-cyan-500/30 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isPinging ? 'animate-spin' : ''}`} />
            {tr('Ping Tunnel', 'Ping Tunnel')}
          </button>

          <a
            href={`${ia22SessionStatus.tunnelUrl}/logic_cover.html`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-bold hover:bg-indigo-500/30"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Logic Cover (979V11)
          </a>

          <a
            href={`${ia22SessionStatus.tunnelUrl}/index_usb.html`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold hover:bg-emerald-500/30"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            USB Live (Montréal)
          </a>
        </div>
      </div>

      {/* Host Local Proxy & USB 8081 Controls */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={triggerIa22AdbBroadcast}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold hover:opacity-90"
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          {tr('Activer Broadcast ADB S24', 'Trigger S24 ADB Broadcast')}
        </button>

        <button
          type="button"
          onClick={() => setShowBatModal(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--ash-outline)]/60 text-[var(--ash-text-primary)] text-xs font-bold hover:bg-white/5"
        >
          <Terminal className="w-3.5 h-3.5 text-cyan-400" />
          {tr('Script Windows (.BAT) & USB 8081', 'Windows (.BAT) & USB 8081')}
        </button>

        <button
          type="button"
          onClick={() => setShowDirectPanel((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border ${
            showDirectPanel
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              : 'border-[var(--ash-outline)]/60 text-[var(--ash-text-primary)] hover:bg-white/5'
          }`}
        >
          <Unlock className="w-3.5 h-3.5 text-emerald-400" />
          {tr('Mode Direct (Caméra / Flux / Embed)', 'Direct Mode (Camera / Stream / Embed)')}
        </button>

        <button
          type="button"
          onClick={wipeIa22SessionTraces}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/15 text-red-300 border border-red-500/30 text-xs font-bold hover:bg-red-500/25"
        >
          <Trash2 className="w-3.5 h-3.5" />
          {tr('Effacer Traces', 'Wipe Traces')}
        </button>
      </div>

      {showDirectPanel && (
        <div className="pt-2 border-t border-[var(--ash-outline)]/30">
          <Ia22DirectMediaPanel />
        </div>
      )}

      {showBatModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[var(--ash-surface)] border border-[var(--ash-outline)]/50 rounded-2xl max-w-xl w-full p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-[var(--ash-text-primary)]">
                IA22 Windows Batch Bridge (adb reverse tcp:8081)
              </h4>
              <button
                type="button"
                onClick={() => setShowBatModal(false)}
                className="text-xs px-2.5 py-1 rounded-lg bg-white/10 text-[var(--ash-text-primary)]"
              >
                {tr('Fermer', 'Close')}
              </button>
            </div>
            <pre className="p-3 rounded-xl bg-slate-950 text-cyan-300 text-[11px] font-mono overflow-x-auto max-h-72">
              {IA22_WINDOWS_BATCH_SCRIPT}
            </pre>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => copyText(IA22_WINDOWS_BATCH_SCRIPT, 'Script .BAT')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-bold"
              >
                <Copy className="w-3.5 h-3.5" />
                {tr('Copier Script .BAT', 'Copy .BAT Script')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
