import React, { useCallback, useEffect, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion } from 'framer-motion';
import { Upload, Link as LinkIcon, Watch, UserRound } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { generateSampleProductDataUrl } from '../../utils/helpers';
import { useUpload } from '../../hooks/useUpload';

export default function UploadZone({ onUploaded, compact = false, defaultSample = 'watch' }) {
  const { uploading, uploadFile, uploadUrl, uploadDataUrl } = useUpload();
  const [urlInput, setUrlInput] = useState('');

  const onDrop = useCallback(
    async (acceptedFiles) => {
      if (!acceptedFiles?.length) return;
      const img = await uploadFile(acceptedFiles[0]);
      if (img && onUploaded) onUploaded(img);
    },
    [uploadFile, onUploaded]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] },
    maxFiles: 1,
    disabled: uploading,
  });

  // Clipboard paste support (Ctrl+V)
  useEffect(() => {
    const handlePaste = async (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            const img = await uploadFile(file);
            if (img && onUploaded) onUploaded(img);
          }
          break;
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [uploadFile, onUploaded]);

  const handleUrlImport = async (e) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    const img = await uploadUrl(urlInput.trim());
    if (img) {
      setUrlInput('');
      if (onUploaded) onUploaded(img);
    }
  };

  const handleLoadSample = async (variant) => {
    const dataUrl = generateSampleProductDataUrl(variant);
    const img = await uploadDataUrl(dataUrl);
    if (img && onUploaded) onUploaded(img);
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-5">
      <div
        {...getRootProps()}
        className={`relative rounded-3xl transition-all duration-300 cursor-pointer flex flex-col items-center justify-center text-center ${
          compact ? 'p-7' : 'p-10 sm:p-14'
        } ${
          isDragActive
            ? 'marching-ants bg-[#FFF1E8] scale-[1.02] shadow-[0_20px_40px_rgba(255,92,40,0.12)]'
            : 'border-2 border-dashed border-[#FFC53D] bg-[#FFFBF5] hover:bg-[#FFF3E6]/70 hover:border-[#FF5C28]'
        }`}
      >
        <input {...getInputProps()} />

        {/* Editorial Studio Polaroid Illustration */}
        <motion.div
          animate={isDragActive ? { y: [-4, -12, -4] } : { y: 0 }}
          transition={isDragActive ? { repeat: Infinity, duration: 0.7 } : {}}
          className="relative mb-5"
        >
          <svg width="112" height="84" viewBox="0 0 112 84" fill="none" aria-hidden="true">
            {/* Back tilted polaroid */}
            <g transform="rotate(-7 24 58)">
              <rect x="10" y="14" width="54" height="62" rx="8" fill="#FFFFFF" stroke="#EDE6DA" strokeWidth="2" />
              <rect x="16" y="20" width="42" height="38" rx="4" fill="#FFF3E6" />
              <circle cx="28" cy="34" r="6" fill="#FFC53D" />
              <path d="M18 54L30 42L40 50L48 43L56 54H18Z" fill="#FF5C28" fillOpacity="0.25" />
            </g>
            {/* Front tilted polaroid */}
            <g transform="rotate(6 74 44)">
              <rect x="46" y="10" width="56" height="64" rx="8" fill="#FFFFFF" stroke="#191817" strokeWidth="2" />
              <rect x="52" y="16" width="44" height="40" rx="4" fill="#FFFBF5" stroke="#EDE6DA" strokeWidth="1.5" />
              <circle cx="74" cy="36" r="11" fill="#FF5C28" />
              <path d="M74 31V41M69.5 35.5L74 31L78.5 35.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            {/* Masking tape sticker */}
            <rect x="64" y="4" width="24" height="9" rx="2" transform="rotate(-4 64 4)" fill="#FFC53D" fillOpacity="0.85" />
          </svg>
        </motion.div>

        {uploading ? (
          <div className="w-56 space-y-2.5">
            <div className="h-3 w-full rounded-full skeleton-shimmer" />
            <div className="text-xs font-mono text-[#5A5650]">Uploading photo to studio...</div>
          </div>
        ) : (
          <>
            <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#191817] mb-1.5">
              {isDragActive ? 'Drop it right here' : 'Drop your photo to start editing'}
            </h3>
            <p className="text-sm text-[#5A5650] max-w-sm">
              Browse from your device, drag &amp; drop, or paste directly with{' '}
              <kbd className="px-1.5 py-0.5 rounded-md bg-white border border-[#EDE6DA] font-mono text-[11px] text-[#191817] shadow-xs">
                Ctrl+V
              </kbd>
            </p>
            <div className="mt-5 flex items-center gap-3">
              <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FF5C28] text-white text-sm font-semibold shadow-cta">
                <Upload className="w-4 h-4" strokeWidth={2} />
                Choose Photo
              </span>
              <span className="font-mono text-[11px] text-[#9A948C]">PNG · JPG · WEBP</span>
            </div>
          </>
        )}
      </div>

      {/* URL Import */}
      <form onSubmit={handleUrlImport} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <LinkIcon
            className="w-4 h-4 text-[#9A948C] absolute left-3.5 top-1/2 -translate-y-1/2"
            strokeWidth={1.75}
          />
          <Input
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Or paste an image URL from Amazon, Meesho, or Drive..."
            className="pl-10"
            disabled={uploading}
          />
        </div>
        <Button type="submit" variant="secondary" disabled={uploading || !urlInput.trim()}>
          Import URL
        </Button>
      </form>

      {/* Instant Demo Samples */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
        <span className="text-xs text-[#9A948C]">No photo handy? Try a sample:</span>
        <Button
          size="sm"
          variant={defaultSample === 'watch' ? 'secondary' : 'ghost'}
          disabled={uploading}
          onClick={() => handleLoadSample('watch')}
        >
          <Watch className="w-3.5 h-3.5 text-[#FF5C28]" strokeWidth={1.8} />
          Product Watch
        </Button>
        <Button
          size="sm"
          variant={defaultSample === 'portrait' ? 'secondary' : 'ghost'}
          disabled={uploading}
          onClick={() => handleLoadSample('portrait')}
        >
          <UserRound className="w-3.5 h-3.5 text-[#1DB87A]" strokeWidth={1.8} />
          Passport Portrait
        </Button>
      </div>
    </div>
  );
}
