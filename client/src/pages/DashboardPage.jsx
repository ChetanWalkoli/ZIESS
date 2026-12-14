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
} from 'lucide-react';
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
import { useEditorStore } from '../store/editorStore';

const RIGHT_TABS = [
  { id: 'agent', label: 'Chat', icon: MessageSquare },
  { id: 'manual', label: 'Edit', icon: Sliders },
  { id: 'background', label: 'BG', icon: Palette },
  { id: 'export', label: 'Export', icon: Download },
];

export default function DashboardPage() {
  const {
    currentImage,
    originalUrl,
    processedUrl,
    viewMode,
    setViewMode,
    activeTab,
    setActiveTab,
    processing,
    processingLabel,
    adjustments,
    clearEditor,
  } = useEditorStore();

  return (
    <StudioLayout>
      {/* Top Studio Bar — Light, Clean, Figma / Canva Style */}
      <header className="h-16 px-4 sm:px-6 border-b border-[#EDE6DA] bg-white flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-4 min-w-0">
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
        </div>

        <div className="flex items-center gap-3">
          {currentImage && (
            <Button size="sm" variant="secondary" onClick={clearEditor}>
              <Upload className="w-3.5 h-3.5" strokeWidth={1.8} />
              New Photo
            </Button>
          )}
          <CreditWidget />
        </div>
      </header>

      {/* Center White Canvas + Right White Inspector/Chat */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Center Canvas Workspace */}
        <section className="flex-1 relative bg-white flex items-center justify-center min-h-[460px] overflow-hidden">
          {processing && (
            <div className="absolute inset-0 z-20 bg-[#FFFBF5]/85 backdrop-blur-sm flex flex-col items-center justify-center gap-4 p-6">
              <div className="w-64 h-40 rounded-2xl skeleton-shimmer border border-[#EDE6DA]" />
              <div className="px-4 py-1.5 rounded-full bg-white border border-[#EDE6DA] font-mono text-xs font-medium text-[#191817] shadow-sm">
                {processingLabel || 'Editing your photo...'}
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
            <div className="p-6 flex flex-col items-center justify-center">
              <img
                src={processedUrl || originalUrl}
                alt="Processed output"
                className="max-h-[68vh] max-w-full rounded-2xl border border-[#EDE6DA] checkerboard object-contain shadow-[0_20px_50px_rgba(25,24,23,0.08)]"
              />
            </div>
          ) : (
            <BeforeAfterSlider
              originalUrl={originalUrl}
              processedUrl={processedUrl}
              adjustments={adjustments}
              width={currentImage.width}
              height={currentImage.height}
            />
          )}
        </section>

        {/* Right Panel (White, 370px) */}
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
