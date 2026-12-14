import React from 'react';
import { ReactCompareSlider, ReactCompareSliderImage } from 'react-compare-slider';
import { MoveHorizontal } from 'lucide-react';
import { motion } from 'framer-motion';
import { FILTER_PRESETS } from '../../utils/filters';

function OrangeDragHandle() {
  return (
    <div className="relative h-full flex items-center justify-center cursor-ew-resize select-none">
      <div className="w-[2.5px] h-full bg-[#FF5C28] shadow-[0_0_12px_rgba(255,92,40,0.45)]" />
      <motion.div
        whileHover={{ scale: 1.12 }}
        whileTap={{ scale: 0.94 }}
        transition={{ type: 'spring', stiffness: 450, damping: 20 }}
        className="absolute w-11 h-11 rounded-full bg-[#FF5C28] text-white border-[3px] border-white shadow-[0_6px_20px_rgba(255,92,40,0.4)] flex items-center justify-center animate-handle-hint cursor-ew-resize"
      >
        <MoveHorizontal className="w-5 h-5" strokeWidth={2.2} />
      </motion.div>
    </div>
  );
}

export default function BeforeAfterSlider({
  originalUrl,
  processedUrl,
  adjustments,
  width,
  height,
  maxHeight = '58vh',
  beforeLabel = 'Before',
  afterLabel = 'After',
  previewBackdrop = 'transparent',
  customBackdropColor = '#FFF3E6',
  zoom = 100,
  fitToScreen = true,
  zoomFocusEdge = false,
}) {
  const activeFilterObj = FILTER_PRESETS.find((f) => f.id === adjustments?.filter);
  const customCss = [
    activeFilterObj && activeFilterObj.id !== 'none' ? activeFilterObj.css : '',
    adjustments
      ? `brightness(${(adjustments.brightness ?? 100) / 100}) contrast(${(adjustments.contrast ?? 100) / 100}) saturate(${(adjustments.saturation ?? 100) / 100})`
      : '',
  ]
    .filter(Boolean)
    .join(' ');

  const backdropStyle =
    previewBackdrop === 'white'
      ? { backgroundColor: '#FFFFFF' }
      : previewBackdrop === 'custom'
        ? { backgroundColor: customBackdropColor }
        : {};

  const backdropClass = previewBackdrop === 'transparent' ? 'checkerboard' : '';
  const scaleFactor = fitToScreen ? 1 : zoom / 100;

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center p-3 overflow-auto">
      <div
        className={`relative max-w-full rounded-2xl overflow-hidden border border-[#EDE6DA] shadow-[0_20px_50px_rgba(25,24,23,0.08)] cursor-ew-resize ${backdropClass}`}
        style={backdropStyle}
      >
        <div
          style={{
            transform: `scale(${scaleFactor})`,
            transformOrigin: zoomFocusEdge ? '50% 18%' : 'center center',
            transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {previewBackdrop === 'original' ? (
            <img
              src={originalUrl}
              alt="Original photo"
              style={{ maxHeight, width: 'auto', objectFit: 'contain' }}
            />
          ) : (
            <ReactCompareSlider
              handle={<OrangeDragHandle />}
              itemOne={
                <ReactCompareSliderImage
                  src={originalUrl}
                  alt="Original photo"
                  style={{ maxHeight, width: 'auto', objectFit: 'contain' }}
                />
              }
              itemTwo={
                <ReactCompareSliderImage
                  src={processedUrl || originalUrl}
                  alt="Edited photo"
                  style={{
                    maxHeight,
                    width: 'auto',
                    objectFit: 'contain',
                    filter: customCss || undefined,
                  }}
                />
              }
              style={{ maxHeight }}
            />
          )}
        </div>

        <div className="pointer-events-none absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-[#1A1A18]/85 text-[#FFFBF5] font-mono text-[11px] font-medium">
          {beforeLabel}
        </div>
        <div className="pointer-events-none absolute top-3.5 right-3.5 px-3 py-1 rounded-full bg-[#FFC53D] text-[#191817] font-mono text-[11px] font-semibold shadow-sm">
          {afterLabel}
        </div>
      </div>

      {width > 0 && height > 0 && (
        <div className="mt-2.5 font-mono text-[11px] text-[#9A948C]">
          {width} × {height} px · {fitToScreen ? 'Fit' : `${zoom}%`}
        </div>
      )}
    </div>
  );
}
