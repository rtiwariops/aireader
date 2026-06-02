import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listPapers, deletePaper } from '../../api/client'
import type { PaperMeta } from '../../types'
import UploadDropzone from './UploadDropzone'

export default function PaperLibrary() {
  const [papers, setPapers] = useState<PaperMeta[]>([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    listPapers().then(setPapers).catch(console.error).finally(() => setLoading(false))
  }, [])

  async function handleDelete(e: React.MouseEvent, id: string) {
    e.stopPropagation()
    if (!confirm('Delete this paper?')) return
    await deletePaper(id)
    setPapers(ps => ps.filter(p => p.paper_id !== id))
  }

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '40px 24px' }}>
      <header style={{ marginBottom: 32, display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontSize: 28, fontWeight: 700 }}>AIReader</span>
        <span style={{ color: '#64748b', fontSize: 14, marginTop: 6 }}>Deep research paper reading, powered by AI</span>
      </header>

      <UploadDropzone onUploaded={(paper) => {
        setPapers(ps => [paper, ...ps])
        navigate(`/reader/${paper.paper_id}`)
      }} />

      <div style={{ marginTop: 40 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, color: '#94a3b8', marginBottom: 16, textTransform: 'uppercase', letterSpacing: 1 }}>
          Library {papers.length > 0 && `· ${papers.length} paper${papers.length > 1 ? 's' : ''}`}
        </h2>

        {loading && <div style={{ color: '#64748b' }}>Loading…</div>}

        {!loading && papers.length === 0 && (
          <div style={{ color: '#475569', textAlign: 'center', padding: '40px 0' }}>
            No papers yet. Upload one above to get started.
          </div>
        )}

        <div style={{ display: 'grid', gap: 12 }}>
          {papers.map(paper => (
            <div
              key={paper.paper_id}
              onClick={() => navigate(`/reader/${paper.paper_id}`)}
              style={{
                background: '#1e1e2e',
                border: '1px solid #2d2d44',
                borderRadius: 10,
                padding: '16px 20px',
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
                onClick={(e) => handleDelete(e, paper.paper_id)}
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
