import React, { useEffect, useRef, useState } from 'react';
import { FileAudio, FileImage, FileText, FileVideo } from 'lucide-react';
import type { MediaType } from '../types/forensics';
import { LiveScanSweep } from './FloatingMotion';

interface MediaPreviewProps {
  mediaType: MediaType;
  previewUrl?: string;
  file?: File | null;
  fileName: string;
  compact?: boolean;
  scanning?: boolean;
}

export const MediaPreview: React.FC<MediaPreviewProps> = ({
  mediaType,
  previewUrl,
  file,
  fileName,
  compact = false,
  scanning = false,
}) => {
  const [imageError, setImageError] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [waveformReady, setWaveformReady] = useState(false);
  const [probeCoords, setProbeCoords] = useState<{ x: string; y: string } | null>(null);
  const [audioProgress, setAudioProgress] = useState(0);

  useEffect(() => {
    setImageError(false);
    setAudioProgress(0);
  }, [previewUrl]);

  // Decode real client audio waveform when an actual audio File is supplied
  useEffect(() => {
    if (mediaType !== 'audio' || !file || !canvasRef.current) {
      setWaveformReady(false);
      return;
    }

    let cancelled = false;
    const renderWaveform = async () => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const arrayBuf = await file.arrayBuffer();
        const audioBuf = await ctx.decodeAudioData(arrayBuf.slice(0));
        await ctx.close();
        if (cancelled || !canvasRef.current) return;

        const canvas = canvasRef.current;
        const c2d = canvas.getContext('2d');
        if (!c2d) return;

        const data = audioBuf.getChannelData(0);
        const width = canvas.width;
        const height = canvas.height;
        const step = Math.max(1, Math.floor(data.length / width));
        const amp = height / 2;

        c2d.clearRect(0, 0, width, height);
        c2d.fillStyle = '#050911';
        c2d.fillRect(0, 0, width, height);

        c2d.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        c2d.beginPath();
        c2d.moveTo(0, amp);
        c2d.lineTo(width, amp);
        c2d.stroke();

        c2d.strokeStyle = '#38BDF8';
        c2d.lineWidth = 1.5;
        c2d.beginPath();

        for (let i = 0; i < width; i++) {
          let min = 1.0;
          let max = -1.0;
          for (let j = 0; j < step; j++) {
            const datum = data[i * step + j] ?? 0;
            if (datum < min) min = datum;
            if (datum > max) max = datum;
          }
          c2d.moveTo(i, (1 + min) * amp);
          c2d.lineTo(i, (1 + max) * amp);
        }
        c2d.stroke();
        setWaveformReady(true);
      } catch {
        setWaveformReady(false);
      }
    };

    void renderWaveform();
    return () => {
      cancelled = true;
    };
  }, [file, mediaType]);

  const heightClass = compact ? 'h-48' : 'h-72';

  const handlePointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setProbeCoords({ x: nx.toFixed(2), y: ny.toFixed(2) });
  };

  if (mediaType === 'image') {
    if (!previewUrl || imageError) {
      return (
        <div
          className={`${heightClass} w-full rounded-2xl border border-slate-800 bg-slate-900/80 flex flex-col items-center justify-center p-6 text-center`}
        >
          <FileImage className="h-9 w-9 text-slate-500" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-slate-300 truncate max-w-full">{fileName}</p>
          <p className="mt-1 text-xs text-slate-500">
            Local preview unavailable after session reload; SHA-256 provenance remains recorded.
          </p>
        </div>
      );
    }

    return (
      <div
        onMouseMove={handlePointerMove}
        onMouseLeave={() => setProbeCoords(null)}
        className={`relative ${heightClass} w-full rounded-2xl border border-slate-800 bg-[#04060A] overflow-hidden flex items-center justify-center cursor-crosshair`}
      >
        <img
          src={previewUrl}
          alt={`Preview of ${fileName}`}
          referrerPolicy="no-referrer"
          onError={() => setImageError(true)}
          className="max-h-full max-w-full object-contain"
        />
        <LiveScanSweep active={scanning} tone="cobalt" scannerMode={scanning} />
        {scanning && (
          <div className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-lg border border-blue-500/40 bg-[#05070B]/90 px-2.5 py-1 font-mono text-[11px] text-sky-300">
            SCANNER ACTIVE · PIXEL &amp; EXIF PASS
          </div>
        )}
        {probeCoords && (
          <div className="pointer-events-none absolute top-3 right-3 rounded-lg border border-blue-500/30 bg-[#05070B]/85 backdrop-blur-md px-2.5 py-1 font-mono text-[11px] text-sky-300 tabular-nums">
            X {probeCoords.x} · Y {probeCoords.y}
          </div>
        )}
      </div>
    );
  }

  if (mediaType === 'video') {
    const isVideoStream =
      previewUrl && (previewUrl.startsWith('blob:') || previewUrl.endsWith('.mp4') || previewUrl.endsWith('.mov'));

    if (isVideoStream) {
      return (
        <div className={`relative ${heightClass} w-full rounded-2xl border border-slate-800 bg-[#04060A] overflow-hidden flex items-center justify-center`}>
          <video
            src={previewUrl}
            controls
            preload="metadata"
            className="max-h-full w-full object-contain"
          >
            Your browser does not support video playback.
          </video>
          <LiveScanSweep active={scanning} tone="cyan" scannerMode={scanning} />
          {scanning && (
            <div className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-lg border border-sky-500/40 bg-[#05070B]/90 px-2.5 py-1 font-mono text-[11px] text-sky-300">
              SCANNER ACTIVE · TEMPORAL ATOM PASS
            </div>
          )}
        </div>
      );
    }

    if (previewUrl && !imageError) {
      return (
        <div className={`relative ${heightClass} w-full rounded-2xl border border-slate-800 bg-[#04060A] overflow-hidden flex items-center justify-center`}>
          <img
            src={previewUrl}
            alt={`Key frame preview for ${fileName}`}
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="h-full w-full object-cover opacity-85"
          />
          <LiveScanSweep active={scanning} tone="cyan" scannerMode={scanning} />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent flex items-end p-4">
            <div className="flex items-center gap-2 text-xs text-slate-200">
              <FileVideo className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
              <span>Representative frame preview · {fileName}</span>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className={`${heightClass} w-full rounded-2xl border border-slate-800 bg-slate-900/80 flex flex-col items-center justify-center p-6 text-center`}>
        <FileVideo className="h-9 w-9 text-slate-500" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-slate-300 truncate max-w-full">{fileName}</p>
        <p className="mt-1 text-xs text-slate-500">Video stream preview unavailable in persisted history.</p>
      </div>
    );
  }

  if (mediaType === 'pdf') {
    return (
      <div className={`relative ${heightClass} w-full rounded-2xl border border-slate-800 bg-[#04060A] overflow-hidden flex flex-col`}>
        {previewUrl ? (
          <iframe
            src={previewUrl}
            sandbox=""
            referrerPolicy="no-referrer"
            title={`PDF forensic preview for ${fileName}`}
            className="h-full w-full bg-white/95"
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#081020] via-[#060B14] to-[#04060A]">
            <div className="h-12 w-12 rounded-xl border border-blue-500/35 bg-blue-500/12 flex items-center justify-center text-sky-400">
              <FileText className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-medium text-slate-100 truncate max-w-full">{fileName}</p>
            <p className="mt-1 text-xs text-slate-400 max-w-xs">
              PDF binary structure verified and archived. Upload in an active session to render inline page view.
            </p>
          </div>
        )}
        <LiveScanSweep active={scanning} tone="cyan" scannerMode={scanning} />
        {scanning && (
          <div className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-lg border border-sky-500/40 bg-[#05070B]/90 px-2.5 py-1 font-mono text-[11px] text-sky-300">
            SCANNER ACTIVE · PDF OBJECT &amp; SCRIPT AUDIT
          </div>
        )}
      </div>
    );
  }

  // Audio modality
  return (
    <div className="relative rounded-2xl border border-slate-800 bg-[#070B13] p-5 space-y-4 overflow-hidden">
      <LiveScanSweep active={scanning} tone="cyan" scannerMode={scanning} />
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-xl border border-blue-500/30 bg-blue-500/12 flex items-center justify-center text-blue-400 shrink-0">
            <FileAudio className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-100 truncate">{fileName}</p>
            <p className="text-xs text-slate-400">
              {waveformReady ? 'Client-decoded PCM amplitude waveform' : 'Audio media stream'}
            </p>
          </div>
        </div>
      </div>

      {file && (
        <div className="relative rounded-xl border border-slate-800 bg-[#050911] overflow-hidden">
          <canvas
            ref={canvasRef}
            width={720}
            height={110}
            className="w-full h-[110px] block"
            aria-label={`Decoded audio waveform for ${fileName}`}
          />
          {audioProgress > 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-sky-400/90"
              style={{ left: `${audioProgress}%` }}
            />
          )}
        </div>
      )}

      {previewUrl ? (
        <audio
          src={previewUrl}
          controls
          className="w-full"
          preload="metadata"
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            if (el.duration > 0) {
              setAudioProgress(Math.min(100, (el.currentTime / el.duration) * 100));
            }
          }}
          onEnded={() => setAudioProgress(0)}
        >
          Your browser does not support audio playback.
        </audio>
      ) : (
        <p className="text-xs text-slate-500">
          Audio stream playback is active for live session uploads and cleared on full page reload.
        </p>
      )}
    </div>
  );
};
