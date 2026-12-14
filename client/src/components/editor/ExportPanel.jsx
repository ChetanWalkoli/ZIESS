import React, { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../ui/button';
import { imageService } from '../../services/image.service';
import { useEditorStore } from '../../store/editorStore';
import { triggerBlobDownload, triggerUrlDownload, formatBytes } from '../../utils/helpers';

export default function ExportPanel() {
  const [format, setFormat] = useState('png');
  const [quality, setQuality] = useState(92);
  const [downloading, setDownloading] = useState(false);

  const { currentImage, sheetUrl, setProcessing, setProcessedResult } = useEditorStore();

  const handleDownload = async () => {
    if (!currentImage?._id) return;
    try {
      setDownloading(true);
      const blob = await imageService.downloadBlob(currentImage._id, format, quality);
      triggerBlobDownload(blob, `zeiss-${currentImage._id}.${format}`);
      toast.success(`Downloaded ${format.toUpperCase()}`);
    } catch {
      toast.error('Download failed');
    } finally {
      setDownloading(false);
    }
  };

  const handleGeneratePassportSheet = async () => {
    if (!currentImage?._id) return;
    try {
      setProcessing(true, 'Composing 8-photo 4×6 print sheet...');
      const res = await imageService.edit({
        imageId: currentImage._id,
        preset: 'passport',
        passportSheet: true,
        type: 'passport',
      });
      setProcessedResult({ image: res.image, sheetUrl: res.sheetUrl });
      toast.success('4×6 Passport print sheet ready');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not generate sheet');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="p-4 space-y-5 overflow-y-auto h-full bg-white">
      <div className="space-y-2.5">
        <div className="text-xs font-semibold text-[#191817]">File Format</div>
        <div className="grid grid-cols-3 gap-2">
          {['png', 'jpg', 'webp'].map((fmt) => (
            <button
              key={fmt}
              onClick={() => setFormat(fmt)}
              className={`h-9 rounded-full font-mono text-xs uppercase font-semibold border transition-colors ${
                format === fmt
                  ? 'bg-[#1A1A18] border-[#1A1A18] text-white'
                  : 'bg-[#FFFBF5] border-[#EDE6DA] text-[#5A5650] hover:border-[#191817]'
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>
      </div>

      {format !== 'png' && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-[#5A5650]">Quality</span>
            <span className="font-mono text-[#191817] font-medium">{quality}%</span>
          </div>
          <input
            type="range"
            min={50}
            max={100}
            value={quality}
            onChange={(e) => setQuality(Number(e.target.value))}
            className="w-full accent-[#FF5C28]"
          />
        </div>
      )}

      {currentImage && (
        <div className="p-3.5 rounded-2xl bg-[#FFFBF5] border border-[#EDE6DA] space-y-1.5 font-mono text-[11px] text-[#5A5650]">
          <div className="flex justify-between">
            <span>Size (px)</span>
            <span className="text-[#191817] font-semibold">
              {currentImage.width || '—'} × {currentImage.height || '—'}
            </span>
          </div>
          <div className="flex justify-between">
            <span>File weight</span>
            <span className="text-[#191817] font-semibold">{formatBytes(currentImage.size)}</span>
          </div>
        </div>
      )}

      <Button
        variant="primary"
        size="lg"
        className="w-full"
        disabled={!currentImage || downloading}
        onClick={handleDownload}
      >
        <Download className="w-4 h-4" strokeWidth={2} />
        {downloading ? 'Downloading...' : `Download ${format.toUpperCase()}`}
      </Button>

      <div className="pt-4 border-t border-[#EDE6DA] space-y-2.5">
        <div className="text-xs font-semibold text-[#191817]">Passport Print Sheet</div>
        <Button
          variant="secondary"
          className="w-full"
          disabled={!currentImage}
          onClick={handleGeneratePassportSheet}
        >
          <Printer className="w-4 h-4 text-[#FF5C28]" strokeWidth={1.8} />
          Build 8-Photo 4×6 Sheet
        </Button>

        {sheetUrl && (
          <div className="space-y-2.5 pt-1">
            <img
              src={sheetUrl}
              alt="8-photo passport print sheet"
              className="w-full rounded-xl border border-[#EDE6DA] bg-white shadow-sm"
            />
            <Button
              size="sm"
              variant="accent"
              className="w-full"
              onClick={() => triggerUrlDownload(sheetUrl, 'zeiss-passport-sheet-4x6.png')}
            >
              <Download className="w-3.5 h-3.5" />
              Download 4×6 Print Sheet (300 DPI)
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
