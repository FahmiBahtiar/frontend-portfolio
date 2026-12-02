'use client';

import { useState, useRef, useEffect } from 'react';
import { Upload, X, Image as ImageIcon, Loader2, FileText, ExternalLink } from 'lucide-react';
import Image from 'next/image';
import { toast } from 'sonner';
import { safeExternalUrl } from '@/lib/safe-url';

interface ImageUploadProps {
  value?: string;
  onChange: (url: string) => void;
  label?: string;
  description?: string;
  aspectRatio?: string;
  disabled?: boolean;
  allowPdf?: boolean;
  onUploadStateChange?: (isUploading: boolean) => void;
}

export function ImageUpload({
  value,
  onChange,
  label = 'Upload Image',
  description = 'Click to upload or drag and drop',
  aspectRatio = '16/9',
  disabled = false,
  allowPdf = false,
  onUploadStateChange,
}: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [preview, setPreview] = useState(value);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync preview with value prop
  useEffect(() => {
    setPreview(value);
  }, [value]);

  const isPdf = Boolean(
    preview &&
      (preview.toLowerCase().endsWith('.pdf') ||
        preview.includes('.pdf?') ||
        preview.startsWith('data:application/pdf'))
  );
  const isCloudinaryPdf = isPdf && Boolean(preview?.includes('res.cloudinary.com'));
  const displayImageUrl = isCloudinaryPdf ? preview?.replace(/\.pdf(\?.*)?$/i, '.jpg$1') : preview;

  const handleFileChange = async (file: File) => {
    if (disabled) return;

    if (!file) return;

    const isImage = file.type.startsWith('image/');
    const isFilePdf =
      allowPdf && (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'));

    // Validate file type
    if (!isImage && !isFilePdf) {
      toast.error(allowPdf ? 'Please upload an image file or PDF document' : 'Please upload an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size should be less than 5MB');
      return;
    }

    setIsUploading(true);
    onUploadStateChange?.(true);

    try {
      if (isImage) {
        // Create local preview for image
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreview(reader.result as string);
        };
        reader.readAsDataURL(file);
      } else {
        // Placeholder preview for PDF until uploaded
        setPreview('data:application/pdf;base64,' + file.name);
      }

      // Upload to backend
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Upload failed with status ${response.status}: ${errorText}`);
      }

      const result = await response.json();

      if (result.success) {
        setPreview(result.data.url);
        onChange(result.data.url);
      } else {
        throw new Error(result.message || 'Upload failed');
      }

      setIsUploading(false);
      onUploadStateChange?.(false);
    } catch {
      setIsUploading(false);
      onUploadStateChange?.(false);
      toast.error('Failed to upload file');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileChange(file);
  };

  const handleRemove = () => {
    setPreview(undefined);
    onChange('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-sm font-medium text-slate-900">
          {label}
        </label>
      )}

      {preview ? (
        <div className="relative group">
          <div
            className="relative overflow-hidden rounded-xl border border-slate-200 bg-white"
            style={{ aspectRatio }}
          >
            {isPdf && !isCloudinaryPdf ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-slate-50 text-center">
                <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center mb-2">
                  <FileText className="w-5 h-5 text-[#0891b2]" strokeWidth={1.5} />
                </div>
                <span className="text-xs font-medium text-slate-900 font-mono mb-1">
                  PDF certificate ready
                </span>
                <span className="text-xs text-slate-500 truncate max-w-[220px] mb-2 font-mono">
                  {preview.startsWith('data:') ? 'Document loaded' : preview}
                </span>
                {!preview.startsWith('data:') && safeExternalUrl(preview) && (
                  <a
                    href={safeExternalUrl(preview)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-[#0891b2] hover:bg-slate-50 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Open PDF document
                  </a>
                )}
              </div>
            ) : (
              <>
                <Image
                  src={displayImageUrl as string}
                  alt="Preview"
                  fill
                  className="object-contain"
                />
                {isPdf && (
                  <div className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-slate-900/85 text-white font-mono text-xs">
                    PDF
                  </div>
                )}
              </>
            )}
          </div>
          <button
            type="button"
            onClick={handleRemove}
            className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-red-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-700 cursor-pointer"
            title="Remove file"
            aria-label="Remove file"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      ) : (
        <div
          onDragOver={disabled ? undefined : handleDragOver}
          onDragLeave={disabled ? undefined : handleDragLeave}
          onDrop={disabled ? undefined : handleDrop}
          onClick={disabled ? undefined : () => fileInputRef.current?.click()}
          className={`relative rounded-xl border border-dashed transition-colors ${
            disabled
              ? 'border-slate-200 bg-slate-50 cursor-not-allowed opacity-60'
              : isDragging
              ? 'border-[#0891b2] bg-cyan-50/50 cursor-pointer'
              : 'border-slate-300 hover:border-[#0891b2] bg-white hover:bg-slate-50 cursor-pointer'
          }`}
          style={{ aspectRatio }}
        >
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6">
            {isUploading ? (
              <>
                <Loader2 className="w-8 h-8 text-[#0891b2] animate-spin" />
                <p className="text-sm text-slate-600">Uploading</p>
              </>
            ) : (
              <>
                <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center">
                  {allowPdf ? (
                    <FileText className="w-5 h-5 text-[#0891b2]" strokeWidth={1.5} />
                  ) : (
                    <ImageIcon className="w-5 h-5 text-[#0891b2]" strokeWidth={1.5} />
                  )}
                </div>
                <div className="text-center">
                  <p className="text-slate-900 text-sm font-medium mb-1">
                    {disabled ? 'Click "Edit card" to upload' : description}
                  </p>
                  <p className="text-xs text-slate-500">
                    {disabled
                      ? 'Upload disabled'
                      : allowPdf
                      ? 'PNG, JPG, WEBP, or PDF up to 5MB'
                      : 'PNG, JPG, GIF up to 5MB'}
                  </p>
                </div>
                <div
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg border ${
                    disabled
                      ? 'bg-slate-100 border-slate-200 text-slate-500'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <Upload className="w-4 h-4" strokeWidth={1.5} />
                  <span className="text-xs font-medium">
                    {disabled ? 'Disabled' : 'Choose file'}
                  </span>
                </div>
              </>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept={allowPdf ? 'image/*,application/pdf' : 'image/*'}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileChange(file);
            }}
            className="hidden"
          />
        </div>
      )}
    </div>
  );
}