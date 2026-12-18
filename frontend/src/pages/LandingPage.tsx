import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  FileAudio,
  FileCheck2,
  FileImage,
  FileVideo,
  Layers,
  Lock,
  ScanSearch,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import {
  AmbientBackdrop,
  FloatingPanel,
  LevitatingSurface,
  LiveScanSweep,
} from '../components/FloatingMotion';
import { Logo } from '../components/Logo';
import type { MediaType } from '../types/forensics';
import { HERO_LAB_IMAGE_URL } from '../utils/appDefaults';

const STAGE_MODALITIES: Array<{
  id: MediaType;
  label: string;
  focusLabel: string;
  detailLine: string;
}> = [
  {
    id: 'image',
    label: 'Image',
    focusLabel: 'Image model availability',
    detailLine: 'Image inference · checkpoint required',
  },
  {
    id: 'video',
    label: 'Video',
    focusLabel: 'Video analysis unavailable',
    detailLine: 'Video model not implemented',
  },
  {
    id: 'audio',
    label: 'Audio',
    focusLabel: 'Audio analysis unavailable',
    detailLine: 'Audio model not implemented',
  },
];

export const LandingPage: React.FC = () => {
  const [heroImgError, setHeroImgError] = useState(false);
  const [activeStage, setActiveStage] = useState<MediaType>('image');
  const [coords, setCoords] = useState<{ x: string; y: string } | null>(null);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const stageRef = useRef<HTMLDivElement | null>(null);

  const stageMeta = useMemo(
    () => STAGE_MODALITIES.find((m) => m.id === activeStage) ?? STAGE_MODALITIES[0],
    [activeStage]
  );

  const stagePreviewSrc = HERO_LAB_IMAGE_URL;

  const handleStageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setCoords({ x: nx.toFixed(2), y: ny.toFixed(2) });
    setTilt({
      rx: Number(((0.5 - ny) * 4).toFixed(2)),
      ry: Number(((nx - 0.5) * 5).toFixed(2)),
    });
  };

  const handleStageMouseLeave = () => {
    setCoords(null);
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <div className="min-h-screen bg-[#05070B] text-slate-100 flex flex-col relative overflow-x-hidden">
      <AmbientBackdrop />

      {/* Floating 3-Zone Top Navigation Bar */}
      <div className="sticky top-3 z-40 px-3 sm:px-6 lg:px-8">
        <header className="mx-auto flex h-14 sm:h-16 max-w-6xl items-center justify-between gap-8 rounded-2xl floating-glass px-4 sm:px-6">
          <Link
            to="/dashboard"
            className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-md"
          >
            <Logo size={26} />
          </Link>

          <nav aria-label="Platform specification navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#introduction" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Abstract
            </a>
            <a href="#capabilities" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#workflow" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Methodology
            </a>
            <a href="#formats" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Specifications
            </a>
          </nav>

          <div className="shrink-0">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 shadow-lg shadow-blue-950/50"
            >
              <span>Enter Forensic Workspace</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </header>
      </div>

      <main className="flex-1 relative z-10">
        {/* Hero Section with Live Floating Forensic Stage */}
        <section className="mx-auto max-w-7xl px-4 pt-10 pb-16 sm:px-6 lg:px-8 lg:pt-14 lg:pb-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-stretch">
            <FloatingPanel className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs font-medium tracking-wide text-blue-400">
                Academic Research Platform <span aria-hidden="true">·</span> Multimodal Digital Media Forensics
              </p>

              <h1
                className="font-display font-bold tracking-tight text-slate-50 leading-[1.07]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Verifiable authenticity analysis for synthetic media.
              </h1>

              <p className="max-w-xl text-base text-slate-300 leading-relaxed">
                TrustVision AI provides an institutional cybersecurity research environment dedicated to the forensic examination of digital imagery, video sequences, and acoustic recordings. The platform integrates cryptographic SHA-256 provenance, calibrated trust scoring, and explainable attribution regions within a unified analytical interface.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  to={`/analyze?tab=${activeStage}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-500 transition-all hover:-translate-y-0.5 whitespace-nowrap shadow-lg shadow-blue-950/50"
                >
                  <span>Initiate {stageMeta.label} Examination</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#0A0F1A]/80 px-5 py-3 text-sm font-medium text-slate-200 hover:bg-slate-800 hover:border-slate-600 transition-all hover:-translate-y-0.5 whitespace-nowrap"
                >
                  <span>Return to Executive Overview</span>
                </Link>
              </div>

              <div className="pt-2 space-y-2">
                <p className="text-xs text-slate-400">Select Specimen Modality for Preview</p>
                <div
                  role="tablist"
                  aria-label="Preview modality in floating stage"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/75 p-1"
                >
                  {STAGE_MODALITIES.map((mod) => {
                    const selected = activeStage === mod.id;
                    return (
                      <button
                        key={mod.id}
                        role="tab"
                        type="button"
                        aria-selected={selected}
                        onClick={() => setActiveStage(mod.id)}
                        className={`relative rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          selected ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {selected && (
                          <motion.span
                            layoutId="hero-stage-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-lg bg-blue-600"
                          />
                        )}
                        <span className="relative z-10">{mod.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </FloatingPanel>

            <div className="lg:col-span-6 flex items-center">
              <div
                ref={stageRef}
                onMouseMove={handleStageMouseMove}
                onMouseLeave={handleStageMouseLeave}
                className="relative w-full min-h-[360px] sm:min-h-[420px] lg:h-full py-6 px-2 sm:px-6 flex items-center justify-center"
                style={{ perspective: 1100 }}
              >
                <motion.div
                  animate={{
                    rotateX: tilt.rx,
                    rotateY: tilt.ry,
                  }}
                  transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                  className="relative w-full h-[320px] sm:h-[370px] rounded-2xl floating-glass overflow-hidden cursor-crosshair"
                >
                  {!heroImgError ? (
                    <img
                      src={stagePreviewSrc}
                      alt="Digital media forensics laboratory concept"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgError(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#0A101D] to-[#05070B]">
                      <ScanSearch className="h-12 w-12 text-blue-400" aria-hidden="true" />
                      <p className="mt-4 font-display text-base font-semibold text-slate-100">
                        Multimodal Forensic Workbench
                      </p>
                    </div>
                  )}

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05070B]/85 via-[#05070B]/20 to-transparent" />
                  <LiveScanSweep tone={activeStage === 'image' ? 'cobalt' : 'cyan'} />

                  <div className="pointer-events-none absolute top-3.5 right-3.5 rounded-lg border border-blue-500/30 bg-[#05070B]/80 backdrop-blur-md px-2.5 py-1 font-mono text-[11px] text-sky-300 tabular-nums">
                    {coords ? `X ${coords.x} · Y ${coords.y}` : stageMeta.focusLabel}
                  </div>

                  <div className="pointer-events-none absolute inset-x-4 bottom-3.5 flex items-center justify-between gap-3 text-xs">
                    <span className="font-mono text-slate-200 truncate">
                      No analysis selected
                    </span>
                    <span className="text-slate-400 whitespace-nowrap hidden sm:inline">
                      {stageMeta.detailLine}
                    </span>
                  </div>
                </motion.div>

                <LevitatingSurface
                  amplitude={5}
                  duration={6.2}
                  className="hidden sm:block absolute -top-1 left-0 z-20 max-w-[235px]"
                >
                  <Link to="/analyze?tab=image" className="block rounded-2xl floating-glass p-3.5 hover:border-blue-500/45 transition-colors">
                    <span className="text-[11px] font-medium text-slate-400">No analysis selected</span>
                    <p className="mt-2 text-sm font-semibold text-slate-100">Start an image analysis</p>
                    <p className="mt-1 text-[11px] text-slate-400">Upload an image to create a real record.</p>
                  </Link>
                </LevitatingSurface>

                <LevitatingSurface
                  amplitude={6}
                  duration={7.4}
                  delay={0.9}
                  className="hidden sm:block absolute -bottom-1 right-0 z-20 max-w-[260px]"
                >
                  <Link to="/history" className="block rounded-2xl floating-glass p-3.5 hover:border-sky-500/45 transition-colors">
                    <span className="text-xs font-medium text-sky-300">Your analysis history</span>
                    <p className="mt-2 text-[11px] text-slate-400">Records are loaded from your SQLite test account.</p>
                    <p className="mt-2 text-[11px] text-slate-300 flex items-center justify-between">
                      <span>Open history</span>
                      <ArrowRight className="h-3 w-3 text-sky-400" aria-hidden="true" />
                    </p>
                  </Link>
                </LevitatingSurface>
              </div>
            </div>
          </div>

          {/* 4-Column Floating Workspace Shortcuts */}
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FloatingPanel delay={0.04} hoverLift>
              <Link
                to="/analyze"
                className="block h-full floating-glass rounded-2xl px-5 py-4 hover:border-blue-500/45 transition-colors group"
              >
                <p className="text-xs text-blue-400">Ingestion &amp; Verification</p>
                <p className="mt-1 font-display text-base font-semibold text-slate-100 group-hover:text-white flex items-center justify-between gap-2">
                  <span>Media Examination</span>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-blue-400 transition-colors" aria-hidden="true" />
                </p>
                <p className="mt-1 text-xs text-slate-400">Image · Video · Audio</p>
              </Link>
            </FloatingPanel>

            <FloatingPanel delay={0.08} hoverLift>
              <Link
                to="/dashboard"
                className="block h-full floating-glass rounded-2xl px-5 py-4 hover:border-sky-500/45 transition-colors group"
              >
                <p className="text-xs text-sky-400">Summary &amp; Telemetry</p>
                <p className="mt-1 font-display text-base font-semibold text-slate-100 group-hover:text-white flex items-center justify-between gap-2">
                  <span>Executive Overview</span>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-sky-400 transition-colors" aria-hidden="true" />
                </p>
                <p className="mt-1 text-xs text-slate-400">Metrics &amp; risk distributions</p>
              </Link>
            </FloatingPanel>

            <FloatingPanel delay={0.12} hoverLift>
              <Link
                to="/results"
                className="block h-full floating-glass rounded-2xl px-5 py-4 hover:border-sky-500/45 transition-colors group"
              >
                <p className="text-xs text-sky-400">Explainable Attribution</p>
                <p className="mt-1 font-display text-base font-semibold text-slate-100 group-hover:text-white flex items-center justify-between gap-2">
                  <span>Analytical Findings</span>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-sky-400 transition-colors" aria-hidden="true" />
                </p>
                <p className="mt-1 text-xs text-slate-400">Grad-CAM · Frames · Spectra</p>
              </Link>
            </FloatingPanel>

            <FloatingPanel delay={0.16} hoverLift>
              <Link
                to="/reports"
                className="block h-full floating-glass rounded-2xl px-5 py-4 hover:border-blue-500/45 transition-colors group"
              >
                <p className="text-xs text-blue-400">Chain of Custody</p>
                <p className="mt-1 font-display text-base font-semibold text-slate-100 group-hover:text-white flex items-center justify-between gap-2">
                  <span>Forensic Dossiers</span>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-blue-400 transition-colors" aria-hidden="true" />
                </p>
                <p className="mt-1 text-xs text-slate-400">SHA-256 · JSON &amp; Markdown</p>
              </Link>
            </FloatingPanel>
          </div>
        </section>

        {/* Abstract Section */}
        <section id="introduction" className="border-t border-slate-800/70 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 className="font-display text-2xl font-semibold text-slate-50" style={{ textWrap: 'balance' }}>
                Engineered for Methodological Rigor and Evidentiary Transparency.
              </h2>
            </div>
            <div className="lg:col-span-8 space-y-4 text-slate-300 text-base leading-relaxed">
              <p>
                Contemporary synthetic media generation encompasses diffusion-based image synthesis, temporal facial reenactment, and neural acoustic voice cloning. Evaluating contested digital artifacts requires more than an opaque binary classification; investigators require calibrated likelihood distributions, standardized risk classifications, and inspectable attribution evidence.
              </p>
              <p>
                TrustVision AI sends media to the FastAPI inference service and saves completed records to the signed-in user's SQLite account. When the service is unavailable, the application reports the error and does not generate a client-side prediction.
              </p>
            </div>
          </div>
        </section>

        {/* Capabilities Asymmetric Bento Grid */}
        <section id="capabilities" className="border-t border-slate-800/70 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-50">
                Forensic Platform Capabilities
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Dedicated analytical modules tailored to spatial, temporal, and acoustic media artifacts.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <FloatingPanel hoverLift className="glass-panel rounded-2xl p-6 md:col-span-2 flex flex-col justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl border border-blue-500/30 bg-blue-500/12 flex items-center justify-center text-blue-400">
                    <FileImage className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-100">
                    Spatial Image Forensics &amp; Grad-CAM Attribution
                  </h3>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Validates JPG, JPEG, PNG, and WEBP submissions, computes cryptographic digests, and pairs calibrated authentic/synthetic likelihood scores with a dedicated Grad-CAM saliency overlay region highlighting spatial areas contributing to backend inference decisions.
                </p>
              </FloatingPanel>

              <FloatingPanel hoverLift delay={0.05} className="glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl border border-sky-500/25 bg-sky-500/10 flex items-center justify-center text-sky-400">
                    <FileVideo className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-100">
                    Temporal Video Sequence Analysis
                  </h3>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Supports MP4 and MOV media examination with container playback, duration extraction, and a dedicated frame-by-frame anomaly sequence designating suspicious temporal intervals returned by the inference endpoint.
                </p>
              </FloatingPanel>

              <FloatingPanel hoverLift delay={0.08} className="glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl border border-sky-500/25 bg-sky-500/10 flex items-center justify-center text-sky-400">
                    <FileAudio className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-100">
                    Acoustic Waveform &amp; Spectral Analysis
                  </h3>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Decodes WAV and MP3 submissions via the Web Audio API to render client-verified amplitude waveforms while reserving mel-spectrogram attribution viewports for vocoder and harmonic anomaly inspection.
                </p>
              </FloatingPanel>

              <FloatingPanel hoverLift delay={0.12} className="glass-panel rounded-2xl p-6 md:col-span-2 flex flex-col justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl border border-blue-500/30 bg-blue-500/12 flex items-center justify-center text-blue-400">
                    <FileCheck2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-100">
                    Exportable Chain-of-Custody Forensic Dossiers
                  </h3>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Each examined artifact receives a structured dossier combining its Examination Identifier, client-verified SHA-256 cryptographic digest, technical container metadata, model provenance, and exportable JSON or Markdown documentation.
                </p>
              </FloatingPanel>
            </div>
          </div>
        </section>

        {/* Methodology */}
        <section id="workflow" className="border-t border-slate-800/70 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-50">
                Forensic Verification Methodology
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Asynchronous inspection lifecycle executed between the client workstation and FastAPI inference server.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
              <FloatingPanel hoverLift className="glass-surface-subtle rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between text-xs font-mono text-blue-400">
                  <span>01. Ingestion &amp; Hashing</span>
                  <Lock className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="font-display text-base font-semibold text-slate-100">
                  Local Validation &amp; Digest
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Submissions undergo MIME, extension, and byte-limit validation prior to computing a native SHA-256 cryptographic digest.
                </p>
              </FloatingPanel>

              <FloatingPanel hoverLift delay={0.05} className="glass-surface-subtle rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between text-xs font-mono text-sky-400">
                  <span>02. Multipart Dispatch</span>
                  <Layers className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="font-display text-base font-semibold text-slate-100">
                  Asynchronous Queue Submission
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Media payloads are transmitted via <code className="font-mono text-slate-300">POST /api/v1/analyses</code>, yielding an asynchronous tracking identifier.
                </p>
              </FloatingPanel>

              <FloatingPanel hoverLift delay={0.1} className="glass-surface-subtle rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between text-xs font-mono text-sky-400">
                  <span>03. Status Polling</span>
                  <ScanSearch className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="font-display text-base font-semibold text-slate-100">
                  Calibrated Score Retrieval
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  The client polls <code className="font-mono text-slate-300">GET /api/v1/analyses/{'{id}'}</code> until Trust Score calculations and attribution artifacts conclude.
                </p>
              </FloatingPanel>

              <FloatingPanel hoverLift delay={0.15} className="glass-surface-subtle rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between text-xs font-mono text-blue-400">
                  <span>04. Forensic Dossier</span>
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="font-display text-base font-semibold text-slate-100">
                  Evidentiary Review &amp; Archive
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Investigators review risk classifications, inspect modality-specific attribution regions, and export archival reports.
                </p>
              </FloatingPanel>
            </div>
          </div>
        </section>

        {/* Supported Media Specifications */}
        <section id="formats" className="border-t border-slate-800/70 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-50">
                Supported Media Specifications
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Rigorous client-side container and file-size verification enforced prior to network transmission.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <FloatingPanel hoverLift className="glass-panel rounded-2xl p-6 space-y-3">
                <div className="flex items-center gap-2.5 text-blue-400">
                  <FileImage className="h-5 w-5" aria-hidden="true" />
                  <h3 className="font-display text-base font-semibold text-slate-100">Image Specifications</h3>
                </div>
                <p className="font-mono text-sm text-slate-200">JPG · JPEG · PNG · WEBP</p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Maximum 25 MB per artifact. Extracts pixel dimensions, SHA-256 digest, and reserves Grad-CAM spatial saliency overlays.
                </p>
              </FloatingPanel>

              <FloatingPanel hoverLift delay={0.06} className="glass-panel rounded-2xl p-6 space-y-3">
                <div className="flex items-center gap-2.5 text-sky-400">
                  <FileVideo className="h-5 w-5" aria-hidden="true" />
                  <h3 className="font-display text-base font-semibold text-slate-100">Video Specifications</h3>
                </div>
                <p className="font-mono text-sm text-slate-200">MP4 · MOV</p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Maximum 150 MB per artifact. Extracts resolution, playback duration, and reserves per-frame temporal anomaly tracks.
                </p>
              </FloatingPanel>

              <FloatingPanel hoverLift delay={0.12} className="glass-panel rounded-2xl p-6 space-y-3">
                <div className="flex items-center gap-2.5 text-sky-400">
                  <FileAudio className="h-5 w-5" aria-hidden="true" />
                  <h3 className="font-display text-base font-semibold text-slate-100">Audio Specifications</h3>
                </div>
                <p className="font-mono text-sm text-slate-200">WAV · MP3</p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Maximum 50 MB per artifact. Extracts sample rate, channel count, Web Audio waveform, and reserves spectrogram viewports.
                </p>
              </FloatingPanel>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-slate-800/80 bg-[#05070B]/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <Logo size={20} />
            <span aria-hidden="true">·</span>
            <span>Academic Digital Media Forensics Research Platform</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/dashboard" className="hover:text-slate-200 transition-colors">
              Executive Overview
            </Link>
            <Link to="/analyze" className="hover:text-slate-200 transition-colors">
              Media Examination
            </Link>
            <Link to="/history" className="hover:text-slate-200 transition-colors">
              Examination Registry
            </Link>
            <Link to="/settings" className="hover:text-slate-200 transition-colors">
              System Configuration
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
