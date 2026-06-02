import { useState } from 'react'
import { streamCritical } from '../../api/client'
import { useReaderStore } from '../../store/useReaderStore'
import type { CriticalDimension } from '../../types'

interface Props {
  paperId: string
}

const DIMENSIONS: { key: CriticalDimension; label: string; icon: string }[] = [
  { key: 'assumptions', label: 'Assumptions', icon: '🔍' },
  { key: 'reproducibility', label: 'Reproducibility', icon: '🔬' },
  { key: 'statistical_validity', label: 'Statistics', icon: '📊' },
  { key: 'missing_baselines', label: 'Missing Baselines', icon: '⚖️' },
  { key: 'scope_limitations', label: 'Scope', icon: '🗺️' },
  { key: 'novelty', label: 'Novelty', icon: '💡' },
]

function parseSection(text: string, label: string): string {
  const regex = new RegExp(`${label}:\\s*([\\s\\S]*?)(?=\\n[A-Z_]+:|$)`, 'i')
  const match = text.match(regex)
  return match ? match[1].trim() : ''
}

function parseBullets(text: string): string[] {
  return text.split('\n').map(l => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean)
}

export default function CriticalPanel({ paperId }: Props) {
  const [activeDim, setActiveDim] = useState<CriticalDimension | null>(null)
  const { criticalText, criticalLoading, provider, model, setCriticalText, appendCriticalToken, setCriticalLoading } = useReaderStore()

  async function runCritical(dim: CriticalDimension) {
    setActiveDim(dim)
    setCriticalText('')
    setCriticalLoading(dim)
    try {
      for await (const token of streamCritical(paperId, dim, provider, model)) {
        appendCriticalToken(token)
      }
    } catch {
      appendCriticalToken('\n[Analysis failed. Check backend logs.]')
    } finally {
      setCriticalLoading(null)
    }
  }

  const strengths = parseBullets(parseSection(criticalText, 'STRENGTHS'))
  const weaknesses = parseBullets(parseSection(criticalText, 'WEAKNESSES'))
  const verdict = parseSection(criticalText, 'VERDICT')
  const hasStructured = strengths.length > 0 || weaknesses.length > 0 || verdict

  return (
    <div style={{ padding: 20, overflowY: 'auto', height: '100%' }}>
      <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>Critical Analysis</h3>
      <p style={{ color: '#64748b', fontSize: 13, marginBottom: 20 }}>Select a dimension to analyze the paper.</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 24 }}>
        {DIMENSIONS.map(d => (
          <button
            key={d.key}
            onClick={() => runCritical(d.key)}
            disabled={criticalLoading !== null}
            style={{
              background: activeDim === d.key ? '#6366f1' : '#1e1e2e',
              border: `1px solid ${activeDim === d.key ? '#6366f1' : '#2d2d44'}`,
              borderRadius: 8,
              color: '#e2e8f0',
              padding: '10px 12px',
              cursor: criticalLoading ? 'default' : 'pointer',
              fontSize: 13,
              textAlign: 'left',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              opacity: criticalLoading && criticalLoading !== d.key ? 0.5 : 1,
            }}
          >
            <span>{d.icon}</span>
            <span>{d.label}</span>
            {criticalLoading === d.key && <span style={{ marginLeft: 'auto', color: '#94a3b8' }}>…</span>}
          </button>
        ))}
      </div>

      {!criticalText && criticalLoading && (
        <div style={{ color: '#64748b' }}>Analyzing…</div>
      )}

      {criticalText && !hasStructured && (
        <pre style={{ whiteSpace: 'pre-wrap', color: '#e2e8f0', fontSize: 13, lineHeight: 1.7 }}>{criticalText}</pre>
      )}

      {hasStructured && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {strengths.length > 0 && (
            <CritSection title="Strengths" color="#22c55e">
              <ul style={{ margin: 0, paddingLeft: 20 }}>
                {strengths.map((s, i) => <li key={i} style={bodyText}>{s}</li>)}
              </ul>
            </CritSection>
          )}
          {weaknesses.length > 0 && (
            <CritSection title="Weaknesses" color="#f87171">
              <ul style={{ margin: 0, paddingLeft: 20 }}>
                {weaknesses.map((w, i) => <li key={i} style={bodyText}>{w}</li>)}
              </ul>
            </CritSection>
          )}
          {verdict && (
            <CritSection title="Verdict" color="#f59e0b">
              <p style={bodyText}>{verdict}</p>
            </CritSection>
          )}
          {criticalLoading && <div style={{ color: '#64748b', fontSize: 13 }}>…</div>}
        </div>
      )}
    </div>
  )
}

const bodyText: React.CSSProperties = { color: '#cbd5e1', fontSize: 13, lineHeight: 1.7, marginBottom: 4 }

function CritSection({ title, color, children }: { title: string; color: string; children: React.ReactNode }) {
  return (
    <div style={{ background: '#1e1e2e', borderRadius: 8, padding: 14, borderLeft: `3px solid ${color}` }}>
      <div style={{ fontSize: 11, fontWeight: 700, color, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>{title}</div>
      {children}
    </div>
  )
}
