import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getPaper } from '../../api/client'
import { useReaderStore } from '../../store/useReaderStore'
import type { PaperDetail } from '../../types'
import PdfViewer from './PdfViewer'
import AnalysisPanel from './AnalysisPanel'
import QAPanel from './QAPanel'
import CriticalPanel from './CriticalPanel'
import ModelSwitcher from '../ModelSwitcher'

export default function ReaderPage() {
  const { paperId } = useParams<{ paperId: string }>()
  const [paper, setPaper] = useState<PaperDetail | null>(null)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const { activePanel, setActivePanel, setCurrentPaper } = useReaderStore()

  useEffect(() => {
    if (!paperId) return
    getPaper(paperId)
      .then(p => {
        setPaper(p)
        setCurrentPaper({
          paper_id: p.paper_id,
          filename: '',
          title: p.title,
          authors: p.authors,
          abstract: p.abstract,
          page_count: p.page_count,
          section_count: p.sections.length,
          upload_time: '',
        })
      })
      .catch(() => setError('Paper not found.'))
  }, [paperId])

  if (error) return <div style={{ padding: 40, color: '#f87171' }}>{error}</div>
  if (!paper || !paperId) return <div style={{ padding: 40, color: '#64748b' }}>Loading…</div>

  const pdfUrl = `/api/v1/papers/${paperId}/file`

  const tabs = [
    { key: 'analysis', label: 'Analysis' },
    { key: 'qa', label: 'Q&A' },
    { key: 'critical', label: 'Critical' },
  ] as const

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header style={{
        padding: '10px 20px',
        borderBottom: '1px solid #2d2d44',
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        background: '#0f0f13',
        flexShrink: 0,
      }}>
        <button
          onClick={() => navigate('/library')}
          style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: 13 }}
        >
          ← Library
        </button>
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <div style={{ fontWeight: 600, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{paper.title}</div>
          {paper.authors.length > 0 && (
            <div style={{ color: '#64748b', fontSize: 12 }}>
              {paper.authors.slice(0, 3).join(', ')}{paper.authors.length > 3 ? ' et al.' : ''}
            </div>
          )}
        </div>
        <ModelSwitcher />
      </header>

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        <div style={{ flex: '0 0 58%', borderRight: '1px solid #2d2d44', overflow: 'hidden' }}>
          <PdfViewer paperId={paperId} fileUrl={pdfUrl} />
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ display: 'flex', borderBottom: '1px solid #2d2d44', flexShrink: 0 }}>
            {tabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActivePanel(tab.key)}
                style={{
                  flex: 1,
                  padding: '10px 0',
                  background: 'none',
                  border: 'none',
                  borderBottom: `2px solid ${activePanel === tab.key ? '#6366f1' : 'transparent'}`,
                  color: activePanel === tab.key ? '#e2e8f0' : '#64748b',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: activePanel === tab.key ? 600 : 400,
                  transition: 'all 0.15s',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ flex: 1, overflow: 'hidden' }}>
            {activePanel === 'analysis' && <AnalysisPanel paperId={paperId} />}
            {activePanel === 'qa' && <QAPanel paperId={paperId} />}
            {activePanel === 'critical' && <CriticalPanel paperId={paperId} />}
          </div>
        </div>
      </div>
    </div>
  )
}
