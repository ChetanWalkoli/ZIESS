import React, { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '../ui/button';
import { BACKDROP_PRESETS } from '../../utils/constants';
import { imageService } from '../../services/image.service';
import { useEditorStore } from '../../store/editorStore';

export default function BackgroundPanel() {
  const [customHex, setCustomHex] = useState('#FFFFFF');
  const { currentImage, processing, setProcessing, setProcessedResult } = useEditorStore();

  const applyBackground = async (bgId, label) => {
    if (!currentImage?._id) return;
    try {
      setProcessing(true, `Applying ${label} backdrop...`);
      const res = await imageService.edit({
        imageId: currentImage._id,
        background: bgId,
      });
      setProcessedResult({ image: res.image });
      toast.success(`${label} backdrop applied`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not update background');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="p-4 space-y-5 overflow-y-auto h-full bg-white">
      <div className="space-y-2">
        <div className="text-xs font-semibold text-[#191817]">Studio Backdrops</div>
        <p className="text-xs text-[#9A948C] leading-relaxed">
          Remove your background first, then drop your subject onto a clean white, passport, or festive backdrop.
        </p>

        <div className="grid grid-cols-2 gap-2 pt-2">
          {BACKDROP_PRESETS.map((bg) => (
            <button
              key={bg.id}
              disabled={processing || !currentImage}
              onClick={() => applyBackground(bg.id, bg.label)}
              className="p-2.5 rounded-xl bg-[#FFFBF5] border border-[#EDE6DA] hover:border-[#FF5C28] hover:bg-[#FFF1E8] flex items-center gap-2.5 text-left transition-colors disabled:opacity-40"
            >
              <span
                className="w-6 h-6 rounded-full shrink-0 border border-[#DFD5C5]"
                style={{ background: bg.preview }}
              />
              <span className="text-xs font-medium text-[#191817] truncate">{bg.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5 pt-4 border-t border-[#EDE6DA]">
        <div className="text-xs font-semibold text-[#191817]">Custom Color</div>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={customHex}
            onChange={(e) => setCustomHex(e.target.value)}
            className="w-10 h-10 rounded-xl bg-white border border-[#EDE6DA] cursor-pointer p-1"
          />
          <input
            value={customHex}
            onChange={(e) => setCustomHex(e.target.value)}
            className="flex-1 h-10 px-3 rounded-xl bg-[#FFFBF5] border border-[#EDE6DA] font-mono text-xs text-[#191817] focus:outline-none focus:border-[#FF5C28]"
          />
          <Button
            size="sm"
            variant="accent"
            disabled={processing || !currentImage}
            onClick={() => applyBackground(customHex, customHex)}
          >
            Apply
          </Button>
        </div>
      </div>
    </div>
  );
}
