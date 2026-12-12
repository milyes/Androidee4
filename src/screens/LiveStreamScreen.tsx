import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  Tv,
  Maximize2,
  Minimize2,
  RefreshCw,
  Plus,
  ExternalLink,
  AlertTriangle,
  Copy,
  X,
  Unlock,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';
import { STREAM_CHANNEL_PRESETS } from '../data/seedData';
import { Ia22DirectMediaPanel } from '../components/Ia22DirectMediaPanel';

export const LiveStreamScreen: React.FC = () => {
  const {
    tr,
    currentStreamUrl,
    currentStreamTitle,
    setStream,
    showToast,
  } = useAudioSync();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [viewMode, setViewMode] = useState<'HLS' | 'IA22_DIRECT'>('HLS');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [useWebEmbed, setUseWebEmbed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customUrl, setCustomUrl] = useState('');
  const [customTitle, setCustomTitle] = useState('');

  const isHtmlPortal =
    currentStreamUrl.endsWith('.html') ||
    currentStreamUrl.endsWith('/') ||
    currentStreamUrl.includes('trycloudflare.com');

  useEffect(() => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (useWebEmbed || isHtmlPortal) {
      setIsLoading(false);
      setPlaybackError(null);
      return;
    }

    const video = videoRef.current;
    if (!video || !currentStreamUrl) return;

    setIsLoading(true);
    setPlaybackError(null);

    if (currentStreamUrl.includes('.m3u8')) {
      if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
        });
        hlsRef.current = hls;
        hls.loadSource(currentStreamUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          setIsLoading(false);
          void video.play().catch(() => {});
        });
        hls.on(Hls.Events.ERROR, (_, data) => {
          if (data.fatal) {
            setIsLoading(false);
            setPlaybackError(
              tr(
                `Flux HLS inaccessible ou bloqué par CORS (${data.details})`,
                `HLS stream unreachable or CORS-blocked (${data.details})`
              )
            );
          }
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = currentStreamUrl;
        video.onloadedmetadata = () => {
          setIsLoading(false);
          void video.play().catch(() => {});
        };
        video.onerror = () => {
          setIsLoading(false);
          setPlaybackError(tr('Erreur de lecture native HLS', 'Native HLS playback error'));
        };
      } else {
        setIsLoading(false);
        setPlaybackError(tr('HLS non supporté par ce navigateur', 'HLS unsupported in browser'));
      }
    } else {
      video.src = currentStreamUrl;
      video.onloadeddata = () => {
        setIsLoading(false);
        void video.play().catch(() => {});
      };
      video.onerror = () => {
        setIsLoading(false);
        setPlaybackError(tr('Impossible de charger le flux vidéo', 'Failed to load video stream'));
      };
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [currentStreamUrl, isHtmlPortal, reloadNonce, tr, useWebEmbed]);

  const handleCopyUrl = () => {
    void navigator.clipboard.writeText(currentStreamUrl);
    showToast(tr('URL du flux copiée', 'Stream URL copied'), 'info');
  };

  return (
    <div className="space-y-5">
      {/* Mode Switcher: HLS Live TV vs IA22 Direct HTML */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setViewMode('HLS')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-colors ${
            viewMode === 'HLS'
              ? 'bg-[var(--ash-primary)] text-slate-950 border-[var(--ash-primary)]'
              : 'bg-[var(--ash-surface)] text-[var(--ash-text-secondary)] border-[var(--ash-outline)]/40'
          }`}
        >
          <Tv className="w-3.5 h-3.5" />
          {tr('Chaînes HLS & Z-CORE TV', 'HLS Channels & Z-CORE TV')}
        </button>
        <button
          type="button"
          onClick={() => setViewMode('IA22_DIRECT')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-colors ${
            viewMode === 'IA22_DIRECT'
              ? 'bg-emerald-500 text-slate-950 border-emerald-500'
              : 'bg-[var(--ash-surface)] text-[var(--ash-text-secondary)] border-[var(--ash-outline)]/40'
          }`}
        >
          <Unlock className="w-3.5 h-3.5" />
          {tr('IA22 — Mode HTML Direct (Sans Mot de Passe)', 'IA22 — Direct HTML Mode (No Password)')}
        </button>
      </div>

      {viewMode === 'IA22_DIRECT' ? (
        <Ia22DirectMediaPanel />
      ) : (
        <>
      {/* Header Bar */}
      <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center shrink-0">
            <Tv className="w-5 h-5 text-red-400" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-extrabold text-sm sm:text-base text-[var(--ash-text-primary)] truncate">
                {currentStreamTitle}
              </h2>
              <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[9px] font-extrabold animate-pulse">
                LIVE
              </span>
            </div>
            <p className="text-[11px] font-mono text-[var(--ash-text-secondary)] truncate">
              {currentStreamUrl}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setUseWebEmbed((v) => !v)}
            className="px-3 py-1.5 rounded-xl border border-[var(--ash-outline)]/50 text-xs font-bold"
          >
            {useWebEmbed || isHtmlPortal ? 'Mode HLS' : 'Mode Web/Iframe'}
          </button>
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="p-2 rounded-xl border border-[var(--ash-outline)]/50 hover:bg-white/5"
            title={tr('Recharger', 'Reload')}
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleCopyUrl}
            className="p-2 rounded-xl border border-[var(--ash-outline)]/50 hover:bg-white/5"
            title={tr('Copier URL', 'Copy URL')}
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            className="p-2 rounded-xl border border-[var(--ash-outline)]/50 hover:bg-white/5"
            title={tr('Plein écran', 'Fullscreen')}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setShowCustomModal(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-extrabold"
          >
            <Plus className="w-3.5 h-3.5" /> URL
          </button>
        </div>
      </div>

      {/* Player Container */}
      <div
        className={`relative rounded-2xl overflow-hidden border border-[var(--ash-outline)]/50 bg-black ${
          isFullscreen ? 'fixed inset-4 z-50 shadow-2xl' : 'aspect-video w-full'
        }`}
      >
        {isFullscreen && (
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            className="absolute top-3 right-3 z-20 p-2 rounded-xl bg-black/70 text-white hover:bg-black"
          >
            <Minimize2 className="w-5 h-5" />
          </button>
        )}

        {useWebEmbed || isHtmlPortal ? (
          <div className="w-full h-full flex flex-col bg-slate-950">
            <div className="px-3 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs">
              <span className="font-mono text-cyan-300 truncate">{currentStreamUrl}</span>
              <a
                href={currentStreamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-emerald-400 font-bold shrink-0 ml-2"
              >
                <ExternalLink className="w-3.5 h-3.5" /> {tr('Ouvrir onglet', 'Open tab')}
              </a>
            </div>
            <iframe
              key={`${currentStreamUrl}-${reloadNonce}`}
              src={currentStreamUrl}
              title={currentStreamTitle}
              className="flex-1 w-full bg-white"
            />
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              controls
              playsInline
              className="w-full h-full object-contain bg-black"
            />
            {isLoading && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  {tr('Connexion au flux HLS...', 'Connecting to HLS stream...')}
                </div>
              </div>
            )}
            {playbackError && (
              <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center space-y-3">
                <AlertTriangle className="w-9 h-9 text-amber-400" />
                <p className="text-xs font-bold text-amber-200 max-w-md">{playbackError}</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  <button
                    type="button"
                    onClick={() =>
                      setStream(
                        STREAM_CHANNEL_PRESETS[0].streamUrl,
                        STREAM_CHANNEL_PRESETS[0].title
                      )
                    }
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold"
                  >
                    Mux Live HLS Test
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setStream(
                        STREAM_CHANNEL_PRESETS[1].streamUrl,
                        STREAM_CHANNEL_PRESETS[1].title
                      )
                    }
                    className="px-3.5 py-2 rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-bold"
                  >
                    Z-CORE Logic Cover
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* 8 Channel Presets */}
      <div className="space-y-2.5">
        <h3 className="font-bold text-sm text-[var(--ash-text-primary)]">
          {tr('Chaînes & Flux Configurés (8)', 'Configured Channels & Streams (8)')}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {STREAM_CHANNEL_PRESETS.map((ch) => {
            const active = currentStreamUrl === ch.streamUrl && currentStreamTitle === ch.title;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setStream(ch.streamUrl, ch.title)}
                className={`p-3.5 rounded-2xl border text-left transition-colors ${
                  active
                    ? 'border-[var(--ash-primary)] bg-[var(--ash-primary)]/15'
                    : 'border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] hover:border-[var(--ash-primary)]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-xs text-[var(--ash-text-primary)]">
                    {ch.title}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-black/30 text-cyan-300">
                    {ch.resolution}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--ash-text-secondary)] mt-1">
                  {ch.category}
                </div>
              </button>
            );
          })}
        </div>
      </div>
        </>
      )}

      {/* Custom Stream URL Modal */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[var(--ash-surface)] border border-[var(--ash-outline)]/50 rounded-2xl max-w-md w-full p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[var(--ash-text-primary)]">
                {tr('Flux Personnalisé (HLS / Web)', 'Custom Stream (HLS / Web)')}
              </h3>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              placeholder={tr('Nom de la chaîne', 'Channel Title')}
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs"
            />
            <input
              type="url"
              placeholder="https://.../stream.m3u8"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--ash-bg)] border border-[var(--ash-outline)]/40 text-xs font-mono"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="px-3.5 py-2 rounded-xl border border-[var(--ash-outline)]/50 text-xs font-semibold"
              >
                {tr('Annuler', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (customUrl.trim()) {
                    setStream(customUrl.trim(), customTitle.trim() || 'Custom Stream');
                    setShowCustomModal(false);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-extrabold"
              >
                {tr('Charger Flux', 'Load Stream')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
