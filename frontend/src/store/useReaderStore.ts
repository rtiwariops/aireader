import { create } from 'zustand'
import type { LLMProvider, PaperMeta, QATurn, ChunkResult } from '../types'

interface ReaderStore {
  currentPaper: PaperMeta | null
  activePanel: 'analysis' | 'qa' | 'critical'
  provider: LLMProvider
  model: string | undefined
  qaHistory: QATurn[]
  sessionId: string | undefined
  analysisText: string
  analysisLoading: boolean
  criticalText: string
  criticalLoading: string | null
  lastSources: ChunkResult[]

  setCurrentPaper: (paper: PaperMeta | null) => void
  setActivePanel: (panel: 'analysis' | 'qa' | 'critical') => void
  setProvider: (p: LLMProvider, m?: string) => void
  addQATurn: (turn: QATurn) => void
  setSessionId: (id: string) => void
  setAnalysisText: (text: string) => void
  appendAnalysisToken: (token: string) => void
  setAnalysisLoading: (v: boolean) => void
  setCriticalText: (text: string) => void
  appendCriticalToken: (token: string) => void
  setCriticalLoading: (dim: string | null) => void
  setLastSources: (sources: ChunkResult[]) => void
  resetSession: () => void
}

export const useReaderStore = create<ReaderStore>((set) => ({
  currentPaper: null,
  activePanel: 'analysis',
  provider: 'ollama',
  model: undefined,
  qaHistory: [],
  sessionId: undefined,
  analysisText: '',
  analysisLoading: false,
  criticalText: '',
  criticalLoading: null,
  lastSources: [],

  setCurrentPaper: (paper) => set({ currentPaper: paper, qaHistory: [], sessionId: undefined, analysisText: '', criticalText: '' }),
  setActivePanel: (panel) => set({ activePanel: panel }),
  setProvider: (p, m) => set({ provider: p, model: m }),
  addQATurn: (turn) => set((s) => ({ qaHistory: [...s.qaHistory, turn] })),
  setSessionId: (id) => set({ sessionId: id }),
  setAnalysisText: (text) => set({ analysisText: text }),
  appendAnalysisToken: (token) => set((s) => ({ analysisText: s.analysisText + token })),
  setAnalysisLoading: (v) => set({ analysisLoading: v }),
  setCriticalText: (text) => set({ criticalText: text }),
  appendCriticalToken: (token) => set((s) => ({ criticalText: s.criticalText + token })),
  setCriticalLoading: (dim) => set({ criticalLoading: dim }),
  setLastSources: (sources) => set({ lastSources: sources }),
  resetSession: () => set({ qaHistory: [], sessionId: undefined }),
}))
