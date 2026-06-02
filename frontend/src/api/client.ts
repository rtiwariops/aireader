import type { PaperMeta, PaperDetail, ConfigResponse, LLMProvider, ChunkResult, ArxivResult } from '../types'

const BASE = '/api/v1'

export async function searchArxiv(query: string, maxResults = 12): Promise<ArxivResult[]> {
  const res = await fetch(`${BASE}/search?q=${encodeURIComponent(query)}&max_results=${maxResults}`)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function importPaper(paper: ArxivResult): Promise<PaperMeta> {
  const res = await fetch(`${BASE}/papers/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      pdf_url: paper.pdf_url,
      title: paper.title,
      authors: paper.authors,
      abstract: paper.abstract,
      arxiv_id: paper.arxiv_id,
    }),
  })
  if (!res.ok) throw new Error(await res.text())
  const data = await res.json()
  return { ...data, filename: `${paper.arxiv_id}.pdf`, upload_time: new Date().toISOString() }
}

export async function uploadPaper(file: File): Promise<PaperMeta> {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch(`${BASE}/papers/upload`, { method: 'POST', body: form })
  if (!res.ok) throw new Error(await res.text())
  const data = await res.json()
  return { ...data, upload_time: new Date().toISOString() }
}

export async function listPapers(): Promise<PaperMeta[]> {
  const res = await fetch(`${BASE}/papers`)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function getPaper(paperId: string): Promise<PaperDetail> {
  const res = await fetch(`${BASE}/papers/${paperId}`)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function deletePaper(paperId: string): Promise<void> {
  const res = await fetch(`${BASE}/papers/${paperId}`, { method: 'DELETE' })
  if (!res.ok) throw new Error(await res.text())
}

export async function getConfig(): Promise<ConfigResponse> {
  const res = await fetch(`${BASE}/config`)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function explainTerm(
  paperId: string,
  selectedText: string,
  surroundingContext: string,
  provider: LLMProvider,
  model?: string
): Promise<string> {
  const res = await fetch(`${BASE}/papers/${paperId}/explain-term`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ selected_text: selectedText, surrounding_context: surroundingContext, provider, model }),
  })
  if (!res.ok) throw new Error(await res.text())
  const data = await res.json()
  return data.explanation
}

export type SSEEvent =
  | { event: 'token'; token: string }
  | { event: 'sources'; sources: ChunkResult[]; session_id: string }
  | { event: 'done' }

export async function* streamAnalyze(
  paperId: string,
  provider: LLMProvider,
  model?: string
): AsyncGenerator<string> {
  const res = await fetch(`${BASE}/papers/${paperId}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider, model }),
  })
  if (!res.ok) throw new Error(await res.text())
  yield* readSSETokens(res)
}

export async function* streamCritical(
  paperId: string,
  dimension: string,
  provider: LLMProvider,
  model?: string
): AsyncGenerator<string> {
  const res = await fetch(`${BASE}/papers/${paperId}/critical`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dimension, provider, model }),
  })
  if (!res.ok) throw new Error(await res.text())
  yield* readSSETokens(res)
}

export interface QAStreamResult {
  sources: ChunkResult[]
  sessionId: string
  tokens: AsyncGenerator<string>
}

export async function streamQA(
  paperId: string,
  question: string,
  provider: LLMProvider,
  model?: string,
  sessionId?: string
): Promise<{ sources: ChunkResult[]; sessionId: string; answerGen: AsyncGenerator<string> }> {
  const res = await fetch(`${BASE}/papers/${paperId}/qa/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, provider, model, session_id: sessionId }),
  })
  if (!res.ok) throw new Error(await res.text())

  const reader = res.body!.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  async function readNext(): Promise<{ event: string; data: string } | null> {
    while (true) {
      const newline = buffer.indexOf('\n\n')
      if (newline !== -1) {
        const block = buffer.slice(0, newline)
        buffer = buffer.slice(newline + 2)
        const dataLine = block.split('\n').find(l => l.startsWith('data: '))
        if (dataLine) return { event: 'data', data: dataLine.slice(6) }
        continue
      }
      const { done, value } = await reader.read()
      if (done) return null
      buffer += decoder.decode(value, { stream: true })
    }
  }

  const sourcesEvent = await readNext()
  let sources: ChunkResult[] = []
  let sessionId2 = ''
  if (sourcesEvent) {
    const parsed = JSON.parse(sourcesEvent.data)
    sources = parsed.sources || []
    sessionId2 = parsed.session_id || ''
  }

  async function* tokenGen(): AsyncGenerator<string> {
    while (true) {
      const ev = await readNext()
      if (!ev || ev.data === '[DONE]') break
      const parsed = JSON.parse(ev.data)
      if (parsed.token) yield parsed.token
    }
  }

  return { sources, sessionId: sessionId2, answerGen: tokenGen() }
}

async function* readSSETokens(res: Response): AsyncGenerator<string> {
  const reader = res.body!.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const parts = buffer.split('\n\n')
    buffer = parts.pop() || ''
    for (const part of parts) {
      const dataLine = part.split('\n').find(l => l.startsWith('data: '))
      if (!dataLine) continue
      const data = dataLine.slice(6)
      if (data === '[DONE]') return
      try {
        const parsed = JSON.parse(data)
        if (parsed.token) yield parsed.token
      } catch {
        // ignore malformed lines
      }
    }
  }
}
