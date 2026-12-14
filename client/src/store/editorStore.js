import { create } from 'zustand';

const savedQuality =
  typeof window !== 'undefined' ? localStorage.getItem('ziess_quality_mode') || 'balanced' : 'balanced';

export const useEditorStore = create((set) => ({
  currentImage: null,
  originalUrl: '',
  processedUrl: '',
  previewUrl: '',
  sheetUrl: '',
  viewMode: 'compare', // 'compare' | 'canvas' | 'result'
  activeTab: 'agent', // 'agent' | 'manual' | 'background' | 'export'

  // Quality & Inspection controls
  qualityMode: ['fast', 'balanced', 'high'].includes(savedQuality) ? savedQuality : 'balanced',
  keepNaturalShadow: false,
  previewBackdrop: 'transparent', // 'original' | 'transparent' | 'white' | 'custom'
  customBackdropColor: '#FFF3E6',
  zoom: 100, // percentage (50 - 200), with fitToScreen toggle
  fitToScreen: true,
  zoomFocusEdge: false,

  // Status, Timing & Diagnostics
  processing: false,
  processingLabel: '',
  loadingStep: 0, // 0=Uploading, 1=AI Cutting, 2=Refining Edges, 3=Done
  lastDurationMs: 0,
  lastProvider: '',
  lastCached: false,
  isLowLight: false,
  lastError: '',

  agentMessages: [
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Upload a photo and tell me what you need in English or Hinglish. Try "Make it Amazon ready", "Passport photo bana do", or "Diwali offer poster".',
      steps: [],
      critic: null,
    },
  ],
  adjustments: {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    filter: 'none',
  },

  setQualityMode: (qualityMode) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('ziess_quality_mode', qualityMode);
    }
    set({ qualityMode });
  },

  setKeepNaturalShadow: (keepNaturalShadow) => set({ keepNaturalShadow }),
  setPreviewBackdrop: (previewBackdrop) => set({ previewBackdrop }),
  setCustomBackdropColor: (customBackdropColor) => set({ customBackdropColor }),
  setZoom: (zoom) => set({ zoom, fitToScreen: false, zoomFocusEdge: false }),
  setFitToScreen: () => set({ fitToScreen: true, zoom: 100, zoomFocusEdge: false }),
  triggerZoomToEdge: () => set({ fitToScreen: false, zoom: 200, zoomFocusEdge: true, viewMode: 'result' }),

  setCurrentImage: (image, diagnostics = null) =>
    set({
      currentImage: image,
      originalUrl: image?.originalUrl || '',
      processedUrl: image?.processedUrl || image?.originalUrl || '',
      previewUrl: image?.previewUrl || image?.processedUrl || image?.originalUrl || '',
      sheetUrl: '',
      isLowLight: Boolean(diagnostics?.isLowLight),
      lastError: '',
      lastDurationMs: 0,
      lastCached: false,
      fitToScreen: true,
      zoom: 100,
      zoomFocusEdge: false,
    }),

  setProcessedResult: ({ image, sheetUrl, processingMs, provider, cached, isLowLight }) =>
    set((state) => ({
      currentImage: image || state.currentImage,
      processedUrl: image?.processedUrl || state.processedUrl,
      previewUrl: image?.previewUrl || image?.processedUrl || state.previewUrl,
      sheetUrl: sheetUrl !== undefined ? sheetUrl : state.sheetUrl,
      lastDurationMs: typeof processingMs === 'number' ? processingMs : state.lastDurationMs,
      lastProvider: provider || state.lastProvider,
      lastCached: Boolean(cached),
      isLowLight: typeof isLowLight === 'boolean' ? isLowLight : state.isLowLight,
      lastError: '',
      viewMode: 'compare',
    })),

  setViewMode: (viewMode) => set({ viewMode }),
  setActiveTab: (activeTab) => set({ activeTab }),
  setProcessing: (processing, processingLabel = '', loadingStep = 1) =>
    set({ processing, processingLabel, loadingStep }),
  setLoadingStep: (loadingStep) => set({ loadingStep }),
  setLastError: (lastError) => set({ lastError }),
  setAdjustments: (patch) =>
    set((state) => ({
      adjustments: { ...state.adjustments, ...patch },
    })),
  resetAdjustments: () =>
    set({
      adjustments: { brightness: 100, contrast: 100, saturation: 100, filter: 'none' },
    }),

  pushAgentMessage: (msg) =>
    set((state) => ({
      agentMessages: [...state.agentMessages, { id: `${Date.now()}-${Math.random()}`, ...msg }],
    })),

  clearEditor: () =>
    set({
      currentImage: null,
      originalUrl: '',
      processedUrl: '',
      previewUrl: '',
      sheetUrl: '',
      viewMode: 'compare',
      isLowLight: false,
      lastError: '',
      lastDurationMs: 0,
      lastProvider: '',
      lastCached: false,
      fitToScreen: true,
      zoom: 100,
      zoomFocusEdge: false,
      adjustments: { brightness: 100, contrast: 100, saturation: 100, filter: 'none' },
    }),
}));
