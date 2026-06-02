import { useEffect } from 'react'
import { streamAnalyze } from '../../api/client'
import { useReaderStore } from '../../store/useReaderStore'

interface Props {
  paperId: string
}

function parseSection(text: string, label: string): string {
  const regex = new RegExp(`${label}:\\s*([\\s\\S]*?)(?=\\n[A-Z_]+:|$)`, 'i')
  const match = text.match(regex)
  return match ? match[1].trim() : ''
}

function parseBullets(text: string): string[] {
  return text.split('\n').map(l => l.replace(/^[-•*]\s*/, '').trim()).filter(Boolean)
}

export default function AnalysisPanel({ paperId }: Props) {
  const { analysisText, analysisLoading, provider, model, setAnalysisText, appendAnalysisToken, setAnalysisLoading } = useReaderStore()

  useEffect(() => {
    if (!analysisText && !analysisLoading) {
      runAnalysis()
    }
  }, [paperId])

  async function runAnalysis() {
    setAnalysisText('')
    setAnalysisLoading(true)
    try {
      for await (const token of streamAnalyze(paperId, provider, model)) {
        appendAnalysisToken(token)
      }
    } catch (e) {
      appendAnalysisToken('\n[Analysis failed. Check backend logs.]')
    } finally {
      setAnalysisLoading(false)
    }
  }

  const tldr = parseSection(analysisText, 'TLDR')
  const methodology = parseSection(analysisText, 'METHODOLOGY')
  const results = parseSection(analysisText, 'RESULTS')
  const limitations = parseSection(analysisText, 'LIMITATIONS')
  const futureWork = parseSection(analysisText, 'FUTURE_WORK')
  const contributions = parseBullets(parseSection(analysisText, 'KEY_CONTRIBUTIONS'))
  const hasStructured = tldr || methodology || results

  return (
    <div style={{ padding: 20, overflowY: 'auto', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h3 style={{ fontSize: 15, fontWeight: 700 }}>Paper Analysis</h3>
        <button
          onClick={runAnalysis}
          disabled={analysisLoading}
          style={{ background: '#6366f1', border: 'none', borderRadius: 6, color: '#fff', padding: '4px 10px', cursor: analysisLoading ? 'default' : 'pointer', fontSize: 12, opacity: analysisLoading ? 0.6 : 1 }}
        >
          {analysisLoading ? 'Analyzing…' : 'Re-analyze'}
        </button>
      </div>

      {!analysisText && analysisLoading && (
        <div style={{ color: '#64748b' }}>Generating analysis…</div>
      )}

      {!hasStructured && analysisText && (
        <pre style={{ whiteSpace: 'pre-wrap', color: '#e2e8f0', fontSize: 13, lineHeight: 1.7 }}>{analysisText}</pre>
      )}

      {hasStructured && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {tldr && <Section title="TL;DR" content={<p style={bodyText}>{tldr}</p>} />}
          {contributions.length > 0 && (
            <Section title="Key Contributions" content={
              <ul style={{ margin: 0, paddingLeft: 20 }}>
                {contributions.map((c, i) => <li key={i} style={{ ...bodyText, marginBottom: 4 }}>{c}</li>)}
              </ul>
            } />
          )}
          {methodology && <Section title="Methodology" content={<p style={bodyText}>{methodology}</p>} />}
          {results && <Section title="Results" content={<p style={bodyText}>{results}</p>} />}
          {limitations && <Section title="Limitations" content={<p style={bodyText}>{limitations}</p>} />}
          {futureWork && <Section title="Future Work" content={<p style={bodyText}>{futureWork}</p>} />}
          {analysisLoading && <div style={{ color: '#64748b', fontSize: 13 }}>…</div>}
        </div>
      )}
    </div>
  )
}

const bodyText: React.CSSProperties = { color: '#cbd5e1', fontSize: 13, lineHeight: 1.7, margin: 0 }

function Section({ title, content }: { title: string; content: React.ReactNode }) {
  return (
    <div style={{ background: '#1e1e2e', borderRadius: 8, padding: 14 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: '#6366f1', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>{title}</div>
      {content}
    </div>
  )
}
