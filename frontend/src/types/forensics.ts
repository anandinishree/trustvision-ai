export type MediaType = 'image' | 'video' | 'audio' | 'pdf';

export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Inconclusive';

export type PredictionLabel = 'Real' | 'Fake' | 'Inconclusive' | 'Pending Backend';

export type AnalysisStatus = 'queued' | 'processing' | 'completed' | 'failed';

export interface PdfStructuralMetadata {
  pdfVersion?: string;
  pageCount?: number;
  revisionCount?: number;
  producer?: string;
  creator?: string;
  hasJavaScript?: boolean;
  hasAutoAction?: boolean;
  hasEmbeddedFiles?: boolean;
  hasDigitalSignature?: boolean;
  isEncrypted?: boolean;
  entropyBitsPerByte?: number;
}

export interface MediaMetadata {
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  extension: string;
  width?: number;
  height?: number;
  durationSeconds?: number;
  sampleRateHz?: number;
  channels?: number;
  lastModifiedIso?: string;
  pdfDetails?: PdfStructuralMetadata;
}

export interface VideoFrameIndicator {
  frameIndex: number;
  timestampSeconds: number;
  manipulationProbability: number;
  flagged: boolean;
  note?: string;
}

export interface PdfSecurityCheckItem {
  checkName: string;
  status: 'Pass' | 'Warning' | 'Flagged';
  detail: string;
  riskWeight: number;
}

export interface ExplainabilityPayload {
  summary: string;
  isAvailable: boolean;
  gradCamImageUrl?: string;
  gradCamRegions?: Array<{
    region: string;
    attributionWeight: number;
  }>;
  videoFrames?: VideoFrameIndicator[];
  audioSpectrogramUrl?: string;
  audioAnomalyBands?: Array<{
    bandLabel: string;
    startSec: number;
    endSec: number;
    score: number;
  }>;
  pdfChecks?: PdfSecurityCheckItem[];
}

export interface AnalysisRecord {
  id: string;
  mediaType: MediaType;
  status: AnalysisStatus;
  prediction: PredictionLabel;
  realProbability: number | null; // 0 to 1, null if awaiting real backend inference
  fakeProbability: number | null; // 0 to 1, null if awaiting real backend inference
  trustScore: number | null; // 0 to 100, null if awaiting real backend inference
  scoreBasis?: string;
  riskLevel: RiskLevel;
  modelName: string;
  pipelineVersion: string;
  analyzedAt: string; // ISO 8601
  processingTimeMs?: number;
  sha256Hash: string;
  metadata: MediaMetadata;
  mediaPreviewUrl?: string;
  evidenceSummary: string[];
  explainability: ExplainabilityPayload;
  backendConnected: boolean;
  errorMessage?: string;
}

export interface ApiUploadResponse {
  analysis_id: string;
  status: AnalysisStatus;
  message?: string;
}

export interface ApiHealthResponse {
  status: 'ok' | 'healthy' | 'degraded';
  version?: string;
  models_loaded?: boolean;
  timestamp?: string;
}

export interface ResearcherProfile {
  fullName: string;
  role: string;
  institution: string;
  email: string;
  avatarUrl: string;
}

export interface AppPreferences {
  apiBaseUrl: string;
  defaultReportFormat: 'json' | 'markdown';
  autoComputeSha256: boolean;
  reducedMotion: boolean;
}

export interface AuthenticatedSession {
  userId: string;
  username: string;
  fullName: string;
  email: string;
  institution: string;
  role: string;
}

