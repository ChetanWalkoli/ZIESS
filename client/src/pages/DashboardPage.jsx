import React from 'react';
import {
  MessageSquare,
  Sliders,
  Palette,
  Download,
  Upload,
  Columns2,
  PenTool,
  Image as ImageIcon,
  ZoomIn,
  AlertTriangle,
  RefreshCw,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';
import StudioLayout from '../components/StudioLayout';
import UploadZone from '../components/editor/UploadZone';
import BeforeAfterSlider from '../components/editor/BeforeAfterSlider';
import EditorCanvas from '../components/editor/EditorCanvas';
import AgentChat from '../components/editor/AgentChat';
import Toolbar from '../components/editor/Toolbar';
import BackgroundPanel from '../components/editor/BackgroundPanel';
import ExportPanel from '../components/editor/ExportPanel';
import CreditWidget from '../components/CreditWidget';
import { Button } from '../components/ui/button';
import { imageService } from '../services/image.service';
import { useEditorStore } from '../store/editorStore';
import { useCreditStore } from '../store/creditStore';

const RIGHT_TABS = [
  { id: 'agent', label: 'Chat', icon: MessageSquare },
  { id: 'manual', label: 'Edit', icon: Sliders },
  { id: 'background', label: 'BG', icon: Palette },
  { id: 'export', label: 'Export', icon: Download },
];

const QUALITY_OPTIONS = [
  { id: 'fast', label: 'Fast', hint: '800px · ~2s' },
  { id: 'balanced', label: 'Balanced', hint: '1500px · ~4s' },
  { id: 'high', label: 'High Quality', hint: '2000px · ~6s' },
];

const PIPELINE_STEPS = ['Uploading', 'AI Cutting', 'Refining Edges', 'Done'];

export default function DashboardPage() {
  const {
    currentImage,
    originalUrl,
    processedUrl,
    previewUrl,
    viewMode,
    setViewMode,
    activeTab,
    setActiveTab,
    qualityMode,
    setQualityMode,
    keepNaturalShadow,
    previewBackdrop,
    setPreviewBackdrop,
    customBackdropColor,
    setCustomBackdropColor,
    zoom,
    setZoom,
    fitToScreen,
    setFitToScreen,
    zoomFocusEdge,
    triggerZoomToEdge,
    processing,
    loadingStep,
    setProcessing,
    setLoadingStep,
    setProcessedResult,
    lastDurationMs,
    lastCached,
    isLowLight,
    lastError,
    setLastError,
    adjustments,
    clearEditor,
  } = useEditorStore();
  const setCredits = useCreditStore((s) => s.setCredits);

  const handleRetryFallback = async () => {
    if (!currentImage?._id) return;
    setLastError('');
    setProcessing(true, 'Retrying with fallback model...', 1);
    const t = setTimeout(() => setLoadingStep(2), 1400);
    try {
      const res = await imageService.removeBg({
        imageId: currentImage._id,
        qualityMode,
        keepNaturalShadow,
        forceFallback: true,
      });
      setLoadingStep(3);
      setProcessedResult({
        image: res.image,
        processingMs: res.processingMs,
        provider: res.provider,
        cached: res.cached,
      });
      if (typeof res.credits === 'number') setCredits(res.credits);
      toast.success('Cutout completed via fallback model');
    } catch (err) {
      const msg = err.response?.data?.error || 'Fallback processing failed';
      setLastError(msg);
      toast.error(msg);
    } finally {
      clearTimeout(t);
      setProcessing(false);
    }
  };

  // Use sharp 800px previewUrl for canvas speed, full processedUrl when zoomed to 200%
  const displayProcessedUrl = zoom > 100 || zoomFocusEdge ? processedUrl || previewUrl : previewUrl || processedUrl;

  const resultBackdropStyle =
    previewBackdrop === 'white'
      ? { backgroundColor: '#FFFFFF' }
      : previewBackdrop === 'custom'
        ? { backgroundColor: customBackdropColor }
        : {};

  return (
    <StudioLayout>
      {/* Top Studio Bar */}
      <header className="min-h-[64px] px-4 sm:px-6 py-2 border-b border-[#EDE6DA] bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <h1 className="font-display text-lg font-bold text-[#191817] truncate">Studio</h1>

          {currentImage && (
            <div className="hidden sm:flex items-center gap-1 p-1 rounded-full bg-[#FFFBF5] border border-[#EDE6DA]">
              {[
                { id: 'compare', label: 'Compare', icon: Columns2 },
                { id: 'canvas', label: 'Canvas', icon: PenTool },
                { id: 'result', label: 'Final', icon: ImageIcon },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setViewMode(m.id)}
                  className={`h-8 px-3.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-all ${
                    viewMode === m.id
                      ? 'bg-[#1A1A18] text-white shadow-xs'
                      : 'text-[#5A5650] hover:text-[#191817]'
                  }`}
                >
                  <m.icon className="w-3.5 h-3.5" strokeWidth={1.8} />
                  {m.label}
                </button>
              ))}
            </div>
          )}

          {/* Quality Mode Toggle (Persisted in localStorage) */}
          <div
            className="flex items-center gap-1 p-1 rounded-full bg-[#FFFBF5] border border-[#EDE6DA]"
            title="Select AI processing resolution"
          >
            {QUALITY_OPTIONS.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => setQualityMode(q.id)}
                title={q.hint}
                className={`h-7 px-2.5 sm:px-3 rounded-full text-[11px] font-semibold transition-all ${
                  qualityMode === q.id
                    ? 'bg-[#FF5C28] text-white shadow-xs'
                    : 'text-[#5A5650] hover:text-[#191817]'
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>

          {lastDurationMs > 0 && (
            <span className="hidden xl:inline-flex items-center px-2.5 py-1 rounded-full bg-[#E9F9F1] border border-[#BCEAD5] font-mono text-[11px] font-medium text-[#128658]">
              {lastCached ? 'Cached · 0 credits' : `Took ${(lastDurationMs / 1000).toFixed(1)}s`}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {currentImage && (
            <Button size="sm" variant="secondary" onClick={clearEditor}>
              <Upload className="w-3.5 h-3.5" strokeWidth={1.8} />
              New Photo
            </Button>
          )}
          <CreditWidget />
        </div>
      </header>

      {/* Main Split */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Center Canvas Workspace */}
        <section className="flex-1 relative bg-white flex flex-col min-h-[480px] overflow-hidden">
          {/* Low-Light Photo Warning */}
          {currentImage && isLowLight && (
            <div className="mx-4 mt-3 px-4 py-2 rounded-xl bg-[#FFF7DC] border border-[#FDE68A] text-xs text-[#A16207] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>This photo is low light. Try a brighter photo for best cut.</span>
            </div>
          )}

          {/* Edge Inspection & Zoom Control Bar */}
          {currentImage && viewMode !== 'canvas' && (
            <div className="px-4 pt-3 pb-1 flex flex-wrap items-center justify-between gap-2 border-b border-[#EDE6DA]/60 bg-[#FFFBF5]/60">
              {/* Backdrop Preview Switcher */}
              <div className="flex flex-wrap items-center gap-1">
                {[
                  { id: 'original', label: 'Original' },
                  { id: 'transparent', label: 'Transparent' },
                  { id: 'white', label: 'White BG' },
                  { id: 'custom', label: 'Custom BG' },
                ].map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setPreviewBackdrop(bg.id)}
                    className={`h-7 px-2.5 rounded-full text-[11px] font-medium border transition-colors ${
                      previewBackdrop === bg.id
                        ? 'bg-[#1A1A18] text-white border-[#1A1A18]'
                        : 'bg-white text-[#5A5650] border-[#EDE6DA] hover:border-[#191817]'
                    }`}
                  >
                    {bg.label}
                  </button>
                ))}
                {previewBackdrop === 'custom' && (
                  <input
                    type="color"
                    value={customBackdropColor}
                    onChange={(e) => setCustomBackdropColor(e.target.value)}
                    className="w-7 h-7 rounded-full border border-[#EDE6DA] bg-white p-0.5 cursor-pointer"
                    title="Pick custom preview backdrop color"
                  />
                )}
              </div>

              {/* Zoom + Zoom to Edge Controls */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={setFitToScreen}
                  className={`h-7 px-2.5 rounded-full text-[11px] font-mono border ${
                    fitToScreen
                      ? 'bg-[#1A1A18] text-white border-[#1A1A18]'
                      : 'bg-white text-[#5A5650] border-[#EDE6DA]'
                  }`}
                >
                  Fit
                </button>
                {[50, 100, 200].map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setZoom(z)}
                    className={`h-7 px-2 rounded-full text-[11px] font-mono border ${
                      !fitToScreen && zoom === z && !zoomFocusEdge
                        ? 'bg-[#1A1A18] text-white border-[#1A1A18]'
                        : 'bg-white text-[#5A5650] border-[#EDE6DA]'
                    }`}
                  >
                    {z}%
                  </button>
                ))}
                <input
                  type="range"
                  min={50}
                  max={200}
                  step={10}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-16 sm:w-20 accent-[#FF5C28] cursor-pointer"
                  aria-label="Zoom level"
                />
                <button
                  type="button"
                  onClick={triggerZoomToEdge}
                  className={`h-7 px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 border transition-colors ${
                    zoomFocusEdge
                      ? 'bg-[#FF5C28] text-white border-[#FF5C28]'
                      : 'bg-[#FFF3E6] text-[#FF5C28] border-[#FFD3BE] hover:bg-[#FF5C28] hover:text-white'
                  }`}
                >
                  <ZoomIn className="w-3 h-3" />
                  Zoom to Edge
                </button>
              </div>
            </div>
          )}

          {/* Stage Area */}
          <div className="flex-1 relative flex items-center justify-center overflow-hidden">
            {/* Step-by-Step Skeleton Shimmer Loading State */}
            {processing && (
              <div className="absolute inset-0 z-20 bg-[#FFFBF5]/90 backdrop-blur-sm flex flex-col items-center justify-center gap-5 p-6">
                <div className="w-72 h-44 rounded-2xl skeleton-shimmer border border-[#EDE6DA]" />
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {PIPELINE_STEPS.map((step, idx) => {
                    const done = idx < loadingStep;
                    const active = idx === loadingStep;
                    return (
                      <div key={step} className="inline-flex items-center gap-1.5 text-xs">
                        <span
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-mono text-[11px] border ${
                            done
                              ? 'bg-[#E9F9F1] text-[#128658] border-[#BCEAD5]'
                              : active
                                ? 'bg-[#1A1A18] text-[#FFC53D] border-[#1A1A18]'
                                : 'bg-white text-[#9A948C] border-[#EDE6DA]'
                          }`}
                        >
                          {done && <Check className="w-3 h-3" strokeWidth={2.5} />}
                          {step}
                          {active ? '...' : ''}
                        </span>
                        {idx < PIPELINE_STEPS.length - 1 && <span className="text-[#9A948C]">→</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Friendly Error Recovery State */}
            {lastError && !processing && currentImage && (
              <div className="absolute bottom-4 left-4 right-4 z-20 p-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] flex flex-wrap items-center justify-between gap-3 shadow-lg">
                <div className="flex items-center gap-2.5 text-xs text-[#DC2626]">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{lastError}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="primary" onClick={handleRetryFallback}>
                    <RefreshCw className="w-3.5 h-3.5" />
                    Retry with Fallback Model
                  </Button>
                  <Button size="sm" variant="secondary" onClick={clearEditor}>
                    Try Different Photo
                  </Button>
                </div>
              </div>
            )}

            {!currentImage ? (
              <div className="w-full px-5 sm:px-8 py-10">
                <UploadZone />
              </div>
            ) : viewMode === 'canvas' ? (
              <EditorCanvas imageUrl={processedUrl || originalUrl} />
            ) : viewMode === 'result' ? (
              <div className="p-4 w-full h-full flex flex-col items-center justify-center overflow-auto">
                <div
                  className={`rounded-2xl overflow-hidden border border-[#EDE6DA] shadow-[0_20px_50px_rgba(25,24,23,0.08)] ${
                    previewBackdrop === 'transparent' ? 'checkerboard' : ''
                  }`}
                  style={resultBackdropStyle}
                >
                  <img
                    src={previewBackdrop === 'original' ? originalUrl : displayProcessedUrl || originalUrl}
                    alt="Processed output"
                    style={{
                      maxHeight: '60vh',
                      transform: `scale(${fitToScreen ? 1 : zoom / 100})`,
                      transformOrigin: zoomFocusEdge ? '50% 18%' : 'center center',
                      transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                    className="max-w-full object-contain"
                  />
                </div>
                {zoomFocusEdge && (
                  <div className="mt-2 font-mono text-[11px] text-[#FF5C28]">
                    200% Edge Inspection · Click &ldquo;Fit&rdquo; to reset view
                  </div>
                )}
              </div>
            ) : (
              <BeforeAfterSlider
                originalUrl={originalUrl}
                processedUrl={displayProcessedUrl}
                adjustments={adjustments}
                width={currentImage.width}
                height={currentImage.height}
                previewBackdrop={previewBackdrop}
                customBackdropColor={customBackdropColor}
                zoom={zoom}
                fitToScreen={fitToScreen}
                zoomFocusEdge={zoomFocusEdge}
              />
            )}
          </div>
        </section>

        {/* Right Panel */}
        <aside className="w-full lg:w-[370px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#EDE6DA] bg-white flex flex-col h-[540px] lg:h-[calc(100vh-4rem)]">
          <div className="grid grid-cols-4 border-b border-[#EDE6DA] p-2 gap-1 shrink-0 bg-[#FFFBF5]">
            {RIGHT_TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`h-9 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                  activeTab === t.id
                    ? 'bg-[#1A1A18] text-white'
                    : 'text-[#5A5650] hover:text-[#191817] hover:bg-[#FFF3E6]'
                }`}
              >
                <t.icon className="w-3.5 h-3.5" strokeWidth={1.8} />
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 min-h-0">
            {activeTab === 'agent' && <AgentChat />}
            {activeTab === 'manual' && <Toolbar />}
            {activeTab === 'background' && <BackgroundPanel />}
            {activeTab === 'export' && <ExportPanel />}
          </div>
        </aside>
      </div>
    </StudioLayout>
  );
}
