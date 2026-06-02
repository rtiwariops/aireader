export type LLMProvider = 'ollama' | 'claude' | 'openai'

export interface PaperMeta {
  paper_id: string
  filename: string
  title: string
  authors: string[]
  abstract: string
  page_count: number
  section_count: number
  upload_time: string
}

export interface SectionMeta {
  name: string
  char_count: number
}

export interface PaperDetail {
  paper_id: string
  title: string
  authors: string[]
  abstract: string
  page_count: number
  sections: SectionMeta[]
}

export interface ChunkResult {
  text: string
  section: string
  page: number
  score: number
}

export interface QATurn {
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  sources?: ChunkResult[]
}

export interface ConfigResponse {
  ollama_available: boolean
  ollama_models: string[]
  claude_configured: boolean
  openai_configured: boolean
  default_provider: string
}

export interface ArxivResult {
  arxiv_id: string
  title: string
  authors: string[]
  abstract: string
  published: string
  pdf_url: string
  arxiv_url: string
  categories: string[]
}

export type CriticalDimension =
  | 'assumptions'
  | 'reproducibility'
  | 'statistical_validity'
  | 'missing_baselines'
  | 'scope_limitations'
  | 'novelty'
