import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  AudioWaveform,
  CheckCircle2,
  Eye,
  FileText,
  Film,
  Layers,
  ScanSearch,
  ShieldAlert,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnalysisResultCard } from '../components/AnalysisResultCard';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { MediaPreview } from '../components/MediaPreview';
import { useForensicsStore } from '../hooks/useForensicsStore';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { extractApiErrorMessage, forensicsApi } from '../services/api';
import type { AnalysisRecord } from '../types/forensics';
import { formatBytes, formatDuration, formatTimestamp } from '../utils/fileHelpers';

export const ResultsPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { analyses, getAnalysisById, session, preferences } = useForensicsStore();

  const [fetchedRecord, setFetchedRecord] = useState<AnalysisRecord | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Grad-CAM overlay visibility & opacity controls (used when backend supplies a Grad-CAM image)
  const [showGradCamOverlay, setShowGradCamOverlay] = useState(true);
  const [gradCamOpacity, setGradCamOpacity] = useState(0.65);
  const [selectedFrameIndex, setSelectedFrameIndex] = useState<number | null>(null);

  const localRecord = id ? getAnalysisById(id) : analyses[0];
  const record = localRecord || fetchedRecord;

  useEffect(() => {
    if (!id || localRecord || !session?.userId) {
      setFetchError(null);
      return;
    }

    let cancelled = false;
    const loadFromApi = async () => {
      setIsLoading(true);
      setFetchError(null);
      try {
        const remote = await forensicsApi.getAnalysis(id, preferences.apiBaseUrl);
        if (!cancelled) setFetchedRecord(remote);
      } catch (err) {
        if (!cancelled) setFetchError(extractApiErrorMessage(err));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void loadFromApi();
    return () => {
      cancelled = true;
    };
  }, [id, localRecord, session?.userId, preferences.apiBaseUrl]);

  return (
    <DashboardLayout title="Analytical Findings" breadcrumb="Findings">
      {/* Sticky Floating Case Selector Bar */}
      {analyses.length > 0 && (
        <div className="sticky top-20 sm:top-22 z-20 floating-glass rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <label htmlFor="result-record-select" className="text-xs font-medium text-slate-400 whitespace-nowrap">
              Active Case Record:
            </label>
            <select
              id="result-record-select"
              value={record?.id || ''}
              onChange={(e) => navigate(`/results/${encodeURIComponent(e.target.value)}`)}
              className="rounded-lg border border-slate-700 bg-[#080C14] px-3 py-1.5 text-xs font-mono text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 max-w-full"
            >
              {analyses.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.id} — {item.metadata.fileName} ({item.mediaType})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/history"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0A0F1A]/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <span>Complete Registry</span>
            </Link>
            <Link
              to="/analyze"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0A0F1A]/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <span>Submit New Artifact</span>
            </Link>
            {record && (
              <Link
                to={`/reports/${encodeURIComponent(record.id)}`}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap shadow-md shadow-blue-950/40"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Forensic Dossier</span>
              </Link>
            )}
          </div>
        </div>
      )}

      {isLoading ? (
        <LoadingSkeleton variant="detail" />
      ) : fetchError ? (
        <ErrorBanner title="Unable to Retrieve Examination Record" message={fetchError} />
      ) : !record ? (
        <EmptyState
          title="No Examination Record Selected"
          description="Submit an image, video, audio, or PDF artifact in the Media Examination workbench to review calibrated scores and forensic findings."
          actionLabel="Proceed to Media Examination"
          onAction={() => navigate('/analyze')}
        />
      ) : (
        <div className="space-y-6">
          {/* Primary split: Media Preview + Result Summary */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <section className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-base font-semibold text-slate-100">
                  Submitted Media Artifact
                </h2>
                <span className="font-mono text-xs text-slate-400">
                  {record.metadata.extension} · {formatBytes(record.metadata.fileSizeBytes)}
                </span>
              </div>

              <MediaPreview
                mediaType={record.mediaType}
                previewUrl={record.mediaPreviewUrl}
                fileName={record.metadata.fileName}
              />

              <dl className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800/80 text-xs">
                <div>
                  <dt className="text-slate-400">Artifact Filename</dt>
                  <dd className="mt-0.5 text-slate-200 truncate" title={record.metadata.fileName}>
                    {record.metadata.fileName}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Examination Timestamp</dt>
                  <dd className="mt-0.5 font-mono text-slate-200 tabular-nums">
                    {formatTimestamp(record.analyzedAt)}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-400">SHA-256 Cryptographic Digest</dt>
                  <dd className="mt-0.5 font-mono text-sky-300 break-all">{record.sha256Hash}</dd>
                </div>
              </dl>
            </section>

            <div className="lg:col-span-6 space-y-4">
              <AnalysisResultCard record={record} showActions={false} />
              <div className="glass-surface-subtle rounded-xl px-4 py-3 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-slate-300">Score Interpretation:</span>
                <span>
                  <strong className="text-emerald-300 font-normal">70–100 Low Risk</strong>
                  <span aria-hidden="true"> · </span>
                  <strong className="text-amber-300 font-normal">40–69 Medium Risk</strong>
                  <span aria-hidden="true"> · </span>
                  <strong className="text-rose-300 font-normal">0–39 High Risk</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Explainable AI Section */}
          <section className="glass-panel rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-4">
              <div className="flex items-start gap-3">
                <div className="h-9 w-9 rounded-lg border border-blue-500/30 bg-blue-500/12 flex items-center justify-center text-sky-400 shrink-0">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-100">
                    Explainable AI Attribution
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {record.explainability.summary}
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs text-slate-400 capitalize">
                Modality: {record.mediaType}
              </span>
            </div>

            {/* IMAGE: Reserved Grad-CAM Heatmap Region */}
            {record.mediaType === 'image' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">Grad-CAM Spatial Saliency Region</span>
                    {record.explainability.gradCamImageUrl && (
                      <div className="flex items-center gap-3">
                        <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={showGradCamOverlay}
                            onChange={(e) => setShowGradCamOverlay(e.target.checked)}
                            className="accent-blue-500"
                          />
                          <span>Overlay</span>
                        </label>
                        <input
                          type="range"
                          min={0.1}
                          max={1}
                          step={0.05}
                          value={gradCamOpacity}
                          onChange={(e) => setGradCamOpacity(Number(e.target.value))}
                          aria-label="Grad-CAM overlay opacity"
                          className="w-20 accent-blue-500"
                        />
                      </div>
                    )}
                  </div>

                  {record.explainability.gradCamImageUrl ? (
                    <div className="relative h-72 w-full rounded-xl border border-slate-800 bg-[#04060A] overflow-hidden flex items-center justify-center">
                      {record.mediaPreviewUrl && (
                        <img
                          src={record.mediaPreviewUrl}
                          alt="Base analyzed image"
                          referrerPolicy="no-referrer"
                          className="max-h-full max-w-full object-contain"
                        />
                      )}
                      {showGradCamOverlay && (
                        <img
                          src={record.explainability.gradCamImageUrl}
                          alt="Inference endpoint Grad-CAM attribution heatmap"
                          referrerPolicy="no-referrer"
                          style={{ opacity: gradCamOpacity }}
                          className="absolute inset-0 h-full w-full object-contain mix-blend-screen"
                        />
                      )}
                    </div>
                  ) : (
                    <div className="h-72 rounded-xl border border-dashed border-slate-700 bg-[#080C14]/70 p-6 flex flex-col items-center justify-center text-center">
                      <Eye className="h-8 w-8 text-sky-400/75" aria-hidden="true" />
                      <h3 className="mt-3 font-display text-sm font-semibold text-slate-100">
                        Reserved Grad-CAM Heatmap Viewport
                      </h3>
                      <p className="mt-1.5 max-w-md text-xs text-slate-400 leading-relaxed">
                        No synthetic heatmap is rendered client-side. Upon execution of spatial convolutional attribution by the inference service, the Grad-CAM activation tensor overlays directly onto the examined artifact.
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-medium text-slate-200">Spatial Attribution Breakdown</h3>
                  {record.explainability.gradCamRegions && record.explainability.gradCamRegions.length > 0 ? (
                    <div className="space-y-2.5">
                      {record.explainability.gradCamRegions.map((item) => (
                        <div key={item.region} className="rounded-lg border border-slate-800 bg-[#080C14]/75 p-3">
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-slate-200">{item.region}</span>
                            <span className="font-mono text-sky-300 tabular-nums">
                              {(item.attributionWeight * 100).toFixed(1)}%
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-blue-500 rounded-full"
                              style={{ width: `${Math.round(item.attributionWeight * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="h-72 rounded-xl border border-slate-800 bg-[#080C14]/65 p-5 flex flex-col justify-between">
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-slate-300">Expected Inference Service Explainability Contract</p>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          The FastAPI <code className="font-mono text-slate-300">GET /api/v1/analyses/{'{id}'}</code> response populates <code className="font-mono text-slate-300">explainability.gradcam_url</code> and region weights upon completion of spatial inference.
                        </p>
                      </div>
                      <div className="rounded-lg border border-slate-800 bg-[#05070B] p-3 font-mono text-[11px] text-slate-400">
                        Dimensions: {record.metadata.width ?? '—'} × {record.metadata.height ?? '—'} px
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* VIDEO: Reserved Frame Timeline & Suspicious-Frame Indicators */}
            {record.mediaType === 'video' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-200 inline-flex items-center gap-2">
                    <Film className="h-4 w-4 text-sky-400" aria-hidden="true" />
                    <span>Frame Timeline &amp; Suspicious-Frame Indicators</span>
                  </span>
                  <span className="font-mono text-slate-400 tabular-nums">
                    Duration: {formatDuration(record.metadata.durationSeconds)}
                  </span>
                </div>

                {record.explainability.videoFrames && record.explainability.videoFrames.length > 0 ? (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-slate-800 bg-[#080C14]/70 p-4 space-y-3">
                      <p className="text-xs text-slate-400">
                        Frame-level temporal anomaly timeline:
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                        {record.explainability.videoFrames.map((frame) => {
                          const isSelected = selectedFrameIndex === frame.frameIndex;
                          return (
                            <button
                              key={frame.frameIndex}
                              type="button"
                              onClick={() =>
                                setSelectedFrameIndex(isSelected ? null : frame.frameIndex)
                              }
                              className={`text-left rounded-xl border p-3 text-xs space-y-1.5 transition-all hover:-translate-y-0.5 ${
                                frame.flagged
                                  ? 'border-rose-500/35 bg-rose-950/25 text-rose-100'
                                  : 'border-slate-800 bg-[#090E18]/80 text-slate-300'
                              } ${isSelected ? 'ring-2 ring-blue-400' : ''}`}
                            >
                              <div className="flex items-center justify-between font-mono">
                                <span>F#{frame.frameIndex}</span>
                                <span>{frame.timestampSeconds.toFixed(1)}s</span>
                              </div>
                              <div className="font-mono text-sm font-semibold tabular-nums">
                                {Math.round(frame.manipulationProbability * 100)}%
                              </div>
                              <div className="flex items-center gap-1 text-[11px]">
                                {frame.flagged && (
                                  <ShieldAlert className="h-3 w-3 text-rose-400 shrink-0" aria-hidden="true" />
                                )}
                                <span>{frame.flagged ? 'Suspicious' : 'Nominal'}</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      {selectedFrameIndex !== null && (() => {
                        const chosen = record.explainability.videoFrames?.find(
                          (f) => f.frameIndex === selectedFrameIndex
                        );
                        if (!chosen) return null;
                        return (
                          <div className="rounded-xl border border-blue-500/30 bg-blue-950/25 px-4 py-2.5 text-xs text-slate-200 flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-sky-300">
                              Frame #{chosen.frameIndex} · {chosen.timestampSeconds.toFixed(2)}s
                            </span>
                            <span className="tabular-nums">
                              Manipulation Probability:{' '}
                              <strong className="font-mono">
                                {Math.round(chosen.manipulationProbability * 100)}%
                              </strong>
                              {chosen.note ? ` · ${chosen.note}` : ''}
                            </span>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                ) : (
                  <div className="h-48 rounded-xl border border-dashed border-slate-700 bg-[#080C14]/60 p-6 flex flex-col items-center justify-center text-center">
                    <Film className="h-8 w-8 text-sky-400/75" aria-hidden="true" />
                    <h3 className="mt-3 font-display text-sm font-semibold text-slate-100">
                      Reserved Temporal Frame Timeline
                    </h3>
                    <p className="mt-1.5 max-w-lg text-xs text-slate-400 leading-relaxed">
                      Awaiting inference endpoint frame-level temporal scores (<code className="font-mono text-slate-300">explainability.video_frames</code>). No synthetic frame anomaly indicators are fabricated client-side.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* AUDIO: Reserved Waveform & Spectrogram Visualisations */}
            {record.mediaType === 'audio' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="space-y-3">
                  <span className="text-xs font-medium text-slate-200 inline-flex items-center gap-2">
                    <AudioWaveform className="h-4 w-4 text-blue-400" aria-hidden="true" />
                    <span>Temporal Waveform Envelope</span>
                  </span>
                  <div className="h-56 rounded-xl border border-slate-800 bg-[#080C14]/70 p-5 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-slate-200">Acoustic Signal Metadata</p>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        PCM acoustic waveforms render within the Submitted Media Artifact viewport above when decoded from a valid WAV or MP3 submission.
                      </p>
                    </div>
                    <dl className="grid grid-cols-3 gap-3 border-t border-slate-800 pt-3 text-xs">
                      <div>
                        <dt className="text-slate-400">Duration</dt>
                        <dd className="font-mono text-slate-100 tabular-nums">
                          {formatDuration(record.metadata.durationSeconds)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Sample Rate</dt>
                        <dd className="font-mono text-slate-100 tabular-nums">
                          {record.metadata.sampleRateHz ? `${record.metadata.sampleRateHz} Hz` : '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Channels</dt>
                        <dd className="font-mono text-slate-100 tabular-nums">
                          {record.metadata.channels ?? '—'}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>

                <div className="space-y-3">
                  <span className="text-xs font-medium text-slate-200 inline-flex items-center gap-2">
                    <ScanSearch className="h-4 w-4 text-sky-400" aria-hidden="true" />
                    <span>Mel-Spectrogram Attribution Region</span>
                  </span>

                  {record.explainability.audioSpectrogramUrl ? (
                    <div className="h-56 rounded-xl border border-slate-800 bg-[#04060A] overflow-hidden flex items-center justify-center">
                      <img
                        src={record.explainability.audioSpectrogramUrl}
                        alt="Inference service acoustic mel-spectrogram attribution"
                        referrerPolicy="no-referrer"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="h-56 rounded-xl border border-dashed border-slate-700 bg-[#080C14]/70 p-6 flex flex-col items-center justify-center text-center">
                      <AudioWaveform className="h-8 w-8 text-sky-400/75" aria-hidden="true" />
                      <h3 className="mt-3 font-display text-sm font-semibold text-slate-100">
                        Reserved Spectrogram Viewport
                      </h3>
                      <p className="mt-1.5 max-w-md text-xs text-slate-400 leading-relaxed">
                        Awaiting STFT and Mel-Spectrogram visual tensors from the designated audio forensics endpoint (<code className="font-mono text-slate-300">explainability.spectrogram_url</code>).
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* PDF: Document Security & Structural Object Audit */}
            {record.mediaType === 'pdf' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5 space-y-3">
                  <span className="text-xs font-medium text-slate-200 inline-flex items-center gap-2">
                    <FileText className="h-4 w-4 text-sky-400" aria-hidden="true" />
                    <span>PDF Specification &amp; Provenance</span>
                  </span>
                  <div className="rounded-xl border border-slate-800 bg-[#080C14]/75 p-5 space-y-4">
                    <dl className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <dt className="text-slate-400">PDF Version</dt>
                        <dd className="mt-0.5 font-mono text-slate-100 tabular-nums">
                          {record.metadata.pdfDetails?.pdfVersion
                            ? `v${record.metadata.pdfDetails.pdfVersion}`
                            : 'Standard PDF'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Page Count</dt>
                        <dd className="mt-0.5 font-mono text-slate-100 tabular-nums">
                          {record.metadata.pdfDetails?.pageCount ?? 1} page(s)
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">EOF Revisions</dt>
                        <dd className="mt-0.5 font-mono text-slate-100 tabular-nums">
                          {record.metadata.pdfDetails?.revisionCount ?? 1}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Digital Signature</dt>
                        <dd className="mt-0.5 font-mono text-slate-100">
                          {record.metadata.pdfDetails?.hasDigitalSignature ? 'Detected' : 'Not Present'}
                        </dd>
                      </div>
                      <div className="col-span-2 pt-2 border-t border-slate-800/80">
                        <dt className="text-slate-400">Document Producer / Creator</dt>
                        <dd className="mt-0.5 font-mono text-sky-300 truncate">
                          {record.metadata.pdfDetails?.producer ||
                            record.metadata.pdfDetails?.creator ||
                            'Unspecified in header'}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-3">
                  <span className="text-xs font-medium text-slate-200 inline-flex items-center gap-2">
                    <ScanSearch className="h-4 w-4 text-blue-400" aria-hidden="true" />
                    <span>Binary Security &amp; Tamper Check Results</span>
                  </span>

                  {record.explainability.pdfChecks && record.explainability.pdfChecks.length > 0 ? (
                    <div className="space-y-2.5">
                      {record.explainability.pdfChecks.map((check) => {
                        const isFlagged = check.status === 'Flagged';
                        const isWarning = check.status === 'Warning';
                        return (
                          <div
                            key={check.checkName}
                            className={`rounded-xl border p-3.5 space-y-2 ${
                              isFlagged
                                ? 'border-rose-500/35 bg-rose-950/20'
                                : isWarning
                                ? 'border-amber-500/35 bg-amber-950/20'
                                : 'border-slate-800 bg-[#080C14]/75'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-medium text-slate-100">{check.checkName}</span>
                              <span
                                className={`inline-flex items-center gap-1.5 font-mono font-medium ${
                                  isFlagged
                                    ? 'text-rose-300'
                                    : isWarning
                                    ? 'text-amber-300'
                                    : 'text-emerald-300'
                                }`}
                              >
                                {isFlagged ? (
                                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : isWarning ? (
                                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                <span>{check.status}</span>
                              </span>
                            </div>
                            <p className="text-xs text-slate-400">{check.detail}</p>
                            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  isFlagged
                                    ? 'bg-rose-500'
                                    : isWarning
                                    ? 'bg-amber-500'
                                    : 'bg-blue-500'
                                }`}
                                style={{ width: `${Math.round(check.riskWeight * 100)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="h-44 rounded-xl border border-dashed border-slate-700 bg-[#080C14]/70 p-6 flex flex-col items-center justify-center text-center">
                      <FileText className="h-8 w-8 text-sky-400/75" aria-hidden="true" />
                      <p className="mt-2 text-xs text-slate-400">
                        Submit a PDF through the Examination Workbench to run object-tree and JavaScript inspection.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Evidence Summary */}
          <section className="glass-panel rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-100">
              Evidence Summary
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-300">
              {record.evidenceSummary.map((line, index) => (
                <li key={index} className="flex items-start gap-3">
                  <span className="font-mono text-xs text-blue-400 mt-1 shrink-0">
                    {String(index + 1).padStart(2, '0')}.
                  </span>
                  <span className="leading-relaxed">{line}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </DashboardLayout>
  );
};
