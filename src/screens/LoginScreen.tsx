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
  RefreshCw,
  AlertTriangle,
  ExternalLink,
  KeyRound,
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
    oauthSession,
    isConnectingGoogle,
    driveError,
    connectGoogleOAuthPopup,
    refreshGoogleSession,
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
        <span
          className={`text-[11px] font-mono font-bold ${
            oauthSession.connected ? 'text-emerald-400' : 'text-amber-400'
          }`}
        >
          {oauthSession.connected
            ? tr('OAuth 2.0 Google Actif', 'Google OAuth 2.0 Active')
            : tr('OAuth 2.0 Non Connecté', 'Google OAuth 2.0 Disconnected')}
        </span>
      </div>

      {/* Primary Google Account Card */}
      <div className="rounded-2xl border border-[var(--ash-primary)]/40 bg-[var(--ash-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {oauthSession.picture ? (
              <img
                src={oauthSession.picture}
                alt={googleAccountDisplayName}
                className="w-12 h-12 rounded-full border border-emerald-400/50 object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center text-slate-950 font-extrabold text-lg">
                {(googleAccountDisplayName || 'I')[0].toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-extrabold text-base text-[var(--ash-text-primary)]">
                  {oauthSession.name || googleAccountDisplayName}
                </h2>
                {isGoogleAccountConnected ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-400 border border-emerald-500/35">
                    <CheckCircle2 className="w-3 h-3" />
                    {tr('OAuth2 Vérifié', 'OAuth2 Verified')}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/15 text-amber-300 border border-amber-500/35">
                    <AlertTriangle className="w-3 h-3" />
                    {tr('Hors ligne', 'Not signed in')}
                  </span>
                )}
              </div>
              <p className="text-xs font-mono text-cyan-300">
                {oauthSession.email || userGoogleEmail}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isConnectingGoogle}
              onClick={() => void connectGoogleOAuthPopup(userGoogleEmail)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 text-xs font-extrabold shadow disabled:opacity-60"
            >
              {isConnectingGoogle ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <KeyRound className="w-3.5 h-3.5" />
              )}
              {oauthSession.connected
                ? tr('Changer / Reconnecter Google', 'Switch / Reconnect Google')
                : tr('Connecter Google (OAuth 2.0)', 'Connect Google (OAuth 2.0)')}
            </button>

            <button
              type="button"
              onClick={() => {
                setEmailDraft(userGoogleEmail);
                setNameDraft(googleAccountDisplayName);
                setShowManualModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/50 text-xs font-bold"
            >
              <Mail className="w-3.5 h-3.5" />
              {tr('Indice Email', 'Email Hint')}
            </button>

            {isGoogleAccountConnected && (
              <button
                type="button"
                onClick={() => void disconnectGoogleAccount()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/15 text-red-300 border border-red-500/30 text-xs font-bold"
              >
                <LogOut className="w-3.5 h-3.5" />
                {tr('Déconnecter', 'Disconnect')}
              </button>
            )}
          </div>
        </div>

        {driveError && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/35 text-xs text-red-300 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{driveError}</span>
          </div>
        )}

        {/* Quick Account Connect Strip */}
        <div className="p-3 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/30 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[10px] font-bold uppercase text-[var(--ash-text-secondary)]">
              {tr('Compte Google Mode Réel (OAuth 2.0)', 'Real Mode Google Account (OAuth 2.0)')}
            </div>
            <button
              type="button"
              onClick={() => void refreshGoogleSession()}
              className="text-[10px] font-bold text-cyan-400 hover:underline inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" />
              {tr('Vérifier session', 'Check session')}
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[var(--ash-surface)] border border-emerald-500/30 text-xs">
            <div className="min-w-0">
              <div className="font-mono font-bold text-emerald-300 truncate">
                {oauthSession.email || '1976ilies@gmail.com'}
              </div>
              <div className="text-[10px] text-[var(--ash-text-secondary)]">
                {oauthSession.connected
                  ? tr(
                      'Jeton OAuth 2.0 actif côté serveur • Google Drive API v3 prêt',
                      'Server-side OAuth 2.0 token active • Google Drive API v3 ready'
                    )
                  : tr(
                      'Cliquez pour ouvrir la fenêtre d’autorisation Google officielle',
                      'Click to open the official Google authorization window'
                    )}
              </div>
            </div>
            <button
              type="button"
              disabled={isConnectingGoogle}
              onClick={() => void connectGoogleOAuthPopup('1976ilies@gmail.com')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold text-[11px] hover:bg-emerald-500/30"
            >
              <ExternalLink className="w-3 h-3" />
              {oauthSession.connected ? tr('Ré-autoriser', 'Re-authorize') : tr('Connecter 1976ilies', 'Connect 1976ilies')}
            </button>
          </div>
        </div>

        {/* Granted Scopes Diagnostics */}
        {oauthSession.connected && oauthSession.scopes.length > 0 && (
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
              <span>{tr('Scopes OAuth2 Accordés', 'Granted OAuth2 Scopes')}</span>
              <span className={oauthSession.hasDriveWriteScope ? 'text-emerald-400' : 'text-cyan-400'}>
                {oauthSession.hasDriveWriteScope
                  ? tr('Drive Lecture + Écriture', 'Drive Read + Write')
                  : tr('Drive Lecture & Métadonnées', 'Drive Read & Metadata')}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {oauthSession.scopes.map((scope) => (
                <span
                  key={scope}
                  className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-[10px] font-mono text-cyan-300"
                >
                  {scope.replace('https://www.googleapis.com/auth/', '')}
                </span>
              ))}
            </div>
          </div>
        )}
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
              "Authentification Google OAuth 2.0 réelle côté serveur (cookies HttpOnly). Les tokens et secrets OAuth ne sont jamais exposés au navigateur.",
              'Real server-side Google OAuth 2.0 authentication (HttpOnly cookies). OAuth tokens and client secrets are never exposed to the browser.'
            )}
          </p>
          <div className="text-[10px] font-mono text-emerald-400">
            Backend OAuth2: {oauthSession.oauthConfigured ? 'CONFIGURED ✓' : 'MISSING CREDENTIALS'}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 space-y-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
              <Cpu className="w-4 h-4" />
              {tr('Diagnostics Matériel & Appareil', 'Device & Hardware Diagnostics')}
            </div>
            <p className="text-xs text-[var(--ash-text-secondary)] mt-1">
              Target Node: Samsung Galaxy S22 (SM-S901W) • Web OAuth2 Runtime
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

      {/* Manual Email Hint Modal */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveManual}
            className="bg-[var(--ash-surface)] border border-[var(--ash-outline)]/50 rounded-2xl max-w-md w-full p-5 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[var(--ash-text-primary)]">
                {tr('Définir le compte Google cible', 'Set Target Google Account')}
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
                {tr('Enregistrer l’indice', 'Save Hint')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
