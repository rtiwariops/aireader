import { useState, useRef, useCallback } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import SelectionTooltip from './SelectionTooltip'

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

interface Props {
  paperId: string
  fileUrl: string
}

export default function PdfViewer({ paperId, fileUrl }: Props) {
  const [numPages, setNumPages] = useState(0)
  const [scale, setScale] = useState(1.2)
  const [selection, setSelection] = useState<{ text: string; x: number; y: number } | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const handleMouseUp = useCallback(() => {
    const sel = window.getSelection()
    if (!sel || sel.isCollapsed) {
      setSelection(null)
      return
    }
    const text = sel.toString().trim()
    if (!text || text.length < 3) {
      setSelection(null)
      return
    }
    const range = sel.getRangeAt(0)
    const rect = range.getBoundingClientRect()
    const containerRect = containerRef.current?.getBoundingClientRect()
    if (!containerRect) return
    setSelection({
      text,
      x: rect.left - containerRect.left + rect.width / 2,
      y: rect.top - containerRect.top - 8,
    })
  }, [])

  return (
    <div
      ref={containerRef}
      style={{ position: 'relative', overflowY: 'auto', height: '100%', background: '#1a1a24' }}
      onMouseUp={handleMouseUp}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', borderBottom: '1px solid #2d2d44', position: 'sticky', top: 0, background: '#1a1a24', zIndex: 10 }}>
        <button onClick={() => setScale(s => Math.max(0.5, s - 0.2))} style={btnStyle}>−</button>
        <span style={{ color: '#94a3b8', fontSize: 13 }}>{Math.round(scale * 100)}%</span>
        <button onClick={() => setScale(s => Math.min(2.5, s + 0.2))} style={btnStyle}>+</button>
      </div>

      <div style={{ padding: '16px 0' }}>
        <Document
          file={fileUrl}
          onLoadSuccess={({ numPages }) => setNumPages(numPages)}
          loading={<div style={{ color: '#64748b', padding: 24 }}>Loading PDF…</div>}
          error={<div style={{ color: '#f87171', padding: 24 }}>Failed to load PDF.</div>}
        >
          {Array.from({ length: numPages }, (_, i) => (
            <div key={i} style={{ marginBottom: 12, display: 'flex', justifyContent: 'center' }}>
              <Page
                pageNumber={i + 1}
                scale={scale}
                renderAnnotationLayer
                renderTextLayer
              />
            </div>
          ))}
        </Document>
      </div>

      {selection && (
        <SelectionTooltip
          paperId={paperId}
          text={selection.text}
          x={selection.x}
          y={selection.y}
          onClose={() => setSelection(null)}
        />
      )}
    </div>
  )
}

const btnStyle: React.CSSProperties = {
  background: '#2d2d44',
  border: 'none',
  borderRadius: 4,
  color: '#e2e8f0',
  width: 28,
  height: 28,
  cursor: 'pointer',
  fontSize: 16,
}
