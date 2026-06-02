import { useState } from 'react'
import { explainTerm } from '../../api/client'
import { useReaderStore } from '../../store/useReaderStore'

interface Props {
  paperId: string
  text: string
  x: number
  y: number
  onClose: () => void
}

export default function SelectionTooltip({ paperId, text, x, y, onClose }: Props) {
  const [state, setState] = useState<'idle' | 'loading' | 'done'>('idle')
  const [explanation, setExplanation] = useState('')
  const { provider, model } = useReaderStore()

  async function handleExplain() {
    setState('loading')
    try {
      const result = await explainTerm(paperId, text, '', provider, model)
      setExplanation(result)
      setState('done')
    } catch {
      setExplanation('Failed to get explanation.')
      setState('done')
    }
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: 'translateX(-50%) translateY(-100%)',
        zIndex: 100,
        background: '#1e1e2e',
        border: '1px solid #6366f1',
        borderRadius: 10,
        padding: 14,
        minWidth: 260,
        maxWidth: 380,
        boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
        <div style={{ fontSize: 12, color: '#94a3b8', fontStyle: 'italic', flex: 1, marginRight: 8, wordBreak: 'break-word' }}>
          "{text.slice(0, 80)}{text.length > 80 ? '…' : ''}"
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 14, padding: 0 }}>✕</button>
      </div>

      {state === 'idle' && (
        <button
          onClick={handleExplain}
          style={{ background: '#6366f1', border: 'none', borderRadius: 6, color: '#fff', padding: '6px 12px', cursor: 'pointer', fontSize: 13, width: '100%' }}
        >
          Explain this
        </button>
      )}

      {state === 'loading' && (
        <div style={{ color: '#94a3b8', fontSize: 13 }}>Thinking…</div>
      )}

      {state === 'done' && (
        <div style={{ color: '#e2e8f0', fontSize: 13, lineHeight: 1.6 }}>{explanation}</div>
      )}
    </div>
  )
}
