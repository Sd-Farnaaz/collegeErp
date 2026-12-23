import { useRef, useState } from 'react';
import { UploadCloud, FileText, X, Info } from 'lucide-react';
import { formatFileSize } from '@/utils/format';
import { cn } from '@/utils/cn';

export interface SelectedDemoFile {
  name: string;
  size: string;
  type: string;
}

export function FileUploadDemo({
  label = 'Attach Supporting File',
  accept = '.pdf,.doc,.docx,.pptx,.png,.jpg,.zip',
  maxSizeMb = 10,
  value,
  onChange,
  error,
}: {
  label?: string;
  accept?: string;
  maxSizeMb?: number;
  value: SelectedDemoFile | null;
  onChange: (file: SelectedDemoFile | null) => void;
  error?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (file.size > maxSizeMb * 1024 * 1024) {
      setLocalError(`File exceeds ${maxSizeMb} MB limit.`);
      return;
    }
    setLocalError(null);
    onChange({
      name: file.name,
      size: formatFileSize(file.size),
      type: file.type || 'document',
    });
  };

  return (
    <div>
      {label && <p className="block text-xs font-medium text-ink mb-1.5">{label}</p>}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      {!value ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={cn(
            'w-full flex flex-col items-center justify-center gap-1.5 py-5 px-4 rounded-lg border border-dashed border-border-strong bg-ivory/60 hover:bg-sage-soft/60 hover:border-secondary/60 transition-colors cursor-pointer text-center',
            (error || localError) && 'border-danger',
          )}
        >
          <UploadCloud className="h-5 w-5 text-secondary" />
          <p className="text-xs font-medium text-ink">Click to choose a local file</p>
          <p className="text-[11px] text-muted">
            Accepted: {accept} · Max {maxSizeMb} MB
          </p>
        </button>
      ) : (
        <div className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border bg-sage-soft/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="h-4 w-4 text-forest shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-ink truncate">{value.name}</p>
              <p className="text-[11px] text-muted">{value.size} · Simulated local upload</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onChange(null);
              if (inputRef.current) inputRef.current.value = '';
            }}
            className="p-1 rounded-md text-muted hover:text-danger hover:bg-danger-soft cursor-pointer"
            aria-label="Remove selected file"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      <div className="flex items-center gap-1.5 mt-1.5 text-[11px] text-muted">
        <Info className="h-3.5 w-3.5 shrink-0 text-secondary" />
        <span>Demo mode: file metadata is saved in browser storage; no cloud upload occurs.</span>
      </div>
      {(error || localError) && <p className="mt-1 text-xs text-danger">{error || localError}</p>}
    </div>
  );
}
