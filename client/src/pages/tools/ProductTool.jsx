import React, { useState } from 'react';
import { ShoppingBag, Download } from 'lucide-react';
import { toast } from 'sonner';
import StudioLayout from '../../components/StudioLayout';
import UploadZone from '../../components/editor/UploadZone';
import BeforeAfterSlider from '../../components/editor/BeforeAfterSlider';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { agentService } from '../../services/agent.service';
import { useCreditStore } from '../../store/creditStore';
import { triggerUrlDownload } from '../../utils/helpers';

const PRESETS = [
  { id: 'amazon', label: 'Amazon Pure White + Shadow', spec: '1000×1000 · RGB' },
  { id: 'meesho', label: 'Meesho Clean Catalog', spec: '1000×1000 · Crisp' },
  { id: 'diwali', label: 'Diwali / Festival Offer Poster', spec: '1080×1080 · Gold' },
];

export default function ProductTool() {
  const [uploaded, setUploaded] = useState(null);
  const [preset, setPreset] = useState('amazon');
  const [keepNaturalShadow, setKeepNaturalShadow] = useState(true);
  const [result, setResult] = useState(null);
  const [processing, setProcessing] = useState(false);
  const setCredits = useCreditStore((s) => s.setCredits);

  const runStudio = async () => {
    if (!uploaded?._id) return;
    try {
      setProcessing(true);
      const res = await agentService.quickPrompt({
        imageId: uploaded._id,
        chip: preset,
        keepNaturalShadow,
      });
      setResult(res.image);
      if (typeof res.credits === 'number') setCredits(res.credits);
      toast.success('Seller studio render complete');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Studio render failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <StudioLayout>
      <div className="p-6 lg:p-8 max-w-5xl mx-auto w-full space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-full bg-[#FFF3E6] text-[#FF5C28] flex items-center justify-center">
                <ShoppingBag className="w-5 h-5" strokeWidth={1.8} />
              </span>
              <h1 className="font-display text-3xl font-bold text-[#191817]">E-Commerce Seller Studio</h1>
            </div>
            <p className="text-sm text-[#5A5650] mt-1">
              Turn phone product photos into Amazon, Flipkart, Meesho, and Diwali offer creatives.
            </p>
          </div>
          <Badge tone="accent">1000×1000 · PURE WHITE</Badge>
        </div>

        {!uploaded ? (
          <UploadZone
            defaultSample="watch"
            onUploaded={(img) => {
              setUploaded(img);
              setResult(null);
            }}
          />
        ) : (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 p-6 rounded-3xl bg-white border border-[#EDE6DA] space-y-3">
              <div className="text-xs font-semibold text-[#191817]">Marketplace preset</div>
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPreset(p.id)}
                  className={`w-full p-3.5 rounded-2xl border text-left transition-all ${
                    preset === p.id
                      ? 'bg-[#1A1A18] border-[#1A1A18] text-white'
                      : 'bg-[#FFFBF5] border-[#EDE6DA] text-[#5A5650] hover:border-[#191817]'
                  }`}
                >
                  <div className="text-xs font-semibold">{p.label}</div>
                  <div className={`font-mono text-[10px] mt-0.5 ${preset === p.id ? 'text-[#FFC53D]' : 'text-[#9A948C]'}`}>
                    {p.spec}
                  </div>
                </button>
              ))}
              <label className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#FFFBF5] border border-[#EDE6DA] text-xs text-[#5A5650] cursor-pointer select-none">
                <span>Keep Natural Shadow</span>
                <input
                  type="checkbox"
                  checked={keepNaturalShadow}
                  onChange={(e) => setKeepNaturalShadow(e.target.checked)}
                  className="w-4 h-4 accent-[#FF5C28] cursor-pointer"
                />
              </label>
              <Button variant="primary" size="lg" className="w-full" disabled={processing} onClick={runStudio}>
                {processing ? 'Rendering listing...' : 'Render Listing Photo (2 credits)'}
              </Button>
              {result && (
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => triggerUrlDownload(result.processedUrl, `zeiss-${preset}.png`)}
                >
                  <Download className="w-4 h-4" />
                  Download PNG
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => {
                  setUploaded(null);
                  setResult(null);
                }}
              >
                Upload new product
              </Button>
            </div>

            <div className="lg:col-span-8 rounded-3xl bg-white border border-[#EDE6DA] min-h-[420px] flex items-center justify-center p-2">
              {processing ? (
                <div className="w-full max-w-md space-y-3 p-6">
                  <div className="h-64 rounded-2xl skeleton-shimmer" />
                  <div className="h-3 w-1/2 mx-auto rounded-full skeleton-shimmer" />
                </div>
              ) : (
                <BeforeAfterSlider
                  originalUrl={uploaded.originalUrl}
                  processedUrl={result?.processedUrl || uploaded.originalUrl}
                  width={result?.width || uploaded.width}
                  height={result?.height || uploaded.height}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </StudioLayout>
  );
}
