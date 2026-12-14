import React from 'react';
import { Scissors, RotateCcw, Check } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { FILTER_PRESETS } from '../../utils/filters';
import { RESIZE_PRESETS } from '../../utils/constants';
import { imageService } from '../../services/image.service';
import { useEditorStore } from '../../store/editorStore';
import { useCreditStore } from '../../store/creditStore';

export default function Toolbar() {
  const {
    currentImage,
    qualityMode,
    keepNaturalShadow,
    setKeepNaturalShadow,
    processing,
    setProcessing,
    setLoadingStep,
    setProcessedResult,
    setLastError,
    adjustments,
    setAdjustments,
    resetAdjustments,
  } = useEditorStore();
  const setCredits = useCreditStore((s) => s.setCredits);

  const handleRemoveBg = async (forceFallback = false) => {
    if (!currentImage?._id) return;
    setLastError('');
    setProcessing(true, 'AI Cutting (RMBG-2.0)...', 1);
    const refineTimer = setTimeout(() => {
      setLoadingStep(2);
    }, 1400);

    try {
      const res = await imageService.removeBg({
        imageId: currentImage._id,
        qualityMode,
        keepNaturalShadow,
        forceFallback,
      });
      setLoadingStep(3);
      setProcessedResult({
        image: res.image,
        processingMs: res.processingMs,
        provider: res.provider,
        cached: res.cached,
        isLowLight: res.isLowLight,
      });
      if (typeof res.credits === 'number') setCredits(res.credits);
      if (res.cached) {
        toast.success('Instant cached cutout (0 credits used)');
      } else {
        const secs = ((res.processingMs || 1000) / 1000).toFixed(1);
        toast.success(`Background removed in ${secs}s (1 credit)`);
      }
    } catch (err) {
      const msg = err.response?.data?.error || 'Background removal failed';
      setLastError(msg);
      toast.error(msg);
    } finally {
      clearTimeout(refineTimer);
      setProcessing(false);
    }
  };

  const applyServerEdit = async (payload, label) => {
    if (!currentImage?._id) return;
    try {
      setProcessing(true, label, 2);
      const res = await imageService.edit({ imageId: currentImage._id, ...payload });
      setProcessedResult({ image: res.image, sheetUrl: res.sheetUrl || '' });
      toast.success(`${label} applied`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Edit failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="p-4 space-y-6 overflow-y-auto h-full bg-white">
      {/* One-Click BG Removal */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#191817]">Background Cutout</span>
          <Badge tone="accent">1 credit · {qualityMode}</Badge>
        </div>

        <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FFFBF5] border border-[#EDE6DA] text-xs text-[#5A5650] cursor-pointer select-none">
          <span>Keep Natural Shadow</span>
          <input
            type="checkbox"
            checked={keepNaturalShadow}
            onChange={(e) => setKeepNaturalShadow(e.target.checked)}
            className="w-4 h-4 accent-[#FF5C28] rounded cursor-pointer"
          />
        </label>

        <Button
          variant="primary"
          className="w-full"
          disabled={processing || !currentImage}
          onClick={() => handleRemoveBg(false)}
        >
          <Scissors className="w-4 h-4" strokeWidth={2} />
          Remove Background
        </Button>
      </div>

      {/* Color & Light Sliders */}
      <div className="space-y-3.5 pt-4 border-t border-[#EDE6DA]">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#191817]">Light &amp; Color</span>
          <button
            onClick={resetAdjustments}
            className="text-[11px] font-medium text-[#9A948C] hover:text-[#FF5C28] inline-flex items-center gap-1 transition-colors"
          >
            <RotateCcw className="w-3 h-3" strokeWidth={1.75} />
            Reset
          </button>
        </div>

        {[
          { key: 'brightness', label: 'Brightness', min: 50, max: 160 },
          { key: 'contrast', label: 'Contrast', min: 50, max: 160 },
          { key: 'saturation', label: 'Saturation', min: 0, max: 180 },
        ].map((ctrl) => (
          <div key={ctrl.key} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[#5A5650]">{ctrl.label}</span>
              <span className="font-mono text-[#191817] font-medium">{adjustments[ctrl.key]}%</span>
            </div>
            <input
              type="range"
              min={ctrl.min}
              max={ctrl.max}
              value={adjustments[ctrl.key]}
              onChange={(e) => setAdjustments({ [ctrl.key]: Number(e.target.value) })}
              className="w-full accent-[#FF5C28] cursor-pointer"
            />
          </div>
        ))}
      </div>

      {/* Studio Filters */}
      <div className="space-y-2.5 pt-4 border-t border-[#EDE6DA]">
        <span className="text-xs font-semibold text-[#191817]">Color Presets</span>
        <div className="flex flex-wrap gap-1.5">
          {FILTER_PRESETS.map((f) => {
            const active = adjustments.filter === f.id;
            return (
              <button
                key={f.id}
                disabled={processing || !currentImage}
                onClick={() => {
                  setAdjustments({ filter: f.id });
                  if (f.id !== 'none') {
                    applyServerEdit({ filter: f.id }, `${f.label} look`);
                  }
                }}
                className={`h-8 px-3 rounded-full text-xs font-medium inline-flex items-center gap-1.5 border transition-colors ${
                  active
                    ? 'bg-[#1A1A18] border-[#1A1A18] text-white'
                    : 'bg-[#FFFBF5] border-[#EDE6DA] text-[#5A5650] hover:border-[#191817] hover:text-[#191817]'
                }`}
              >
                <span>{f.label}</span>
                {active && <Check className="w-3 h-3 text-[#FFC53D]" strokeWidth={2.5} />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Platform Resize Presets */}
      <div className="space-y-2.5 pt-4 border-t border-[#EDE6DA]">
        <span className="text-xs font-semibold text-[#191817]">Resize for Platform</span>
        <div className="space-y-1.5">
          {RESIZE_PRESETS.map((p) => (
            <button
              key={p.id}
              disabled={processing || !currentImage}
              onClick={() => applyServerEdit({ preset: p.id }, `Resize ${p.label}`)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFBF5] border border-[#EDE6DA] hover:border-[#FF5C28] hover:bg-[#FFF1E8] flex items-center justify-between text-xs transition-colors disabled:opacity-40"
            >
              <span className="font-medium text-[#191817]">{p.label}</span>
              <span className="font-mono text-[10px] text-[#9A948C]">{p.dims}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
