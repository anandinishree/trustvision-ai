import type { AnalysisRecord, MediaMetadata, MediaType } from '../types/forensics';

export interface FormatRule {
  extensions: string[];
  mimeTypes: string[];
  acceptAttr: string;
  maxSizeBytes: number;
  label: string;
}

export const MEDIA_FORMAT_RULES: Record<MediaType, FormatRule> = {
  image: {
    extensions: ['jpg', 'jpeg', 'png', 'webp'],
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    acceptAttr: '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp',
    maxSizeBytes: 25 * 1024 * 1024,
    label: 'JPG, JPEG, PNG, WEBP (max 25 MB)',
  },
  video: {
    extensions: ['mp4', 'mov'],
    mimeTypes: ['video/mp4', 'video/quicktime'],
    acceptAttr: '.mp4,.mov,video/mp4,video/quicktime',
    maxSizeBytes: 50 * 1024 * 1024,
    label: 'MP4, MOV (max 50 MB)',
  },
  audio: {
    extensions: ['wav', 'mp3'],
    mimeTypes: ['audio/wav', 'audio/x-wav', 'audio/wave', 'audio/mpeg', 'audio/mp3'],
    acceptAttr: '.wav,.mp3,audio/wav,audio/mpeg',
    maxSizeBytes: 50 * 1024 * 1024,
    label: 'WAV, MP3 (max 50 MB)',
  },
  pdf: {
    extensions: ['pdf'],
    mimeTypes: ['application/pdf'],
    acceptAttr: '.pdf,application/pdf',
    maxSizeBytes: 50 * 1024 * 1024,
    label: 'PDF (max 50 MB)',
  },
};

export function validateMediaFile(file: File, expectedType: MediaType): { valid: boolean; error?: string } {
  const rule = MEDIA_FORMAT_RULES[expectedType];
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const mime = file.type.toLowerCase();

  const extMatches = rule.extensions.includes(ext);
  const mimeMatches = mime ? rule.mimeTypes.includes(mime) : true;

  if (!extMatches || (mime && mime !== 'application/octet-stream' && !mimeMatches)) {
    return {
      valid: false,
      error: `Unsupported ${expectedType} format "${ext || mime || 'unknown'}". Accepted formats: ${rule.extensions.map((e) => e.toUpperCase()).join(', ')}.`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: 'The selected file is empty (0 bytes). Please choose a valid media file.',
    };
  }

  if (file.size > rule.maxSizeBytes) {
    return {
      valid: false,
      error: `File size (${formatBytes(file.size)}) exceeds the ${formatBytes(rule.maxSizeBytes)} upload limit for ${expectedType} inspection.`,
    };
  }

  return { valid: true };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, index);
  return `${value >= 10 || index === 0 ? value.toFixed(0) : value.toFixed(2)} ${units[index]}`;
}

export function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function formatDuration(seconds?: number): string {
  if (seconds === undefined || !Number.isFinite(seconds)) return '—';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.round((seconds % 1) * 10);
  return `${mins}:${secs.toString().padStart(2, '0')}.${ms}s`;
}

export async function computeFileSha256(file: File): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return 'sha256-unavailable-in-insecure-context';
}

const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  'guerrillamail.com',
  '10minutemail.com',
  'yopmail.com',
  'trashmail.com',
  'sharklasers.com',
  'dispostable.com',
  'getnada.com',
  'throwawaymail.com',
  'fakeinbox.com',
  'maildrop.cc',
  'example.com',
  'test.com',
]);

const PERSONAL_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'outlook.com',
  'hotmail.com',
  'yahoo.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
  'live.com',
]);

export function classifyEmailDomain(
  email: string
): { valid: boolean; classification: 'Institutional' | 'Organizational' | 'Personal' | 'Blocked'; reason: string } {
  const trimmed = email.trim().toLowerCase();
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailPattern.test(trimmed)) {
    return {
      valid: false,
      classification: 'Blocked',
      reason: 'Please enter a valid electronic mail address.',
    };
  }

  const domain = trimmed.split('@')[1] ?? '';
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    return {
      valid: false,
      classification: 'Blocked',
      reason: `Disposable or synthetic test domains (${domain}) are prohibited to prevent unverified accounts.`,
    };
  }

  if (domain.endsWith('.edu') || domain.includes('.ac.') || domain.endsWith('.gov')) {
    return {
      valid: true,
      classification: 'Institutional',
      reason: `Verified academic or governmental domain (${domain}).`,
    };
  }

  if (PERSONAL_EMAIL_DOMAINS.has(domain)) {
    return {
      valid: true,
      classification: 'Personal',
      reason: `Standard mail provider (${domain}) permitted with visual challenge verification.`,
    };
  }

  return {
    valid: true,
    classification: 'Organizational',
    reason: `Organizational domain (${domain}) recognized for investigator attestation.`,
  };
}

export async function computeStringSha256(payload: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(payload);
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return 'attestation-unavailable-in-insecure-context';
}

export async function extractClientMediaMetadata(file: File, mediaType: MediaType): Promise<MediaMetadata> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const base: MediaMetadata = {
    fileName: file.name,
    fileSizeBytes: file.size,
    mimeType: file.type || `${mediaType}/${ext || 'octet-stream'}`,
    extension: ext.toUpperCase() || 'UNKNOWN',
    lastModifiedIso: file.lastModified ? new Date(file.lastModified).toISOString() : undefined,
  };

  const objectUrl = URL.createObjectURL(file);

  try {
    if (mediaType === 'image') {
      const dims = await new Promise<{ width: number; height: number }>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
        img.onerror = () => reject(new Error('Image metadata decode failed'));
        img.src = objectUrl;
      });
      return { ...base, ...dims };
    }

    if (mediaType === 'video') {
      const dims = await new Promise<{ width: number; height: number; durationSeconds: number }>((resolve, reject) => {
        const video = document.createElement('video');
        video.preload = 'metadata';
        video.onloadedmetadata = () =>
          resolve({
            width: video.videoWidth,
            height: video.videoHeight,
            durationSeconds: video.duration,
          });
        video.onerror = () => reject(new Error('Video metadata decode failed'));
        video.src = objectUrl;
      });
      return { ...base, ...dims };
    }

    if (mediaType === 'audio') {
      const audioMeta = await new Promise<{ durationSeconds: number; sampleRateHz?: number; channels?: number }>(
        (resolve) => {
          const audio = document.createElement('audio');
          audio.preload = 'metadata';
          audio.onloadedmetadata = () => {
            resolve({ durationSeconds: audio.duration });
          };
          audio.onerror = () => resolve({ durationSeconds: 0 });
          audio.src = objectUrl;
        }
      );

      // Attempt Web Audio header inspection for sample rate and channels
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const buf = await file.arrayBuffer();
          const decoded = await ctx.decodeAudioData(buf.slice(0));
          await ctx.close();
          return {
            ...base,
            durationSeconds: decoded.duration || audioMeta.durationSeconds,
            sampleRateHz: decoded.sampleRate,
            channels: decoded.numberOfChannels,
          };
        }
      } catch {
        // Fallback to HTMLAudioElement duration
      }

      return { ...base, ...audioMeta };
    }

    if (mediaType === 'pdf') {
      const sampleCap = Math.min(file.size, 2 * 1024 * 1024);
      const rawText = await file.slice(0, sampleCap).text();
      const versionMatch = rawText.match(/%PDF-(\d+\.\d+)/);
      const pageMatches = rawText.match(/\/Type\s*\/Page\b(?!s)/g);
      const eofMatches = rawText.match(/%%EOF/g);
      const producerMatch = rawText.match(/\/Producer\s*\(([^)]{1,120})\)/);
      const creatorMatch = rawText.match(/\/Creator\s*\(([^)]{1,120})\)/);

      const hasJavaScript = /\/JavaScript\b|\/JS\b/i.test(rawText);
      const hasAutoAction = /\/OpenAction\b|\/AA\b|\/Launch\b/i.test(rawText);
      const hasEmbeddedFiles = /\/EmbeddedFile\b|\/Filespec\b/i.test(rawText);
      const hasDigitalSignature = /\/ByteRange\b|\/Type\s*\/Sig\b/i.test(rawText);
      const isEncrypted = /\/Encrypt\b/i.test(rawText);

      return {
        ...base,
        mimeType: file.type || 'application/pdf',
        pdfDetails: {
          pdfVersion: versionMatch ? versionMatch[1] : undefined,
          pageCount: pageMatches ? Math.max(1, pageMatches.length) : undefined,
          revisionCount: eofMatches ? Math.max(1, eofMatches.length) : 1,
          producer: producerMatch?.[1]?.trim(),
          creator: creatorMatch?.[1]?.trim(),
          hasJavaScript,
          hasAutoAction,
          hasEmbeddedFiles,
          hasDigitalSignature,
          isEncrypted,
        },
      };
    }
  } catch {
    return base;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }

  return base;
}

export function downloadForensicReportJson(record: AnalysisRecord): void {
  const payload = {
    reportSchema: 'TrustVision-AI-Forensic-Dossier-v1',
    exportedAt: new Date().toISOString(),
    disclaimer: record.backendConnected
      ? 'Generated from connected TrustVision AI inference backend.'
      : 'Client-side cryptographic verification only; backend ML inference pending.',
    analysisId: record.id,
    mediaType: record.mediaType,
    status: record.status,
    prediction: record.prediction,
    probabilities: {
      real: record.realProbability,
      fake: record.fakeProbability,
    },
    trustScore: record.trustScore,
    riskLevel: record.riskLevel,
    modelName: record.modelName,
    pipelineVersion: record.pipelineVersion,
    analyzedAt: record.analyzedAt,
    sha256Hash: record.sha256Hash,
    fileMetadata: record.metadata,
    evidenceSummary: record.evidenceSummary,
    explainability: record.explainability,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerBrowserDownload(blob, `trustvision-report-${record.id}.json`);
}

export function downloadForensicReportMarkdown(record: AnalysisRecord): void {
  const missingScore = record.status === 'queued' || record.status === 'processing' ? 'Processing' : 'Unavailable';
  const realPct = record.realProbability !== null ? `${(record.realProbability * 100).toFixed(1)}%` : missingScore;
  const fakePct = record.fakeProbability !== null ? `${(record.fakeProbability * 100).toFixed(1)}%` : missingScore;
  const scoreText = record.trustScore !== null ? `${record.trustScore}/100` : 'Unavailable';

  const lines = [
    `# TrustVision AI — Forensic Media Verification Report`,
    ``,
    `> **Notice:** ${
      record.backendConnected
        ? 'Verified against TrustVision AI backend inference service.'
        : 'Client-side SHA-256 & metadata extraction only. FastAPI backend inference was not connected during inspection.'
    }`,
    ``,
    `## 1. Case Identification`,
    `- **Analysis ID:** \`${record.id}\``,
    `- **Analyzed Timestamp:** ${record.analyzedAt}`,
    `- **Media Modality:** ${record.mediaType.toUpperCase()}`,
    `- **Analysis Status:** ${record.status}`,
    ``,
    `## 2. Cryptographic Provenance & File Metadata`,
    `- **File Name:** ${record.metadata.fileName}`,
    `- **SHA-256 Digest:** \`${record.sha256Hash}\``,
    `- **File Size:** ${formatBytes(record.metadata.fileSizeBytes)} (${record.metadata.fileSizeBytes} bytes)`,
    `- **MIME Type:** ${record.metadata.mimeType}`,
    record.metadata.width && record.metadata.height
      ? `- **Resolution:** ${record.metadata.width} x ${record.metadata.height} px`
      : null,
    record.metadata.durationSeconds !== undefined
      ? `- **Duration:** ${formatDuration(record.metadata.durationSeconds)}`
      : null,
    record.metadata.sampleRateHz ? `- **Sample Rate:** ${record.metadata.sampleRateHz} Hz` : null,
    record.metadata.pdfDetails?.pdfVersion
      ? `- **PDF Specification:** v${record.metadata.pdfDetails.pdfVersion} (${record.metadata.pdfDetails.pageCount ?? 1} page(s))`
      : null,
    record.metadata.pdfDetails?.producer
      ? `- **PDF Producer:** ${record.metadata.pdfDetails.producer}`
      : null,
    ``,
    `## 3. Model Assessment`,
    `- **Model Architecture:** ${record.modelName}`,
    `- **Pipeline Identifier:** ${record.pipelineVersion}`,
    `- **Prediction:** ${record.prediction}`,
    `- **Trust Score:** ${scoreText}`,
    `- **Risk Level:** ${record.riskLevel}`,
    `- **Real Probability:** ${realPct}`,
    `- **Fake Probability:** ${fakePct}`,
    ``,
    `## 4. Evidence & Explainability Summary`,
    ...record.evidenceSummary.map((item) => `- ${item}`),
    ``,
    `- **Explainability Layer Status:** ${record.explainability.summary}`,
  ].filter((line): line is string => line !== null);

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  triggerBrowserDownload(blob, `trustvision-report-${record.id}.md`);
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
