import React, { useEffect, useMemo, useRef } from 'react';

interface AudioWaveformVisualizerProps {
  waveformData?: string;
  liveAmplitudes?: number[];
  isLive?: boolean;
  progressRatio?: number;
  isPlaying?: boolean;
  heightClass?: string;
  barCount?: number;
}

export const AudioWaveformVisualizer: React.FC<AudioWaveformVisualizerProps> = ({
  waveformData,
  liveAmplitudes,
  isLive = false,
  progressRatio = 0,
  isPlaying = false,
  heightClass = 'h-12',
  barCount = 36,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const bars = useMemo(() => {
    if (isLive && liveAmplitudes) {
      const padded =
        liveAmplitudes.length >= barCount
          ? liveAmplitudes.slice(-barCount)
          : [
              ...Array(barCount - liveAmplitudes.length).fill(6),
              ...liveAmplitudes,
            ];
      return padded;
    }

    const raw = (waveformData || '20,45,80,65,30,90,70,85,95,60,40,75')
      .split(',')
      .map((s) => Math.min(100, Math.max(8, Number(s.trim()) || 25)));

    const res: number[] = [];
    for (let i = 0; i < barCount; i++) {
      res.push(raw[i % raw.length]);
    }
    return res;
  }, [barCount, isLive, liveAmplitudes, waveformData]);

  useEffect(() => {
    if (isLive && scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft = scrollContainerRef.current.scrollWidth;
    }
  }, [bars, isLive]);

  const activeThreshold = Math.floor(Math.min(1, Math.max(0, progressRatio)) * bars.length);

  return (
    <div
      ref={scrollContainerRef}
      className={`relative w-full ${heightClass} flex items-center gap-[3px] px-2 rounded-xl overflow-hidden`}
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.45)' }}
    >
      {bars.map((amp, idx) => {
        const isActive = isLive ? idx >= bars.length - (liveAmplitudes?.length || 0) : idx <= activeThreshold;
        const heightPct = Math.max(12, Math.min(96, amp));
        return (
          <div
            key={idx}
            className={`flex-1 rounded-full transition-all duration-150 ${
              isLive
                ? amp > 75
                  ? 'bg-emerald-400'
                  : 'bg-[var(--ash-primary)]'
                : isActive && (isPlaying || progressRatio > 0)
                ? 'bg-[var(--ash-primary)]'
                : 'bg-slate-500/40'
            }`}
            style={{
              height: `${heightPct}%`,
              minWidth: '3px',
            }}
          />
        );
      })}
      {!isLive && progressRatio > 0 && (
        <div
          className="absolute top-1 bottom-1 w-[2px] bg-[var(--ash-secondary)] rounded-full pointer-events-none"
          style={{ left: `${Math.min(99, Math.max(1, progressRatio * 100))}%` }}
        />
      )}
    </div>
  );
};
