import React from 'react';
import { X, Palette, Moon, Sun, Monitor, Globe } from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { AppThemeMode } from '../types/models';

interface ThemePickerDialogProps {
  open: boolean;
  onClose: () => void;
}

export const ThemePickerDialog: React.FC<ThemePickerDialogProps> = ({ open, onClose }) => {
  const {
    appThemeMode,
    setAppThemeMode,
    isDynamicColorEnabled,
    setDynamicColorEnabled,
    language,
    setLanguage,
    tr,
  } = useAudioSync();

  if (!open) return null;

  const modes: Array<{ id: AppThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'DARK', label: tr('Mode Sombre (Z-CORE)', 'Dark Mode (Z-CORE)'), icon: Moon },
    { id: 'LIGHT', label: tr('Mode Clair', 'Light Mode'), icon: Sun },
    { id: 'SYSTEM', label: tr('Système Auto', 'System Auto'), icon: Monitor },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[var(--ash-surface)] border border-[var(--ash-outline)]/50 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-[var(--ash-primary)]" />
            <h3 className="font-extrabold text-base text-[var(--ash-text-primary)]">
              {tr('Apparence & Langue', 'Appearance & Language')}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Language Section */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ash-text-secondary)]">
            <Globe className="w-3.5 h-3.5" />
            {tr('Langue de l’interface', 'Interface Language')}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setLanguage('fr')}
              className={`py-2 px-3 rounded-xl border text-xs font-bold ${
                language === 'fr'
                  ? 'border-[var(--ash-primary)] bg-[var(--ash-primary)]/15 text-[var(--ash-primary)]'
                  : 'border-[var(--ash-outline)]/40 text-[var(--ash-text-secondary)]'
              }`}
            >
              🇫🇷 Français (Défaut)
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`py-2 px-3 rounded-xl border text-xs font-bold ${
                language === 'en'
                  ? 'border-[var(--ash-primary)] bg-[var(--ash-primary)]/15 text-[var(--ash-primary)]'
                  : 'border-[var(--ash-outline)]/40 text-[var(--ash-text-secondary)]'
              }`}
            >
              🇺🇸 English
            </button>
          </div>
        </div>

        {/* Theme Mode */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-[var(--ash-text-secondary)]">
            {tr('Thème Visuel', 'Visual Theme')}
          </div>
          <div className="space-y-2">
            {modes.map((m) => {
              const Icon = m.icon;
              const selected = appThemeMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setAppThemeMode(m.id)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl border text-xs font-bold transition-colors ${
                    selected
                      ? 'border-[var(--ash-primary)] bg-[var(--ash-primary)]/15 text-[var(--ash-primary)]'
                      : 'border-[var(--ash-outline)]/40 text-[var(--ash-text-primary)] hover:bg-white/5'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon className="w-4 h-4" />
                    {m.label}
                  </span>
                  {selected && <span>✓</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Color Toggle */}
        <label className="flex items-center justify-between p-3 rounded-xl border border-[var(--ash-outline)]/40 cursor-pointer">
          <div>
            <div className="text-xs font-bold text-[var(--ash-text-primary)]">
              {tr('Couleurs Dynamiques Material You', 'Material You Dynamic Color')}
            </div>
            <div className="text-[11px] text-[var(--ash-text-secondary)]">
              {tr('Accentuation adaptative du système', 'System adaptive accentuation')}
            </div>
          </div>
          <input
            type="checkbox"
            checked={isDynamicColorEnabled}
            onChange={(e) => setDynamicColorEnabled(e.target.checked)}
            className="w-4 h-4 accent-[var(--ash-primary)]"
          />
        </label>
      </div>
    </div>
  );
};
