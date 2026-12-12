import React from 'react';
import { X, Store, Copy, Share2, Star, ExternalLink, ShieldCheck } from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';

interface PlayStoreListingDialogProps {
  open: boolean;
  onClose: () => void;
}

const PACKAGE_ID = 'com.aistudio.audiosynchub.dbcdca';
const PLAY_URL = `https://play.google.com/store/apps/details?id=${PACKAGE_ID}`;

export const PlayStoreListingDialog: React.FC<PlayStoreListingDialogProps> = ({
  open,
  onClose,
}) => {
  const { showToast, tr } = useAudioSync();

  if (!open) return null;

  const listingText = [
    'Audio Sync Hub — Z-CORE Voice & Google Drive Sync Infrastructure',
    `Package ID: ${PACKAGE_ID}`,
    `Play Store URL: ${PLAY_URL}`,
    'Features: WebRTC 44.1kHz PCM Voice Recorder, VAD Silence Auto-Pause, Rclone & Google Drive Sync, Recharts 30d Analytics, Google Contacts CSV Engine, Termux Macros & IA22 S24 Node, Gemini Audio AI.',
  ].join('\n');

  const handleCopy = () => {
    void navigator.clipboard.writeText(listingText);
    showToast(tr('Fiche Play Store copiée', 'Play Store listing copied'), 'success');
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Audio Sync Hub',
          text: listingText,
          url: PLAY_URL,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    handleCopy();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[var(--ash-surface)] border border-[var(--ash-outline)]/50 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <Store className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-[var(--ash-text-primary)]">
                Google Play Store — Audio Sync Hub
              </h3>
              <p className="text-[11px] font-mono text-cyan-400">{PACKAGE_ID}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/35 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[var(--ash-text-primary)]">
              Version 1.0 • Release Candidate
            </span>
            <span className="inline-flex items-center gap-1 text-amber-400 font-bold">
              <Star className="w-3.5 h-3.5 fill-amber-400" /> 5.0 (Z-CORE)
            </span>
          </div>
          <p className="text-[var(--ash-text-secondary)] leading-relaxed">
            {tr(
              "Application professionnelle d'enregistrement vocal, synchronisation Google Drive / rclone, analytique Recharts, macros Termux & IA22 S24 et transcription IA Gemini.",
              'Professional voice recording, Google Drive / rclone synchronization, Recharts telemetry, Termux & IA22 S24 macros, and Gemini AI transcription.'
            )}
          </p>
          <div className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold text-[11px]">
            <ShieldCheck className="w-4 h-4" />
            Signed Build • NETSECUREPRO.CA
          </div>
        </div>

        <div className="flex flex-wrap gap-2 justify-end">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--ash-outline)]/50 text-xs font-bold"
          >
            <Copy className="w-3.5 h-3.5" />
            {tr('Copier Fiche', 'Copy Listing')}
          </button>
          <button
            type="button"
            onClick={() => void handleShare()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-bold"
          >
            <Share2 className="w-3.5 h-3.5" />
            {tr('Partager', 'Share')}
          </button>
          <a
            href={PLAY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Google Play
          </a>
        </div>
      </div>
    </div>
  );
};
