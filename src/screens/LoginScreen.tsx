import React, { useState } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  Mail,
  CheckCircle2,
  LogOut,
  Cpu,
  Smartphone,
  X,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { NetsecureProLicenseCard } from '../components/NetsecureProLicenseCard';

export const LoginScreen: React.FC<{ onOpenDeviceConfig: () => void }> = ({
  onOpenDeviceConfig,
}) => {
  const {
    tr,
    setCurrentTab,
    userGoogleEmail,
    googleAccountDisplayName,
    isGoogleAccountConnected,
    updateGoogleAccount,
    disconnectGoogleAccount,
  } = useAudioSync();

  const [showManualModal, setShowManualModal] = useState(false);
  const [emailDraft, setEmailDraft] = useState(userGoogleEmail);
  const [nameDraft, setNameDraft] = useState(googleAccountDisplayName);

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    updateGoogleAccount(emailDraft, nameDraft);
    setShowManualModal(false);
  };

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
        <span className="text-[11px] font-mono text-emerald-400">OAuth2 Credential Manager</span>
      </div>

      {/* Primary Google Account Card */}
      <div className="rounded-2xl border border-[var(--ash-primary)]/40 bg-[var(--ash-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center text-slate-950 font-extrabold text-lg">
              {(googleAccountDisplayName || 'I')[0].toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-extrabold text-base text-[var(--ash-text-primary)]">
                  {googleAccountDisplayName}
                </h2>
                {isGoogleAccountConnected && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                )}
              </div>
              <p className="text-xs font-mono text-cyan-300">{userGoogleEmail}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setEmailDraft(userGoogleEmail);
                setNameDraft(googleAccountDisplayName);
                setShowManualModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-extrabold"
            >
              <Mail className="w-3.5 h-3.5" />
              {tr('Changer Compte', 'Switch Account')}
            </button>

            {isGoogleAccountConnected ? (
              <button
                type="button"
                onClick={disconnectGoogleAccount}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/15 text-red-300 border border-red-500/30 text-xs font-bold"
              >
                <LogOut className="w-3.5 h-3.5" />
                {tr('Déconnecter', 'Disconnect')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => updateGoogleAccount('1976ilies@gmail.com', '1976ilies')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold"
              >
                {tr('Reconnecter 1976ilies@gmail.com', 'Reconnect 1976ilies@gmail.com')}
              </button>
            )}
          </div>
        </div>

        {/* Preset Accounts */}
        <div className="p-3 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/30 space-y-2">
          <div className="text-[10px] font-bold uppercase text-[var(--ash-text-secondary)]">
            {tr('Comptes Appareil Détectés (Credential Manager)', 'Detected Device Accounts')}
          </div>
          <button
            type="button"
            onClick={() => updateGoogleAccount('1976ilies@gmail.com', '1976ilies')}
            className="w-full flex items-center justify-between p-2.5 rounded-lg bg-[var(--ash-surface)] border border-emerald-500/30 text-xs"
          >
            <span className="font-mono font-bold text-emerald-300">1976ilies@gmail.com</span>
            <span className="text-[10px] font-bold text-emerald-400">PRIMARY DRIVE SYNC</span>
          </button>
        </div>
      </div>

      {/* OAuth2 GDPR & Device Diagnostics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
            <ShieldCheck className="w-4 h-4" />
            OAuth2 &amp; RGPD Privacy
          </div>
          <p className="text-xs text-[var(--ash-text-secondary)] leading-relaxed">
            {tr(
              "Scope minimal drive.file utilisé pour la synchronisation audio vers gdrive:/Z-CORE/Captures/. Les tokens et clés serveur ne quittent jamais l'infrastructure sécurisée.",
              'Minimal drive.file scope used for syncing audio to gdrive:/Z-CORE/Captures/. Server keys never leave the secure backend.'
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 space-y-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
              <Cpu className="w-4 h-4" />
              {tr('Diagnostics Matériel & Appareil', 'Device & Hardware Diagnostics')}
            </div>
            <p className="text-xs text-[var(--ash-text-secondary)] mt-1">
              Target Node: Samsung Galaxy S22 (SM-S901W) • Android 14 / Web Runtime
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenDeviceConfig}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-xs font-bold"
          >
            <Smartphone className="w-3.5 h-3.5" />
            {tr('Ouvrir Device Configuration Data', 'Open Device Configuration Data')}
          </button>
        </div>
      </div>

      <NetsecureProLicenseCard />

      {/* Manual Email Modal */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveManual}
            className="bg-[var(--ash-surface)] border border-[var(--ash-outline)]/50 rounded-2xl max-w-md w-full p-5 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[var(--ash-text-primary)]">
                {tr('Associer un compte Google', 'Link Google Account')}
              </h3>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              placeholder={tr("Nom d'affichage", 'Display Name')}
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs"
            />
            <input
              type="email"
              placeholder="1976ilies@gmail.com"
              value={emailDraft}
              onChange={(e) => setEmailDraft(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs font-mono"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="px-3.5 py-2 rounded-xl border border-[var(--ash-outline)]/50 text-xs font-semibold"
              >
                {tr('Annuler', 'Cancel')}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-extrabold"
              >
                {tr('Valider', 'Save')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
