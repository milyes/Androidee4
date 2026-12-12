import React, { useState } from 'react';
import {
  X,
  Smartphone,
  Cpu,
  History,
  Copy,
  FileCode2,
  CheckCircle2,
} from 'lucide-react';
import {
  GALAXY_S22_IDENTIFIERS,
  GALAXY_S22_HARDWARE,
  GALAXY_S22_NETWORK,
  GALAXY_S22_SECURITY,
  INJECTED_MOBILE_DEVICES,
  PLAY_CONFIG_SYNC_HISTORY,
  GALAXY_S22_CLIPBOARD_DUMP,
  DeviceConfigRow,
} from '../data/deviceConfigData';
import { useAudioSync } from '../context/AudioSyncContext';

interface DeviceConfigurationDataDialogProps {
  open: boolean;
  onClose: () => void;
}

export const DeviceConfigurationDataDialog: React.FC<DeviceConfigurationDataDialogProps> = ({
  open,
  onClose,
}) => {
  const { showToast, isFr, tr } = useAudioSync();
  const [activeTab, setActiveTab] = useState<'SPECS' | 'INJECTED' | 'HTML_VIEW' | 'HISTORY'>(
    'SPECS'
  );

  if (!open) return null;

  const copyText = (text: string, label: string) => {
    void navigator.clipboard.writeText(text);
    showToast(tr(`${label} copié`, `${label} copied`), 'success');
  };

  const renderSection = (title: string, rows: DeviceConfigRow[]) => (
    <div className="space-y-2">
      <div className="text-[11px] font-extrabold uppercase tracking-wider text-cyan-400">
        {title}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {rows.map((row) => (
          <div
            key={row.labelEn}
            className="p-3 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/30 flex items-start justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase text-[var(--ash-text-secondary)]">
                {isFr ? row.labelFr : row.labelEn}
              </div>
              <div className="text-xs font-mono text-[var(--ash-text-primary)] mt-1 break-all">
                {row.value}
              </div>
            </div>
            {row.copyLabel && (
              <button
                type="button"
                onClick={() => copyText(row.value, row.copyLabel || row.labelEn)}
                className="p-1 rounded hover:bg-white/10 text-cyan-300 shrink-0"
                title={tr('Copier', 'Copy')}
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[var(--ash-surface)] border border-[var(--ash-outline)]/50 rounded-2xl max-w-3xl w-full p-5 space-y-4 shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center">
              <Smartphone className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-[var(--ash-text-primary)]">
                Device-3867290799904350142 &amp; Google Play History
              </h3>
              <p className="text-[11px] font-mono text-[var(--ash-text-secondary)]">
                SM-S901W • Galaxy S22 (r0q) • Android 13 / SDK 33
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => copyText(GALAXY_S22_CLIPBOARD_DUMP, 'Configuration Galaxy S22')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-bold"
            >
              <Copy className="w-3.5 h-3.5" />
              {tr('Tout Copier', 'Copy All')}
            </button>
            <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 4 Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--ash-outline)]/30 pb-2">
          {(
            [
              ['SPECS', 'Hardware Spec', Cpu],
              ['INJECTED', 'Injected (3)', Smartphone],
              ['HTML_VIEW', 'Google HTML Archive', FileCode2],
              ['HISTORY', 'Sync History (11)', History],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                activeTab === id
                  ? 'bg-[var(--ash-primary)] text-slate-950'
                  : 'text-[var(--ash-text-secondary)] hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {activeTab === 'SPECS' && (
            <div className="space-y-4">
              {renderSection(tr('Identifiants Appareil', 'Device Identifiers'), GALAXY_S22_IDENTIFIERS)}
              {renderSection(tr('Matériel & Graphismes', 'Hardware & Graphics'), GALAXY_S22_HARDWARE)}
              {renderSection(tr('Réseau & Téléphonie', 'Network & Telephony'), GALAXY_S22_NETWORK)}
              {renderSection(tr('Audio, Sécurité & Knox', 'Audio, Security & Knox'), GALAXY_S22_SECURITY)}
            </div>
          )}

          {activeTab === 'INJECTED' && (
            <div className="space-y-3">
              {INJECTED_MOBILE_DEVICES.map((dev) => (
                <div
                  key={dev.id}
                  className="p-4 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/35 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-[var(--ash-text-primary)]">
                      {dev.title}
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                      style={{ backgroundColor: dev.accentColor }}
                    >
                      {dev.locale}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs font-mono text-[var(--ash-text-secondary)]">
                    <div>Type: {dev.deviceType}</div>
                    <div>Device ID: {dev.deviceId}</div>
                    <div>AdID: {dev.adId}</div>
                    {dev.notificationTokens && (
                      <div className="text-cyan-300">Tokens: {dev.notificationTokens}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'HTML_VIEW' && (
            <div className="rounded-xl border border-[var(--ash-outline)]/40 bg-slate-950 p-4 space-y-3">
              <div className="border-b border-slate-800 pb-2">
                <div className="text-xs font-bold text-cyan-400 uppercase">
                  Google Takeout — Mobile Devices Structured Archive
                </div>
                <div className="text-[11px] text-slate-400 font-mono">
                  Account: 1976ilies@gmail.com • Format: Structured DOM View (XSS-safe)
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono text-slate-200 border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2 pr-3">Device Type</th>
                      <th className="py-2 pr-3">Device ID</th>
                      <th className="py-2 pr-3">Ad ID</th>
                      <th className="py-2">Locale</th>
                    </tr>
                  </thead>
                  <tbody>
                    {INJECTED_MOBILE_DEVICES.map((d) => (
                      <tr key={d.id} className="border-b border-slate-900">
                        <td className="py-2 pr-3 text-cyan-300">{d.deviceType}</td>
                        <td className="py-2 pr-3">{d.deviceId}</td>
                        <td className="py-2 pr-3">{d.adId}</td>
                        <td className="py-2 text-emerald-400">{d.locale}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'HISTORY' && (
            <div className="space-y-2">
              {PLAY_CONFIG_SYNC_HISTORY.map((row) => (
                <div
                  key={`${row.date}-${row.gmsVer}`}
                  className="p-3 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/30 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-xs font-mono font-bold text-[var(--ash-text-primary)] truncate">
                        {row.date}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-[var(--ash-text-secondary)] mt-0.5 pl-6">
                      Radio: {row.radio} • GMS: {row.gmsVer}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 bg-emerald-500/15 text-emerald-400">
                    {row.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
