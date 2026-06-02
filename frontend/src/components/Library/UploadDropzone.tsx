import { useState, useRef, DragEvent } from 'react'
import { uploadPaper } from '../../api/client'
import type { PaperMeta } from '../../types'

interface Props {
  onUploaded: (paper: PaperMeta) => void
}

export default function UploadDropzone({ onUploaded }: Props) {
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleFile(file: File) {
    if (!file.name.endsWith('.pdf')) {
      setError('Only PDF files are supported.')
      return
    }
    setError('')
    setLoading(true)
    try {
      const paper = await uploadPaper(file)
      onUploaded(paper)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Upload failed.')
    } finally {
      setLoading(false)
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  return (
    <div>
      <div
        onClick={() => !loading && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        style={{
          border: `2px dashed ${dragging ? '#6366f1' : '#334155'}`,
          borderRadius: 12,
          padding: '40px 24px',
          textAlign: 'center',
          cursor: loading ? 'default' : 'pointer',
          background: dragging ? 'rgba(99,102,241,0.08)' : 'rgba(255,255,255,0.03)',
          transition: 'all 0.2s',
        }}
      >
        <div style={{ fontSize: 32, marginBottom: 8 }}>📄</div>
        {loading ? (
          <div style={{ color: '#94a3b8' }}>Processing paper… this may take a minute.</div>
        ) : (
          <>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>Drop a PDF here or click to browse</div>
            <div style={{ color: '#64748b', fontSize: 14 }}>Research papers, preprints, technical reports</div>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept=".pdf"
          style={{ display: 'none' }}
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
        />
      </div>
      {error && <div style={{ color: '#f87171', marginTop: 8, fontSize: 14 }}>{error}</div>}
    </div>
  )
}
