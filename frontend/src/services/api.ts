import axios, { type AxiosInstance, type AxiosProgressEvent } from 'axios';
import { getAuthToken } from './localAuth';
import type {
  AnalysisRecord,
  AnalysisStatus,
  ApiHealthResponse,
  ApiUploadResponse,
  MediaType,
  PredictionLabel,
  RiskLevel,
} from '../types/forensics';

const DEFAULT_BASE_URL = import.meta.env.PROD ? '' : import.meta.env.VITE_API_BASE_URL || '';

function createClient(baseURL: string): AxiosInstance {
  return axios.create({
    baseURL: baseURL.replace(/\/+$/, ''),
    timeout: 30000,
    headers: {
      Accept: 'application/json',
      ...(getAuthToken() ? { Authorization: `Bearer ${getAuthToken()}` } : {}),
    },
  });
}

export interface RawBackendAnalysis {
  analysis_id?: string;
  id?: string;
  media_type?: MediaType;
  status?: AnalysisStatus;
  prediction?: string;
  real_probability?: number | null;
  fake_probability?: number | null;
  trust_score?: number | null;
  score_basis?: string | null;
  risk_level?: string;
  model_name?: string;
  pipeline_version?: string;
  analyzed_at?: string;
  created_at?: string;
  processing_time_ms?: number;
  sha256_hash?: string;
  file_hash?: string;
  metadata?: Record<string, unknown>;
  evidence_summary?: string[];
  explainability?: {
    summary?: string;
    is_available?: boolean;
    gradcam_url?: string;
    gradcam_regions?: Array<{ region: string; attribution_weight: number }>;
    video_frames?: Array<{
      frame_index: number;
      timestamp_seconds: number;
      manipulation_probability: number;
      flagged: boolean;
      note?: string;
    }>;
    spectrogram_url?: string;
    audio_anomaly_bands?: Array<{
      band_label: string;
      start_sec: number;
      end_sec: number;
      score: number;
    }>;
    pdf_checks?: Array<{ check_name: string; status: 'Pass' | 'Warning' | 'Flagged'; detail: string; risk_weight: number }>;
  };
  error?: string;
}

function normalizePrediction(value?: string): PredictionLabel {
  const normalized = (value || '').toLowerCase();
  if (normalized === 'real' || normalized === 'authentic') return 'Real';
  if (normalized === 'fake' || normalized === 'manipulated' || normalized === 'deepfake') return 'Fake';
  if (normalized === 'pending' || normalized === 'pending backend') return 'Pending Backend';
  return 'Inconclusive';
}

function normalizeRiskLevel(value?: string): RiskLevel {
  const normalized = (value || '').toLowerCase();
  if (normalized === 'low') return 'Low';
  if (normalized === 'medium') return 'Medium';
  if (normalized === 'high') return 'High';
  return 'Inconclusive';
}

export function mapBackendAnalysisToRecord(raw: RawBackendAnalysis, previewUrl?: string): AnalysisRecord {
  const meta = (raw.metadata || {}) as Record<string, unknown>;
  const explain = raw.explainability;

  return {
    id: raw.analysis_id || raw.id || `TV-${Date.now()}`,
    mediaType: raw.media_type || 'image',
    status: raw.status || 'completed',
    prediction: normalizePrediction(raw.prediction),
    realProbability: typeof raw.real_probability === 'number' ? raw.real_probability : null,
    fakeProbability: typeof raw.fake_probability === 'number' ? raw.fake_probability : null,
    trustScore: typeof raw.trust_score === 'number' ? raw.trust_score : null,
    scoreBasis: raw.score_basis || undefined,
    riskLevel: normalizeRiskLevel(raw.risk_level),
    modelName: raw.model_name || 'TrustVision Backend Model',
    pipelineVersion: raw.pipeline_version || 'FastAPI v1',
    analyzedAt: raw.analyzed_at || raw.created_at || new Date().toISOString(),
    processingTimeMs: raw.processing_time_ms,
    sha256Hash: raw.sha256_hash || raw.file_hash || 'Pending server digest',
    metadata: {
      fileName: String(meta.file_name || meta.fileName || 'uploaded_media'),
      fileSizeBytes: Number(meta.file_size_bytes || meta.fileSizeBytes || 0),
      mimeType: String(meta.mime_type || meta.mimeType || 'application/octet-stream'),
      extension: String(meta.extension || 'BIN'),
      width: typeof meta.width === 'number' ? meta.width : undefined,
      height: typeof meta.height === 'number' ? meta.height : undefined,
      durationSeconds: typeof meta.duration_seconds === 'number' ? meta.duration_seconds : undefined,
      sampleRateHz: typeof meta.sample_rate_hz === 'number' ? meta.sample_rate_hz : undefined,
      channels: typeof meta.channels === 'number' ? meta.channels : undefined,
      pdfDetails: meta.pdf_details && typeof meta.pdf_details === 'object' ? (() => {
        const p = meta.pdf_details as Record<string, unknown>;
        return {
          pdfVersion: typeof p.pdf_version === 'string' ? p.pdf_version : undefined,
          pageCount: typeof p.page_count === 'number' ? p.page_count : undefined,
          hasJavaScript: Boolean(p.has_javascript), hasAutoAction: Boolean(p.has_auto_action),
          hasEmbeddedFiles: Boolean(p.has_embedded_files), hasDigitalSignature: Boolean(p.has_digital_signature),
          isEncrypted: Boolean(p.is_encrypted),
        };
      })() : undefined,
    },
    mediaPreviewUrl: previewUrl,
    evidenceSummary: Array.isArray(raw.evidence_summary)
      ? raw.evidence_summary
      : ['Analysis returned by FastAPI forensics service.'],
    explainability: {
      isAvailable: Boolean(explain?.is_available),
      summary:
        explain?.summary ||
        'Explainability output returned by the backend inference service.',
      gradCamImageUrl: explain?.gradcam_url,
      gradCamRegions: explain?.gradcam_regions?.map((r) => ({
        region: r.region,
        attributionWeight: r.attribution_weight,
      })),
      videoFrames: explain?.video_frames?.map((f) => ({
        frameIndex: f.frame_index,
        timestampSeconds: f.timestamp_seconds,
        manipulationProbability: f.manipulation_probability,
        flagged: f.flagged,
        note: f.note,
      })),
      pdfChecks: explain?.pdf_checks?.map((c) => ({
        checkName: c.check_name, status: c.status, detail: c.detail, riskWeight: c.risk_weight,
      })),
      audioSpectrogramUrl: explain?.spectrogram_url,
      audioAnomalyBands: explain?.audio_anomaly_bands?.map((b) => ({
        bandLabel: b.band_label,
        startSec: b.start_sec,
        endSec: b.end_sec,
        score: b.score,
      })),
    },
    backendConnected: true,
    errorMessage: raw.error,
  };
}

export const forensicsApi = {
  async checkHealth(baseUrl: string = DEFAULT_BASE_URL): Promise<ApiHealthResponse> {
    const client = createClient(baseUrl);
    // Free Render instances can take about a minute to wake up.
    const { data } = await client.get<ApiHealthResponse>('/api/v1/health', { timeout: 75000 });
    return data;
  },

  async uploadAnalysis(
    file: File,
    mediaType: MediaType,
    options?: {
      baseUrl?: string;
      sha256Hash?: string;
      onUploadProgress?: (percent: number) => void;
    }
  ): Promise<ApiUploadResponse> {
    const client = createClient(options?.baseUrl || DEFAULT_BASE_URL);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('media_type', mediaType);
    if (options?.sha256Hash) {
      formData.append('sha256_hash', options.sha256Hash);
    }

    const { data } = await client.post<ApiUploadResponse>('/api/v1/analyses', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (evt: AxiosProgressEvent) => {
        if (evt.total && options?.onUploadProgress) {
          options.onUploadProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      },
    });

    return data;
  },

  async getAnalysis(analysisId: string, baseUrl: string = DEFAULT_BASE_URL, previewUrl?: string): Promise<AnalysisRecord> {
    const client = createClient(baseUrl);
    const { data } = await client.get<RawBackendAnalysis>(`/api/v1/analyses/${encodeURIComponent(analysisId)}`);
    return mapBackendAnalysisToRecord(data, previewUrl);
  },

  async listAnalyses(
    params?: { media_type?: MediaType; status?: AnalysisStatus; limit?: number },
    baseUrl: string = DEFAULT_BASE_URL
  ): Promise<AnalysisRecord[]> {
    const client = createClient(baseUrl);
    const { data } = await client.get<RawBackendAnalysis[] | { items: RawBackendAnalysis[] }>('/api/v1/analyses', {
      params,
    });
    const list = Array.isArray(data) ? data : data.items || [];
    return list.map((item) => mapBackendAnalysisToRecord(item));
  },

  async deleteAnalysis(analysisId: string, baseUrl: string = DEFAULT_BASE_URL): Promise<void> {
    await createClient(baseUrl).delete(`/api/v1/analyses/${encodeURIComponent(analysisId)}`);
  },

  async pollAnalysisUntilComplete(
    analysisId: string,
    options?: {
      baseUrl?: string;
      previewUrl?: string;
      intervalMs?: number;
      maxAttempts?: number;
      signal?: AbortSignal;
      onStatusChange?: (status: AnalysisStatus, attempt: number) => void;
    }
  ): Promise<AnalysisRecord> {
    const intervalMs = options?.intervalMs ?? 1500;
    const maxAttempts = options?.maxAttempts ?? 40;
    const baseUrl = options?.baseUrl || DEFAULT_BASE_URL;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (options?.signal?.aborted) {
        throw new Error('Analysis polling cancelled.');
      }

      const record = await this.getAnalysis(analysisId, baseUrl, options?.previewUrl);
      options?.onStatusChange?.(record.status, attempt);

      if (record.status === 'completed' || record.status === 'failed') {
        return record;
      }

      await new Promise<void>((resolve, reject) => {
        const timer = window.setTimeout(resolve, intervalMs);
        options?.signal?.addEventListener(
          'abort',
          () => {
            window.clearTimeout(timer);
            reject(new Error('Analysis polling cancelled.'));
          },
          { once: true }
        );
      });
    }

    throw new Error('Analysis timed out while polling the backend.');
  },
};

export function extractApiErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    if (!err.response) {
      return 'Unable to reach the TrustVision FastAPI backend. Verify the server is running before submitting media.';
    }
    const detail = (err.response.data as { detail?: string; message?: string } | undefined)?.detail
      || (err.response.data as { message?: string } | undefined)?.message;
    return detail || `Backend returned HTTP ${err.response.status}.`;
  }
  if (err instanceof Error) return err.message;
  return 'An unexpected error occurred during the request.';
}
