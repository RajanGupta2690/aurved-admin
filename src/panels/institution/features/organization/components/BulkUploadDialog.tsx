import { useRef, useState } from 'react';
import { X, Upload, AlertCircle, CheckCircle } from 'lucide-react';
import type { ZodType } from 'zod';
import Button from '../../../../../shared/ui/Button';
import { cn } from '../../../../../shared/ui/cn';

interface BulkUploadDialogProps {
  isOpen: boolean;
  title: string;
  schema: ZodType;
  onClose: () => void;
  onImport: (records: Array<Record<string, unknown>>) => Promise<void>;
  isLoading?: boolean;
}

interface ParsedRecord {
  rowIndex: number;
  record: Record<string, unknown>;
  isValid: boolean;
  error?: string;
}

export default function BulkUploadDialog({
  isOpen,
  title,
  schema,
  onClose,
  onImport,
  isLoading = false,
}: BulkUploadDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [parsedRecords, setParsedRecords] = useState<ParsedRecord[]>([]);
  const [isDragActive, setIsDragActive] = useState(false);

  const parseCSV = (text: string): Array<Record<string, unknown>> => {
    const lines = text.split('\n');
    const headers = lines[0]?.split(',').map((h) => h.trim()) || [];
    const records: Array<Record<string, unknown>> = [];

    for (let i = 1; i < lines.length; i++) {
      if (!lines[i]?.trim()) continue;
      const values = lines[i]!.split(',').map((v) => v.trim());
      const record: Record<string, unknown> = {};
      headers.forEach((header, idx) => {
        record[header] = values[idx] || '';
      });
      records.push(record);
    }

    return records;
  };

  const validateAndParse = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const records = parseCSV(text);
        const validated: ParsedRecord[] = records.map((record, idx) => {
          try {
            schema.parse(record);
            return { rowIndex: idx + 2, record, isValid: true };
          } catch (err) {
            return {
              rowIndex: idx + 2,
              record,
              isValid: false,
              error: err instanceof Error ? err.message : 'Validation failed',
            };
          }
        });
        setParsedRecords(validated);
      } catch (err) {
        console.error('Error parsing CSV:', err);
      }
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      validateAndParse(file);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      validateAndParse(file);
    }
  };

  const validRecords = parsedRecords.filter((r) => r.isValid);
  const invalidRecords = parsedRecords.filter((r) => !r.isValid);

  const handleImport = async () => {
    try {
      await onImport(validRecords.map((r) => r.record));
      setParsedRecords([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      onClose();
    } catch (err) {
      console.error('Import failed:', err);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="bg-white rounded-lg shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-labelledby="upload-title"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-warm-200">
          <h2 id="upload-title" className="text-lg font-semibold text-charcoal-900">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-warm-100 rounded focus:outline-2 focus:outline-offset-2 focus:outline-primary-700"
            aria-label="Close dialog"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Upload Area */}
          {parsedRecords.length === 0 && (
            <div
              className={cn(
                'border-2 border-dashed rounded-lg p-8 text-center transition-colors',
                isDragActive
                  ? 'border-primary-700 bg-primary-50'
                  : 'border-warm-300 bg-warm-50'
              )}
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
            >
              <Upload className="mx-auto mb-3 text-primary-700" size={32} aria-hidden="true" />
              <p className="text-sm font-medium text-charcoal-900 mb-1">
                Drag and drop files here, or click to select
              </p>
              <p className="text-xs text-charcoal-600 mb-4">CSV format, up to 10MB</p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
                aria-label="Upload CSV file"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-secondary"
              >
                Select File
              </button>
            </div>
          )}

          {/* Preview */}
          {parsedRecords.length > 0 && (
            <div className="space-y-4">
              {/* Summary */}
              <div className="flex gap-4">
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle size={18} className="text-success-600" aria-hidden="true" />
                  <span>
                    <strong>{validRecords.length}</strong> valid records
                  </span>
                </div>
                {invalidRecords.length > 0 && (
                  <div className="flex items-center gap-2 text-sm">
                    <AlertCircle size={18} className="text-danger-600" aria-hidden="true" />
                    <span>
                      <strong>{invalidRecords.length}</strong> invalid records
                    </span>
                  </div>
                )}
              </div>

              {/* Valid Records Preview */}
              {validRecords.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-charcoal-900">Valid Records</h3>
                  <div className="max-h-48 overflow-y-auto border border-warm-200 rounded-lg">
                    {validRecords.slice(0, 10).map((item) => (
                      <div
                        key={`${item.rowIndex}`}
                        className="px-4 py-2 border-b border-warm-100 text-xs flex items-center gap-2"
                      >
                        <CheckCircle size={14} className="text-success-600 flex-shrink-0" aria-hidden="true" />
                        <span className="text-charcoal-600">Row {item.rowIndex}:</span>
                        <span className="text-charcoal-900">
                          {JSON.stringify(item.record).substring(0, 60)}...
                        </span>
                      </div>
                    ))}
                    {validRecords.length > 10 && (
                      <div className="px-4 py-2 text-xs text-charcoal-600">
                        +{validRecords.length - 10} more
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Invalid Records */}
              {invalidRecords.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-charcoal-900">Issues</h3>
                  <div className="max-h-48 overflow-y-auto border border-warm-200 rounded-lg bg-danger-50">
                    {invalidRecords.slice(0, 5).map((item) => (
                      <div
                        key={`${item.rowIndex}`}
                        className="px-4 py-2 border-b border-danger-200 text-xs"
                      >
                        <div className="flex items-center gap-2 text-danger-600">
                          <AlertCircle size={14} aria-hidden="true" />
                          <span>Row {item.rowIndex}:</span>
                        </div>
                        <p className="text-danger-600 mt-1">{item.error}</p>
                      </div>
                    ))}
                    {invalidRecords.length > 5 && (
                      <div className="px-4 py-2 text-xs text-danger-600">
                        +{invalidRecords.length - 5} more
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-6 border-t border-warm-200">
          <Button variant="secondary" onClick={onClose} disabled={isLoading} className="flex-1">
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleImport}
            disabled={validRecords.length === 0 || isLoading}
            loading={isLoading}
            className="flex-1"
          >
            Import {validRecords.length > 0 ? `(${validRecords.length})` : ''}
          </Button>
        </div>
      </div>
    </div>
  );
}
