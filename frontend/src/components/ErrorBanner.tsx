import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface ErrorBannerProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({
  title = 'Request Error',
  message,
  onRetry,
  retryLabel = 'Retry',
}) => {
  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-500/30 bg-rose-950/30 px-5 py-4 text-rose-100 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <h4 className="text-sm font-semibold text-rose-200">{title}</h4>
          <p className="mt-0.5 text-sm text-rose-200/80">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-lg border border-rose-400/30 bg-rose-500/15 px-3.5 py-2 text-xs font-medium text-rose-100 hover:bg-rose-500/25 transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
};
