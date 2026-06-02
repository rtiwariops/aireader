import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listPapers, deletePaper } from '../../api/client'
import type { PaperMeta } from '../../types'
import UploadDropzone from './UploadDropzone'
import PaperSearch from './PaperSearch'

type AddMode = 'search' | 'upload'

export default function PaperLibrary() {
  const [papers, setPapers] = useState<PaperMeta[]>([])
  const [loading, setLoading] = useState(true)
  const [addMode, setAddMode] = useState<AddMode>('search')
  const navigate = useNavigate()

  useEffect(() => {
    listPapers().then(setPapers).catch(console.error).finally(() => setLoading(false))
  }, [])

  function onPaperAdded(paper: PaperMeta) {
    setPapers(ps => [paper, ...ps])
    navigate(`/reader/${paper.paper_id}`)
  }

  async function handleDelete(e: React.MouseEvent, id: string) {
    e.stopPropagation()
    if (!confirm('Delete this paper?')) return
    await deletePaper(id)
    setPapers(ps => ps.filter(p => p.paper_id !== id))
  }

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '40px 24px' }}>
      <header style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 28, fontWeight: 700, marginBottom: 4 }}>AIReader</div>
        <div style={{ color: '#64748b', fontSize: 14 }}>Deep research paper reading, powered by AI</div>
      </header>

      <div style={{ background: '#1a1a24', border: '1px solid #2d2d44', borderRadius: 12, padding: 20, marginBottom: 40 }}>
        <div style={{ display: 'flex', gap: 0, marginBottom: 20, background: '#0f0f13', borderRadius: 8, padding: 4 }}>
          {(['search', 'upload'] as AddMode[]).map(mode => (
            <button
              key={mode}
              onClick={() => setAddMode(mode)}
              style={{
                flex: 1,
                padding: '8px 0',
                background: addMode === mode ? '#6366f1' : 'none',
                border: 'none',
                borderRadius: 6,
                color: addMode === mode ? '#fff' : '#64748b',
                cursor: 'pointer',
                fontSize: 14,
                fontWeight: addMode === mode ? 600 : 400,
                transition: 'all 0.15s',
              }}
            >
              {mode === 'search' ? '🔍 Search arXiv' : '📄 Upload PDF'}
            </button>
          ))}
        </div>

        {addMode === 'search'
          ? <PaperSearch onImported={onPaperAdded} />
          : <UploadDropzone onUploaded={onPaperAdded} />
        }
      </div>

      <div>
        <h2 style={{ fontSize: 13, fontWeight: 600, color: '#64748b', marginBottom: 16, textTransform: 'uppercase', letterSpacing: 1 }}>
          Library {papers.length > 0 && `· ${papers.length} paper${papers.length > 1 ? 's' : ''}`}
        </h2>

        {loading && <div style={{ color: '#64748b' }}>Loading…</div>}

        {!loading && papers.length === 0 && (
          <div style={{ color: '#475569', textAlign: 'center', padding: '40px 0', fontSize: 14 }}>
            No papers yet. Search arXiv or upload a PDF to get started.
          </div>
        )}

        <div style={{ display: 'grid', gap: 10 }}>
          {papers.map(paper => (
            <div
              key={paper.paper_id}
              onClick={() => navigate(`/reader/${paper.paper_id}`)}
              style={{
                background: '#1e1e2e',
                border: '1px solid #2d2d44',
                borderRadius: 10,
                padding: '14px 18px',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                transition: 'border-color 0.15s',
              }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = '#6366f1')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = '#2d2d44')}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {paper.title}
                </div>
                {paper.authors.length > 0 && (
                  <div style={{ color: '#94a3b8', fontSize: 13, marginBottom: 4 }}>
                    {paper.authors.slice(0, 3).join(', ')}{paper.authors.length > 3 ? ' et al.' : ''}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 12, color: '#64748b', fontSize: 12 }}>
                  <span>{paper.page_count} pages</span>
                  <span>{paper.section_count} sections</span>
                  <span>{new Date(paper.upload_time).toLocaleDateString()}</span>
                </div>
              </div>
              <button
                onClick={e => handleDelete(e, paper.paper_id)}
                style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontSize: 16, padding: '0 0 0 12px' }}
                title="Delete paper"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
