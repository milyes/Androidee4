import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Square,
  Download,
  Image as ImageIcon,
  Globe,
  Unlock,
} from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';

type DirectStageMode = 'IDLE' | 'CAMERA' | 'IMAGE' | 'IFRAME';

function normalizeHttpUrl(raw: string): string | null {
  const val = raw.trim();
  if (!val) return null;
  const candidate = /^https?:\/\//i.test(val) ? val : `http://${val}`;
  try {
    const u = new URL(candidate);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.toString();
  } catch {
    return null;
  }
}

export const Ia22DirectMediaPanel: React.FC = () => {
  const { addCapturedPhoto, tr } = useAudioSync();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [stageMode, setStageMode] = useState<DirectStageMode>('IDLE');
  const [targetUrl, setTargetUrl] = useState('');
  const [activeMediaUrl, setActiveMediaUrl] = useState('');
  const [logs, setLogs] = useState<string[]>([
    tr('Prêt — aucun mot de passe requis.', 'Ready — no password required.'),
  ]);

  const appendLog = (msg: string) => {
    const time = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev.slice(-40), `[${time}] ${msg}`]);
  };

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  const startCamera = async (facing: 'environment' | 'user') => {
    try {
      stopCameraStream();
      setActiveMediaUrl('');
      setStageMode('CAMERA');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error(tr('API caméra indisponible', 'Camera API unavailable'));
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facing } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      appendLog(
        facing === 'environment'
          ? tr('Caméra active (arrière).', 'Camera active (rear).')
          : tr('Caméra active (avant).', 'Camera active (front).')
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Camera error';
      appendLog(`${tr('Caméra indisponible', 'Camera unavailable')} : ${message}`);
    }
  };

  const handleStop = () => {
    stopCameraStream();
    setActiveMediaUrl('');
    setStageMode('IDLE');
    appendLog(tr('Arrêté.', 'Stopped.'));
  };

  const handleTakeSnapshot = () => {
    const vid = videoRef.current;
    if (!vid || !vid.videoWidth || stageMode !== 'CAMERA') {
      appendLog(
        tr(
          'Aucune vidéo caméra active pour la capture.',
          'No active camera video for snapshot.'
        )
      );
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = vid.videoWidth;
    canvas.height = vid.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(vid, 0, 0);
    const dataUrl = canvas.toDataURL('image/png');
    const fileName = `capture_${Date.now()}.png`;

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = fileName;
    link.click();

    addCapturedPhoto({
      title: fileName,
      dataUrl,
      facingMode: 'environment',
    });
    appendLog(tr('Capture PNG enregistrée.', 'PNG snapshot saved.'));
  };

  const handleOpenAsMedia = () => {
    const safeUrl = normalizeHttpUrl(targetUrl);
    if (!safeUrl) {
      appendLog(tr('URL invalide.', 'Invalid URL.'));
      return;
    }
    stopCameraStream();
    setActiveMediaUrl(safeUrl);
    setStageMode('IMAGE');
    appendLog(`${tr('Chargement image/flux', 'Loading image/stream')} : ${safeUrl}`);
  };

  const handleOpenAsFrame = () => {
    const safeUrl = normalizeHttpUrl(targetUrl);
    if (!safeUrl) {
      appendLog(tr('URL invalide.', 'Invalid URL.'));
      return;
    }
    stopCameraStream();
    setActiveMediaUrl(safeUrl);
    setStageMode('IFRAME');
    appendLog(`${tr('Chargement embed', 'Loading embed')} : ${safeUrl}`);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-emerald-500/35 bg-[var(--ash-surface)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Unlock className="w-4 h-4 text-emerald-400" />
              <h3 className="font-extrabold text-base text-emerald-400">
                {tr('IA22 — Mode Direct (Sans Mot de Passe)', 'IA22 — Direct Mode (Passwordless)')}
              </h3>
            </div>
            <p className="text-xs text-[var(--ash-text-secondary)] mt-0.5">
              {tr(
                'Ouverture directe sans mot de passe : caméra locale, image/flux ou page embed.',
                'Direct passwordless access: local camera, image/MJPEG stream, or embedded page.'
              )}
            </p>
          </div>
          <a
            href="/ia22_direct.html"
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25"
          >
            {tr('Page HTML Autonome ↗', 'Standalone HTML ↗')}
          </a>
        </div>

        {/* Camera & Snapshot Controls */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void startCamera('environment')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold hover:opacity-90"
          >
            <Camera className="w-3.5 h-3.5" />
            {tr('Caméra Arrière', 'Rear Camera')}
          </button>
          <button
            type="button"
            onClick={() => void startCamera('user')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold hover:opacity-90"
          >
            <Camera className="w-3.5 h-3.5" />
            {tr('Caméra Avant', 'Front Camera')}
          </button>
          <button
            type="button"
            onClick={handleStop}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-xs font-bold hover:bg-slate-700"
          >
            <Square className="w-3.5 h-3.5" />
            Stop
          </button>
          <button
            type="button"
            onClick={handleTakeSnapshot}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-xs font-bold hover:bg-slate-700"
          >
            <Download className="w-3.5 h-3.5" />
            {tr('Photo PNG', 'Snapshot PNG')}
          </button>
        </div>

        {/* URL Input & Stream/Embed Buttons */}
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder={tr(
              'URL (ex: https://www.youtube-nocookie.com/embed/... ou http://192.168.2.10:8080/video)',
              'URL (e.g. https://www.youtube-nocookie.com/embed/... or http://192.168.2.10:8080/video)'
            )}
            className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl bg-[#090b0e] border border-slate-700 text-xs font-mono text-slate-100"
          />
          <button
            type="button"
            onClick={handleOpenAsMedia}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold hover:opacity-90"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            {tr('Afficher Flux/Image', 'Show Stream/Image')}
          </button>
          <button
            type="button"
            onClick={handleOpenAsFrame}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-100 text-xs font-bold hover:bg-slate-700"
          >
            <Globe className="w-3.5 h-3.5" />
            {tr('Afficher Embed', 'Show Embed')}
          </button>
        </div>

        {/* Stage */}
        <div className="relative w-full aspect-video rounded-xl bg-black border border-slate-800 overflow-hidden flex items-center justify-center">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={stageMode === 'CAMERA' ? 'w-full h-full object-contain' : 'hidden'}
          />

          {stageMode === 'IMAGE' && activeMediaUrl && (
            <img
              src={activeMediaUrl}
              alt={tr('Flux ou image', 'Stream or image')}
              className="w-full h-full object-contain"
              onError={() =>
                appendLog(
                  tr(
                    'Erreur de chargement du flux image (vérifiez l’URL ou CORS).',
                    'Failed to load image stream (verify URL or CORS).'
                  )
                )
              }
            />
          )}

          {stageMode === 'IFRAME' && activeMediaUrl && (
            <iframe
              src={activeMediaUrl}
              title="IA22 Direct Embed"
              allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              className="w-full h-full border-0 bg-white"
            />
          )}

          {stageMode === 'IDLE' && (
            <div className="text-center px-4 space-y-1">
              <Camera className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-xs text-slate-500">
                {tr(
                  'Sélectionnez une caméra ou entrez une URL de flux/embed ci-dessus.',
                  'Select a camera or enter a stream/embed URL above.'
                )}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Console Log */}
      <div className="rounded-2xl border border-slate-800 bg-[#06080a] p-3">
        <pre className="text-[11px] font-mono text-slate-300 whitespace-pre-wrap break-words max-h-44 overflow-y-auto m-0">
          {logs.join('\n')}
        </pre>
      </div>
    </div>
  );
};
