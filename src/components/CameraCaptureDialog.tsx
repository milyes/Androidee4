import React, { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, X, Download, Trash2 } from 'lucide-react';
import { useAudioSync } from '../context/AudioSyncContext';

interface CameraCaptureDialogProps {
  open: boolean;
  onClose: () => void;
}

export const CameraCaptureDialog: React.FC<CameraCaptureDialogProps> = ({ open, onClose }) => {
  const { capturedPhotos, addCapturedPhoto, deleteCapturedPhoto, tr } = useAudioSync();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }

    let cancelled = false;
    setCameraError(null);

    const startCam = async () => {
      stopCamera();
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error(tr('API caméra indisponible', 'Camera API unavailable'));
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            err instanceof Error
              ? err.message
              : tr('Caméra non accessible ou permission refusée', 'Camera unavailable or permission denied')
          );
        }
      }
    };

    void startCam();
    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [facingMode, open, tr]);

  if (!open) return null;

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) {
      // Fallback placeholder snapshot if no hardware camera
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 360;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, 0, 640, 360);
        ctx.fillStyle = '#00E5FF';
        ctx.font = 'bold 22px monospace';
        ctx.fillText('Z-CORE CAMERA SNAPSHOT', 155, 170);
        ctx.fillStyle = '#94A3B8';
        ctx.font = '14px monospace';
        ctx.fillText(new Date().toLocaleString(), 200, 205);
        addCapturedPhoto({
          title: `ZCORE_CAM_${new Date().toISOString().slice(11, 19).replace(/:/g, '-')}.png`,
          dataUrl: canvas.toDataURL('image/png'),
          facingMode,
        });
      }
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0);
      addCapturedPhoto({
        title: `CAM_${new Date().toISOString().slice(11, 19).replace(/:/g, '-')}.png`,
        dataUrl: canvas.toDataURL('image/png'),
        facingMode,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[var(--ash-surface)] border border-[var(--ash-outline)]/50 rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-[var(--ash-primary)]" />
            <h3 className="font-extrabold text-base text-[var(--ash-text-primary)]">
              {tr('Caméra WebRTC & Galerie Studio', 'WebRTC Camera & Studio Gallery')}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Preview */}
        <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-[var(--ash-outline)]/40 aspect-video flex items-center justify-center">
          {cameraError ? (
            <div className="p-6 text-center space-y-2">
              <Camera className="w-10 h-10 text-amber-400 mx-auto opacity-80" />
              <p className="text-xs text-amber-300">{cameraError}</p>
              <p className="text-[11px] text-[var(--ash-text-secondary)]">
                {tr(
                  'Vous pouvez tout de même tester une capture de diagnostic Z-CORE.',
                  'You can still generate a Z-CORE diagnostic snapshot.'
                )}
              </p>
            </div>
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--ash-outline)]/50 text-xs font-bold"
          >
            <RefreshCw className="w-4 h-4" />
            {facingMode === 'environment'
              ? tr('Caméra Arrière', 'Rear Camera')
              : tr('Caméra Frontale', 'Front Camera')}
          </button>

          <button
            type="button"
            onClick={handleCapture}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[var(--ash-primary)] text-slate-950 text-xs font-extrabold"
          >
            <Camera className="w-4 h-4" />
            {tr('Capturer Photo', 'Capture Photo')}
          </button>
        </div>

        {/* Saved Gallery */}
        {capturedPhotos.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-[var(--ash-outline)]/30">
            <h4 className="text-xs font-bold text-[var(--ash-text-secondary)]">
              {tr(`Galerie Locale (${capturedPhotos.length})`, `Local Gallery (${capturedPhotos.length})`)}
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {capturedPhotos.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl overflow-hidden border border-[var(--ash-outline)]/30 bg-slate-950"
                >
                  <img src={p.dataUrl} alt={p.title} className="w-full h-24 object-cover" />
                  <div className="p-2 flex items-center justify-between gap-1 text-[10px]">
                    <span className="truncate font-mono text-slate-300">{p.title}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <a
                        href={p.dataUrl}
                        download={p.title}
                        className="p-1 rounded hover:bg-white/10 text-cyan-300"
                        title={tr('Télécharger', 'Download')}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => deleteCapturedPhoto(p.id)}
                        className="p-1 rounded hover:bg-white/10 text-red-400"
                        title={tr('Supprimer', 'Delete')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
