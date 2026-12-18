import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  Loader2,
  ScanSearch,
  Shield,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CyberPageLoader } from '../components/CyberPageLoader';
import { ErrorBanner } from '../components/ErrorBanner';
import { FileUploader } from '../components/FileUploader';
import { MediaPreview } from '../components/MediaPreview';
import { useForensicsStore } from '../hooks/useForensicsStore';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { extractApiErrorMessage, forensicsApi } from '../services/api';
import type { MediaMetadata, MediaType } from '../types/forensics';
import {
  computeFileSha256,
  extractClientMediaMetadata,
  formatBytes,
  formatDuration,
  MEDIA_FORMAT_RULES,
} from '../utils/fileHelpers';

const TABS: Array<{ id: MediaType; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'image', label: 'Image Examination', icon: FileImage },
  { id: 'video', label: 'Video Examination', icon: FileVideo },
  { id: 'audio', label: 'Audio Examination', icon: FileAudio },
  { id: 'pdf', label: 'PDF Examination', icon: FileText },
];

const SCANNER_PASSES = ['File validation', 'Secure upload', 'Backend model inference', 'Save result to SQLite'];

export const AnalyzePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { preferences, addOrUpdateAnalysis } = useForensicsStore();

  const initialTab: MediaType = 'image';

  const [activeTab, setActiveTab] = useState<MediaType>(initialTab);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(undefined);
  const [metadata, setMetadata] = useState<MediaMetadata | null>(null);
  const [sha256Hash, setSha256Hash] = useState<string>('');
  const [isHashing, setIsHashing] = useState(false);

  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const [scanPassIndex, setScanPassIndex] = useState(0);
  const [stageMessage, setStageMessage] = useState('');

  const abortRef = useRef<AbortController | null>(null);

  // Clean up object URL when file changes
  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(undefined);
      setMetadata(null);
      setSha256Hash('');
      return;
    }

    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);

    let cancelled = false;
    const inspectFile = async () => {
      setIsHashing(true);
      try {
        const [meta, digest] = await Promise.all([
          extractClientMediaMetadata(selectedFile, activeTab),
          preferences.autoComputeSha256 ? computeFileSha256(selectedFile) : Promise.resolve('Disabled in settings'),
        ]);
        if (!cancelled) {
          setMetadata(meta);
          setSha256Hash(digest);
        }
      } finally {
        if (!cancelled) setIsHashing(false);
      }
    };

    void inspectFile();

    return () => {
      cancelled = true;
      // Note: Do not revoke if navigating to ResultsPage with same blob URL during this session;
      // only revoke when replacing file inside AnalyzePage before submission.
    };
  }, [selectedFile, activeTab, preferences.autoComputeSha256]);

  useEffect(() => {
    const param = searchParams.get('tab');
    if (param && param !== 'image' && !isProcessing) {
      setSearchParams({ tab: 'image' }, { replace: true });
      setActiveTab('image');
    } else if (param === 'image' && param !== activeTab && !isProcessing) {
      setActiveTab('image');
      setSelectedFile(null);
      setValidationError(null);
      setSubmitError(null);
    }
  }, [searchParams, activeTab, isProcessing, setSearchParams]);

  const handleTabChange = (tab: MediaType) => {
    if (isProcessing) return;
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
    setSelectedFile(null);
    setValidationError(null);
    setSubmitError(null);
    setProgressPercent(0);
    setScanPassIndex(0);
    setStageMessage('');
  };

  const handleAnalyze = async () => {
    if (!selectedFile || !metadata) return;

    setSubmitError(null);
    setIsProcessing(true);
    setProgressPercent(12);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const digest = sha256Hash && sha256Hash !== 'Disabled in settings'
        ? sha256Hash
        : await computeFileSha256(selectedFile);

      setStageMessage('Uploading media payload to FastAPI backend...');
      const uploadResp = await forensicsApi.uploadAnalysis(selectedFile, activeTab, {
        baseUrl: preferences.apiBaseUrl,
        sha256Hash: digest,
        onUploadProgress: (pct) => {
          setProgressPercent(Math.max(15, Math.min(60, Math.round(pct * 0.6))));
        },
      });

      setProgressPercent(70);
      setStageMessage(`Analysis queued (${uploadResp.analysis_id}). Polling backend inference status...`);

        const completedRecord = await forensicsApi.pollAnalysisUntilComplete(uploadResp.analysis_id, {
          baseUrl: preferences.apiBaseUrl,
          previewUrl,
          signal: controller.signal,
          onStatusChange: (status, attempt) => {
            setProgressPercent(Math.min(95, 70 + attempt * 3));
            setStageMessage(`Backend status: ${status} (poll #${attempt})...`);
          },
        });

      await addOrUpdateAnalysis(completedRecord);
      setProgressPercent(100);
      navigate(`/results/${encodeURIComponent(completedRecord.id)}`);
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setSubmitError(extractApiErrorMessage(err));
    } finally {
      setIsProcessing(false);
      abortRef.current = null;
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    setIsProcessing(false);
    setProgressPercent(0);
    setScanPassIndex(0);
    setStageMessage('');
  };

  return (
    <DashboardLayout title="Media Examination Workbench" breadcrumb="Media Examination">
      {/* Modality Tabs */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Media analysis modality"
          className="inline-flex rounded-2xl border border-slate-800 bg-slate-900/75 p-1 self-start overflow-x-auto max-w-full"
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={active}
                disabled={isProcessing || id !== 'image'}
                onClick={() => handleTabChange(id)}
                className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="analyze-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-blue-600 shadow-sm"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-slate-500">Only image inference is enabled in the current backend phase. Video, audio, and PDF analysis are unavailable.</p>
      </div>

      {/* Formal 3-stage procedure indicator */}
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
        <li className={`rounded-2xl border px-4 py-2.5 flex items-center gap-2.5 ${!selectedFile ? 'border-blue-500/40 bg-blue-500/10 text-slate-100' : 'border-slate-800 bg-[#080C14]/70 text-slate-400'}`}>
          <span className="font-mono font-semibold text-blue-400">01.</span>
          <span>Select a valid {activeTab} artifact</span>
        </li>
        <li className={`rounded-2xl border px-4 py-2.5 flex items-center gap-2.5 ${selectedFile && !isProcessing ? 'border-blue-500/40 bg-blue-500/10 text-slate-100' : 'border-slate-800 bg-[#080C14]/70 text-slate-400'}`}>
          <span className="font-mono font-semibold text-sky-400">02.</span>
          <span>Verify preview and SHA-256 digest</span>
        </li>
        <li className={`rounded-2xl border px-4 py-2.5 flex items-center gap-2.5 ${isProcessing ? 'border-blue-500/40 bg-blue-500/10 text-slate-100' : 'border-slate-800 bg-[#080C14]/70 text-slate-400'}`}>
          <span className="font-mono font-semibold text-sky-400">03.</span>
          <span>Execute examination and review dossier</span>
        </li>
      </ol>

      {(validationError || submitError) && (
        <ErrorBanner
          title={validationError ? 'Artifact Validation Error' : 'Examination Submission Failed'}
          message={validationError || submitError || ''}
          onRetry={submitError ? () => void handleAnalyze() : undefined}
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Upload & Controls */}
        <section className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100 capitalize">
              {activeTab} Artifact Submission
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Permitted container specifications: {MEDIA_FORMAT_RULES[activeTab].label}
            </p>
          </div>

          <FileUploader
            mediaType={activeTab}
            selectedFile={selectedFile}
            onFileSelect={setSelectedFile}
            onValidationError={setValidationError}
            disabled={isProcessing}
          />

          {selectedFile && metadata && (
            <div className="rounded-xl border border-slate-800 bg-[#080C14]/75 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                <Shield className="h-4 w-4 text-blue-400" aria-hidden="true" />
                <span>Client-Side Cryptographic &amp; Technical Inspection</span>
              </div>

              <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
                <div>
                  <dt className="text-slate-400">File Size</dt>
                  <dd className="mt-0.5 font-mono text-slate-100 tabular-nums">
                    {formatBytes(metadata.fileSizeBytes)} ({metadata.fileSizeBytes.toLocaleString()} B)
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Format &amp; MIME</dt>
                  <dd className="mt-0.5 font-mono text-slate-100">
                    {metadata.extension} · {metadata.mimeType}
                  </dd>
                </div>
                {metadata.width && metadata.height && (
                  <div>
                    <dt className="text-slate-400">Dimensions</dt>
                    <dd className="mt-0.5 font-mono text-slate-100 tabular-nums">
                      {metadata.width} × {metadata.height} px
                    </dd>
                  </div>
                )}
                {metadata.durationSeconds !== undefined && (
                  <div>
                    <dt className="text-slate-400">Duration</dt>
                    <dd className="mt-0.5 font-mono text-slate-100 tabular-nums">
                      {formatDuration(metadata.durationSeconds)}
                    </dd>
                  </div>
                )}
                {metadata.sampleRateHz && (
                  <div>
                    <dt className="text-slate-400">Sample Rate / Channels</dt>
                    <dd className="mt-0.5 font-mono text-slate-100 tabular-nums">
                      {metadata.sampleRateHz} Hz · {metadata.channels ?? 1} ch
                    </dd>
                  </div>
                )}
                {metadata.pdfDetails && (
                  <>
                    <div>
                      <dt className="text-slate-400">PDF Spec &amp; Pages</dt>
                      <dd className="mt-0.5 font-mono text-slate-100 tabular-nums">
                        {metadata.pdfDetails.pdfVersion ? `v${metadata.pdfDetails.pdfVersion}` : 'PDF'} ·{' '}
                        {metadata.pdfDetails.pageCount ?? 1} page(s)
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Revisions &amp; Scripts</dt>
                      <dd className="mt-0.5 font-mono text-slate-100 tabular-nums">
                        {metadata.pdfDetails.revisionCount ?? 1} EOF ·{' '}
                        {metadata.pdfDetails.hasJavaScript ? 'JS Detected' : 'No JS'}
                      </dd>
                    </div>
                  </>
                )}
              </dl>

              <div className="pt-2 border-t border-slate-800/80">
                <p className="text-[11px] text-slate-400">SHA-256 Digest</p>
                <p className="mt-0.5 font-mono text-xs text-sky-300 break-all">
                  {isHashing ? 'Computing SHA-256 digest...' : sha256Hash}
                </p>
              </div>
            </div>
          )}

          {isProcessing && (
            <div className="space-y-3" aria-live="polite">
              <CyberPageLoader
                variant="banner"
                title="Forensic Scanner Running"
                subtitle={stageMessage || 'Inspecting binary container and structural signatures...'}
              />
              <div className="rounded-xl border border-blue-500/30 bg-[#091224]/75 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 font-medium text-sky-300">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>{stageMessage || 'Scanning artifact...'}</span>
                  </span>
                  <span className="font-mono text-sky-200 tabular-nums">{progressPercent}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-400 transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
                  {SCANNER_PASSES.map((label, idx) => {
                    const stepNum = idx + 1;
                    const done = scanPassIndex > stepNum || progressPercent === 100;
                    const active = scanPassIndex === stepNum && progressPercent < 100;
                    return (
                      <li
                        key={label}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 ${
                          done
                            ? 'border-emerald-500/30 bg-emerald-950/20 text-emerald-300'
                            : active
                            ? 'border-blue-500/40 bg-blue-950/25 text-sky-200'
                            : 'border-slate-800 bg-[#080C14]/70 text-slate-500'
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                        ) : active ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400 shrink-0" aria-hidden="true" />
                        ) : (
                          <span className="font-mono text-[10px] text-slate-500 shrink-0">
                            0{stepNum}
                          </span>
                        )}
                        <span className="truncate">{label}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            {isProcessing && (
              <button
                type="button"
                onClick={handleCancel}
                className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              disabled={!selectedFile || isProcessing || isHashing}
              onClick={() => void handleAnalyze()}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shadow-lg shadow-blue-950/50"
            >
              <ScanSearch className="h-4 w-4" aria-hidden="true" />
              <span>{isProcessing ? 'Examining Artifact...' : 'Execute Forensic Examination'}</span>
            </button>
          </div>
        </section>

        {/* Live Media Preview */}
        <section className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Artifact Inspection Viewport
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {selectedFile
                ? 'Client-side structural preview rendered prior to backend dispatch.'
                : `Select a compliant ${activeTab} artifact to inspect its preview and cryptographic metadata.`}
            </p>
          </div>

          {selectedFile ? (
            <MediaPreview
              mediaType={activeTab}
              previewUrl={previewUrl}
              file={selectedFile}
              fileName={selectedFile.name}
              scanning={isProcessing}
            />
          ) : (
            <div className="h-72 rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 flex flex-col items-center justify-center p-6 text-center">
              <p className="text-sm font-medium text-slate-300">No {activeTab} artifact selected</p>
              <p className="mt-1 text-xs text-slate-500 max-w-xs">
                Submit a media artifact in the adjacent panel to inspect visual frames, acoustic waveforms, and SHA-256 provenance.
              </p>
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
};
