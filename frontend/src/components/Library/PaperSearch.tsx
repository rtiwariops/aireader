import { useState } from 'react'
import { searchArxiv, importPaper } from '../../api/client'
import type { ArxivResult, PaperMeta } from '../../types'

interface Props {
  onImported: (paper: PaperMeta) => void
}

export default function PaperSearch({ onImported }: Props) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<ArxivResult[]>([])
  const [searching, setSearching] = useState(false)
  const [importing, setImporting] = useState<string | null>(null)
  const [error, setError] = useState('')

  async function handleSearch() {
    const q = query.trim()
    if (!q) return
    setError('')
    setSearching(true)
    setResults([])
    try {
      const res = await searchArxiv(q)
      setResults(res)
      if (res.length === 0) setError('No results found. Try different keywords.')
    } catch {
      setError('Search failed. Check your internet connection.')
    } finally {
      setSearching(false)
    }
  }

  async function handleImport(paper: ArxivResult) {
    setImporting(paper.arxiv_id)
    try {
      const imported = await importPaper(paper)
      onImported(imported)
      setResults(r => r.filter(p => p.arxiv_id !== paper.arxiv_id))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed.')
    } finally {
      setImporting(null)
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
          placeholder="Search arXiv — title, author, topic (e.g. 'attention mechanism transformer')"
          style={{
            flex: 1,
            background: '#1e1e2e',
            border: '1px solid #334155',
            borderRadius: 8,
            color: '#e2e8f0',
            padding: '10px 14px',
            fontSize: 14,
            outline: 'none',
          }}
          onFocus={e => (e.target.style.borderColor = '#6366f1')}
          onBlur={e => (e.target.style.borderColor = '#334155')}
        />
        <button
          onClick={handleSearch}
          disabled={searching || !query.trim()}
          style={{
            background: '#6366f1',
            border: 'none',
            borderRadius: 8,
            color: '#fff',
            padding: '10px 20px',
            cursor: searching ? 'default' : 'pointer',
            fontSize: 14,
            fontWeight: 600,
            opacity: searching || !query.trim() ? 0.6 : 1,
            whiteSpace: 'nowrap',
          }}
        >
          {searching ? 'Searching…' : 'Search'}
        </button>
      </div>

      {error && <div style={{ color: '#f87171', fontSize: 13, marginBottom: 12 }}>{error}</div>}

      {results.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 520, overflowY: 'auto' }}>
          {results.map(paper => (
            <div
              key={paper.arxiv_id}
              style={{
                background: '#1e1e2e',
                border: '1px solid #2d2d44',
                borderRadius: 10,
                padding: '14px 16px',
                display: 'flex',
                gap: 14,
                alignItems: 'flex-start',
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, marginBottom: 4, lineHeight: 1.4 }}>{paper.title}</div>
                <div style={{ color: '#94a3b8', fontSize: 12, marginBottom: 6 }}>
                  {paper.authors.slice(0, 4).join(', ')}{paper.authors.length > 4 ? ' et al.' : ''} · {paper.published}
                </div>
                {paper.categories.length > 0 && (
                  <div style={{ marginBottom: 8, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {paper.categories.slice(0, 4).map(c => (
                      <span key={c} style={{ background: '#2d2d44', borderRadius: 4, padding: '1px 6px', fontSize: 11, color: '#94a3b8' }}>{c}</span>
                    ))}
                  </div>
                )}
                <div style={{ color: '#64748b', fontSize: 12, lineHeight: 1.5, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>
                  {paper.abstract}
                </div>
                <a
                  href={paper.arxiv_url}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: '#6366f1', fontSize: 12, marginTop: 6, display: 'inline-block' }}
                >
                  arXiv:{paper.arxiv_id} ↗
                </a>
              </div>
              <button
                onClick={() => handleImport(paper)}
                disabled={importing === paper.arxiv_id}
                style={{
                  background: importing === paper.arxiv_id ? '#2d2d44' : '#6366f1',
                  border: 'none',
                  borderRadius: 8,
                  color: '#fff',
                  padding: '8px 14px',
                  cursor: importing === paper.arxiv_id ? 'default' : 'pointer',
                  fontSize: 13,
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {importing === paper.arxiv_id ? 'Importing…' : '+ Add'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
