import React, { useState } from 'react';
import { ShieldCheck, ChevronDown, ChevronUp, FileCheck2, Check } from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';

export const NetsecureProLicenseCard: React.FC = () => {
  const { tr } = useAudioSync();
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-2xl border border-[#1E40AF]/40 bg-gradient-to-br from-[#0F172A] via-[#172554]/60 to-[#0F172A] p-4 text-slate-100 shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-cyan-300" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-extrabold tracking-wide text-white">
                NETSECUREPRO.CA
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-600/30 text-blue-200 border border-blue-400/30">
                🇫🇷 VERSION FR &amp; EU
              </span>
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5">
              {tr(
                'Licence Souveraine RGPD • EU AI Act • Audio & Cloud Sync',
                'GDPR Sovereign License • EU AI Act • Audio & Cloud Sync'
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-cyan-200"
        >
          {expanded ? tr('Masquer', 'Hide') : tr('Certificat', 'Certificate')}
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-[10px]">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold">
          <Check className="w-3 h-3" /> RGPD Art. 32
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-semibold">
          <FileCheck2 className="w-3 h-3" /> EU AI Act Compliant
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-semibold">
          Z-CORE v2.4 • Gatekeeper 979V11
        </span>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-white/10 space-y-2 text-[11px] font-mono text-slate-300">
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">{tr('Titulaire :', 'Licensee:')}</span>
            <span className="text-white font-bold">M.I. ZOUBIROU // NETSECUREPRO.CA</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">{tr('Package ID :', 'Package ID:')}</span>
            <span className="text-cyan-300">com.aistudio.audiosynchub.dbcdca</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">SHA-256 :</span>
            <span className="text-emerald-300 truncate">
              8f9e4c21a7d5b03e6f14a89d2c7712e4b019c979v11
            </span>
          </div>
          <p className="font-sans text-[11px] text-slate-300 leading-relaxed pt-1">
            {tr(
              "Les traitements audio locaux (WebRTC/PCM) et les transferts rclone restent sous contrôle exclusif de l'opérateur. Aucune clé secrète n'est exposée côté client.",
              'Local audio processing (WebRTC/PCM) and rclone transfers remain under strict operator control. No secret keys are exposed client-side.'
            )}
          </p>
        </div>
      )}
    </div>
  );
};
