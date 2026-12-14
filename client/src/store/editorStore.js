import { create } from 'zustand';

export const useEditorStore = create((set) => ({
  currentImage: null,
  originalUrl: '',
  processedUrl: '',
  sheetUrl: '',
  viewMode: 'compare', // 'compare' | 'canvas' | 'result'
  activeTab: 'agent', // 'agent' | 'manual' | 'background' | 'export'
  processing: false,
  processingLabel: '',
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

  setCurrentImage: (image) =>
    set({
      currentImage: image,
      originalUrl: image?.originalUrl || '',
      processedUrl: image?.processedUrl || image?.originalUrl || '',
      sheetUrl: '',
    }),

  setProcessedResult: ({ image, sheetUrl }) =>
    set((state) => ({
      currentImage: image || state.currentImage,
      processedUrl: image?.processedUrl || state.processedUrl,
      sheetUrl: sheetUrl !== undefined ? sheetUrl : state.sheetUrl,
      viewMode: 'compare',
    })),

  setViewMode: (viewMode) => set({ viewMode }),
  setActiveTab: (activeTab) => set({ activeTab }),
  setProcessing: (processing, processingLabel = '') => set({ processing, processingLabel }),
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
      sheetUrl: '',
      viewMode: 'compare',
      adjustments: { brightness: 100, contrast: 100, saturation: 100, filter: 'none' },
    }),
}));
