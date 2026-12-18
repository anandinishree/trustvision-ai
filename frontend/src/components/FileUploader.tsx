import React, { useRef, useState } from 'react';
import { FileAudio, FileImage, FileText, FileVideo, UploadCloud, X } from 'lucide-react';
import type { MediaType } from '../types/forensics';
import { formatBytes, MEDIA_FORMAT_RULES, validateMediaFile } from '../utils/fileHelpers';

interface FileUploaderProps {
  mediaType: MediaType;
  selectedFile: File | null;
  onFileSelect: (file: File | null) => void;
  onValidationError: (message: string | null) => void;
  disabled?: boolean;
}

const ICON_BY_TYPE: Record<MediaType, React.ComponentType<{ className?: string }>> = {
  image: FileImage,
  video: FileVideo,
  audio: FileAudio,
  pdf: FileText,
};

export const FileUploader: React.FC<FileUploaderProps> = ({
  mediaType,
  selectedFile,
  onFileSelect,
  onValidationError,
  disabled = false,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const rule = MEDIA_FORMAT_RULES[mediaType];
  const TypeIcon = ICON_BY_TYPE[mediaType];

  const handleIncomingFile = (file: File | undefined) => {
    if (!file) return;
    const result = validateMediaFile(file, mediaType);
    if (!result.valid) {
      onValidationError(result.error || 'Invalid file format.');
      onFileSelect(null);
      return;
    }
    onValidationError(null);
    onFileSelect(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled) return;
    const dropped = e.dataTransfer.files?.[0];
    handleIncomingFile(dropped);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    handleIncomingFile(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={`Upload ${mediaType} file for forensic inspection`}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={handleDrop}
        className={`relative rounded-xl border border-dashed p-8 text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
          disabled
            ? 'border-slate-800 bg-slate-900/40 opacity-60 cursor-not-allowed'
            : isDragging
            ? 'border-blue-400 bg-blue-500/12'
            : 'border-slate-700 bg-[#080C14]/70 hover:border-blue-500/50 hover:bg-[#0A101B]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={rule.acceptAttr}
          onChange={handleInputChange}
          disabled={disabled}
          className="sr-only"
        />

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-blue-500/25 bg-blue-500/10 text-blue-400">
          <UploadCloud className="h-6 w-6" aria-hidden="true" />
        </div>

        <p className="mt-4 font-display text-base font-semibold text-slate-100">
          Select or drag{' '}
          {mediaType === 'video'
            ? 'a video'
            : mediaType === 'pdf'
            ? 'a PDF document'
            : `an ${mediaType}`}{' '}
          artifact for examination
        </p>
        <p className="mt-1.5 text-xs text-slate-400">
          Permitted specifications: <span className="font-mono text-slate-300">{rule.label}</span>
        </p>
      </div>

      {selectedFile && (
        <div className="glass-surface-subtle rounded-xl px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-lg border border-blue-500/30 bg-blue-500/12 flex items-center justify-center text-blue-400 shrink-0">
              <TypeIcon className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-100 truncate">{selectedFile.name}</p>
              <p className="text-xs text-slate-400 tabular-nums">
                {formatBytes(selectedFile.size)} <span aria-hidden="true">·</span> {selectedFile.type || mediaType.toUpperCase()}
              </p>
            </div>
          </div>

          {!disabled && (
            <button
              type="button"
              onClick={() => {
                onFileSelect(null);
                onValidationError(null);
              }}
              aria-label="Remove selected file"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/70 text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors shrink-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
