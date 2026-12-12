import React from 'react';
import { X, Zap, Cpu, Smartphone, CheckCircle2 } from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { RealDeviceParameters } from '../types/models';

interface RealModeSettingsDialogProps {
  open: boolean;
  onClose: () => void;
  onOpenDeviceConfig: () => void;
}

const PARAM_DEFS: Array<{
  key: keyof RealDeviceParameters;
  titleFr: string;
  titleEn: string;
  descFr: string;
  descEn: string;
}> = [
  {
    key: 'realHardwareDac',
    titleFr: 'DAC Matériel 44.1 kHz Lossless',
    titleEn: 'Hardware DAC 44.1 kHz Lossless',
    descFr: 'Capture PCM haute fidélité sans compression destructive.',
    descEn: 'High-fidelity PCM capture without lossy compression.',
  },
  {
    key: 'realMicrophoneDirect',
    titleFr: 'Accès Direct Microphone Matériel',
    titleEn: 'Direct Hardware Microphone Access',
    descFr: 'Flux WebRTC MediaRecorder / AnalyserNode en temps réel.',
    descEn: 'Real-time WebRTC MediaRecorder / AnalyserNode stream.',
  },
  {
    key: 'realSilenceVAD',
    titleFr: 'Détection Automatique de Silence (VAD)',
    titleEn: 'Voice Activity & Silence Detection (VAD)',
    descFr: 'Mise en pause après 5s de silence et reprise vocale automatique.',
    descEn: 'Auto-pauses after 5s of silence and resumes on voice.',
  },
  {
    key: 'realRcloneExecution',
    titleFr: 'Transmission Réelle Rclone (Dry-Run OFF)',
    titleEn: 'Live Rclone Execution (Dry-Run OFF)',
    descFr: 'Exécute les transferts cloud réels sans mode simulation à blanc.',
    descEn: 'Executes actual cloud uploads with dry-run disabled.',
  },
  {
    key: 'realGoogleAuthOAuth',
    titleFr: 'Session Google Drive OAuth2 Active',
    titleEn: 'Active Google Drive OAuth2 Session',
    descFr: 'Maintient le jeton OAuth2 actif pour 1976ilies@gmail.com.',
    descEn: 'Keeps active OAuth2 token bound to 1976ilies@gmail.com.',
  },
  {
    key: 'realAutoCloudSync',
    titleFr: 'Auto-Sync Immédiate fin de capture',
    titleEn: 'Instant Auto-Sync After Recording',
    descFr: 'Envoie automatiquement chaque nouvel audio vers gdrive:/Z-CORE/Captures/.',
    descEn: 'Automatically pushes every new audio capture to Drive.',
  },
  {
    key: 'realTermuxSocket',
    titleFr: 'Bridge Commandes Termux & ADB',
    titleEn: 'Termux & ADB Command Bridge',
    descFr: 'Autorise le dispatch des macros bash et signaux ADB S24.',
    descEn: 'Enables bash macro dispatch and S24 ADB broadcast signals.',
  },
  {
    key: 'realExponentialRetry',
    titleFr: 'Reprise Exponentielle sur Coupure',
    titleEn: 'Exponential Retry on Drop',
    descFr: 'Réessaye jusqu’à 5 fois en cas de latence tunnel/réseau.',
    descEn: 'Retries up to 5 times upon transient network drops.',
  },
  {
    key: 'realStorageAccess',
    titleFr: 'Accès Stockage Persistant IndexedDB',
    titleEn: 'Persistent IndexedDB Storage Access',
    descFr: 'Sauvegarde durable des blobs audio et index local.',
    descEn: 'Durable local persistence for audio blobs and index.',
  },
];

export const RealModeSettingsDialog: React.FC<RealModeSettingsDialogProps> = ({
  open,
  onClose,
  onOpenDeviceConfig,
}) => {
  const {
    realDeviceParameters,
    isRealDeviceModeGlobal,
    activateAllRealModeParameters,
    toggleRealParameter,
    isFr,
    tr,
  } = useAudioSync();

  if (!open) return null;

  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 8 : 8;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : 'Browser Runtime';

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[var(--ash-surface)] border border-[var(--ash-outline)]/50 rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center">
              <Zap className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-[var(--ash-text-primary)]">
                {tr('Paramètres du Mode Réel (Appareil)', 'Real Device Mode Parameters')}
              </h3>
              <p className="text-[11px] text-[var(--ash-text-secondary)]">
                {isRealDeviceModeGlobal
                  ? tr('9/9 modules matériels et cloud actifs', '9/9 hardware & cloud modules active')
                  : tr('Configuration personnalisée active', 'Custom parameter profile active')}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Master Activate Button */}
        <button
          type="button"
          onClick={activateAllRealModeParameters}
          className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg hover:opacity-95"
        >
          <Zap className="w-4 h-4" />
          {tr('⚡ ACTIVER TOUS LES PARAMÈTRES RÉELS (9/9)', '⚡ ACTIVATE ALL REAL SETTINGS (9/9)')}
        </button>

        {/* Browser / Device Telemetry Strip */}
        <div className="p-3 rounded-xl bg-slate-950/50 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2 text-cyan-300 font-mono">
            <Cpu className="w-4 h-4" />
            <span>
              Runtime: {cores} vCPU • Target Node: SM-S901W / S24
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenDeviceConfig();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-bold hover:bg-cyan-500/25"
          >
            <Smartphone className="w-3.5 h-3.5" />
            {tr('Specs Galaxy S22', 'Galaxy S22 Specs')}
          </button>
          <div className="w-full text-[10px] font-mono text-slate-400 truncate">{ua}</div>
        </div>

        {/* 9 Parameter Toggles */}
        <div className="space-y-2">
          {PARAM_DEFS.map((p) => {
            const enabled = realDeviceParameters[p.key];
            return (
              <label
                key={p.key}
                className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                  enabled
                    ? 'border-emerald-500/35 bg-emerald-500/10'
                    : 'border-[var(--ash-outline)]/30 bg-[var(--ash-surface-variant)]/30'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ash-text-primary)]">
                    {enabled && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                    <span>{isFr ? p.titleFr : p.titleEn}</span>
                  </div>
                  <p className="text-[11px] text-[var(--ash-text-secondary)] mt-0.5">
                    {isFr ? p.descFr : p.descEn}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => toggleRealParameter(p.key, e.target.checked)}
                  className="w-4 h-4 accent-emerald-400 shrink-0"
                />
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
};
