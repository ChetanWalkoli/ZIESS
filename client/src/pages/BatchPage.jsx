import React, { useEffect, useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, Layers, Download, CheckCircle2, X } from 'lucide-react';
import { toast } from 'sonner';
import StudioLayout from '../components/StudioLayout';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { batchService } from '../services/batch.service';
import { useCreditStore } from '../store/creditStore';
import { triggerBlobDownload } from '../utils/helpers';

const OPERATIONS = [
  { id: 'bg-remove', label: 'Transparent BG Removal' },
  { id: 'amazon', label: 'Amazon 1000×1000 White + Shadow' },
  { id: 'meesho', label: 'Meesho Listing Ready' },
  { id: 'passport', label: 'Passport 35×45mm White BG' },
  { id: 'upscale', label: '2× Studio Upscale & Crisp' },
];

export default function BatchPage() {
  const [files, setFiles] = useState([]);
  const [operation, setOperation] = useState('amazon');
  const [uploading, setUploading] = useState(false);
  const [activeBatch, setActiveBatch] = useState(null);
  const [history, setHistory] = useState([]);

  const setCredits = useCreditStore((s) => s.setCredits);

  const loadBatches = async () => {
    try {
      const { batches } = await batchService.list();
      setHistory(batches || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadBatches();
  }, []);

  useEffect(() => {
    if (!activeBatch || activeBatch.status === 'done' || activeBatch.status === 'failed') return;
    const timer = setInterval(async () => {
      try {
        const { batch } = await batchService.getStatus(activeBatch._id);
        setActiveBatch(batch);
        if (batch.status === 'done' || batch.status === 'failed') {
          loadBatches();
          if (batch.status === 'done') toast.success('Batch ZIP archive is ready');
        }
      } catch {
        clearInterval(timer);
      }
    }, 1200);
    return () => clearInterval(timer);
  }, [activeBatch]);

  const onDrop = useCallback((accepted) => {
    setFiles((prev) => [...prev, ...accepted].slice(0, 25));
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] },
    maxFiles: 25,
  });

  const handleStartBatch = async () => {
    if (!files.length) return;
    try {
      setUploading(true);
      const res = await batchService.upload(files, operation);
      setActiveBatch(res.batch);
      if (typeof res.credits === 'number') setCredits(res.credits);
      setFiles([]);
      toast.success(`Batch queued (${res.batch.total} images)`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not start batch job');
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadZip = async (batchId) => {
    try {
      const blob = await batchService.downloadZip(batchId);
      triggerBlobDownload(blob, `zeiss-batch-${batchId}.zip`);
    } catch {
      toast.error('ZIP archive not ready');
    }
  };

  return (
    <StudioLayout>
      <div className="p-6 lg:p-8 max-w-5xl mx-auto w-full space-y-6">
        <div>
          <Badge tone="accent">SELLER TIME-SAVER</Badge>
          <h1 className="font-display text-3xl font-bold text-[#191817] mt-2">Batch Studio</h1>
          <p className="text-sm text-[#5A5650] mt-1">
            Drop up to 25 product photos at once (1 credit/image) and download everything in a clean ZIP.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div
              {...getRootProps()}
              className={`p-10 rounded-3xl text-center cursor-pointer transition-all duration-300 ${
                isDragActive
                  ? 'marching-ants bg-[#FFF1E8] scale-[1.02]'
                  : 'border-2 border-dashed border-[#FFC53D] bg-white hover:bg-[#FFF3E6]/60 hover:border-[#FF5C28]'
              }`}
            >
              <input {...getInputProps()} />
              <div className="w-12 h-12 rounded-2xl bg-[#FFF3E6] text-[#FF5C28] flex items-center justify-center mx-auto mb-3">
                <Upload className="w-5 h-5" strokeWidth={2} />
              </div>
              <div className="font-display text-lg font-bold text-[#191817]">
                Drop multiple photos here or click to browse
              </div>
              <div className="font-mono text-xs text-[#9A948C] mt-1">Up to 25 images per ZIP batch</div>
            </div>

            {files.length > 0 && (
              <div className="p-4 rounded-2xl bg-white border border-[#EDE6DA] space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#191817]">{files.length} photos queued</span>
                  <button onClick={() => setFiles([])} className="text-[#9A948C] hover:text-[#FF5C28] font-medium">
                    Clear all
                  </button>
                </div>
                <div className="max-h-48 overflow-y-auto divide-y divide-[#EDE6DA]">
                  {files.map((f, idx) => (
                    <div key={`${f.name}-${idx}`} className="py-2 flex items-center justify-between text-xs">
                      <span className="text-[#5A5650] truncate pr-3">{f.name}</span>
                      <button
                        onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-[#9A948C] hover:text-[#DC2626]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="p-6 rounded-3xl bg-white border border-[#EDE6DA] space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#191817]">
                <Layers className="w-4 h-4 text-[#FF5C28]" strokeWidth={2} />
                Choose batch preset
              </div>

              <div className="space-y-2">
                {OPERATIONS.map((op) => (
                  <button
                    key={op.id}
                    onClick={() => setOperation(op.id)}
                    className={`w-full px-4 py-3 rounded-2xl text-xs font-medium text-left border transition-all ${
                      operation === op.id
                        ? 'bg-[#1A1A18] border-[#1A1A18] text-white'
                        : 'bg-[#FFFBF5] border-[#EDE6DA] text-[#5A5650] hover:border-[#191817] hover:text-[#191817]'
                    }`}
                  >
                    {op.label}
                  </button>
                ))}
              </div>

              <Button
                variant="primary"
                size="lg"
                className="w-full"
                disabled={!files.length || uploading}
                onClick={handleStartBatch}
              >
                {uploading ? 'Starting batch...' : `Process ${files.length || 0} photos (${files.length} credits)`}
              </Button>
            </div>
          </div>
        </div>

        {/* Live Progress Card */}
        {activeBatch && (
          <div className="p-6 rounded-3xl bg-white border border-[#FFC53D] shadow-lift space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {activeBatch.status === 'done' ? (
                  <CheckCircle2 className="w-6 h-6 text-[#1DB87A]" />
                ) : (
                  <span className="w-3 h-3 rounded-full bg-[#FF5C28] animate-ping" />
                )}
                <div>
                  <div className="font-display text-lg font-bold text-[#191817]">
                    Batch #{activeBatch._id.slice(-6)} · {activeBatch.operation}
                  </div>
                  <div className="font-mono text-xs text-[#5A5650]">
                    {activeBatch.completed} / {activeBatch.total} completed
                  </div>
                </div>
              </div>
              {activeBatch.status === 'done' && (
                <Button variant="primary" size="sm" onClick={() => handleDownloadZip(activeBatch._id)}>
                  <Download className="w-4 h-4" />
                  Download ZIP
                </Button>
              )}
            </div>

            <div className="w-full h-2.5 rounded-full bg-[#FFF3E6] overflow-hidden">
              <div
                className="h-full bg-[#FF5C28] transition-all duration-300 rounded-full"
                style={{
                  width: `${Math.round(((activeBatch.completed + activeBatch.failed) / Math.max(1, activeBatch.total)) * 100)}%`,
                }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {activeBatch.items?.map((item, i) => (
                <div key={i} className="rounded-2xl bg-[#FFFBF5] border border-[#EDE6DA] p-2 space-y-2">
                  <div className="aspect-square checkerboard rounded-xl overflow-hidden">
                    <img
                      src={item.processedUrl || item.originalUrl}
                      alt={item.filename}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                    <span className="truncate text-[#5A5650]">{item.filename}</span>
                    <Badge tone={item.status === 'done' ? 'success' : 'neutral'}>{item.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Previous Batches */}
        {history.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold text-[#191817]">Recent batches</h2>
            <div className="rounded-2xl bg-white border border-[#EDE6DA] divide-y divide-[#EDE6DA]">
              {history.map((b) => (
                <div key={b._id} className="px-5 py-3.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-semibold text-[#191817]">#{b._id.slice(-6)}</span>
                    <Badge>{b.operation}</Badge>
                    <span className="font-mono text-[#5A5650]">
                      {b.completed}/{b.total} done
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={b.status === 'done' ? 'success' : 'neutral'}>{b.status}</Badge>
                    {b.status === 'done' && (
                      <Button size="sm" variant="secondary" onClick={() => handleDownloadZip(b._id)}>
                        <Download className="w-3.5 h-3.5" />
                        ZIP
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </StudioLayout>
  );
}
