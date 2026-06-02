import { useState, useRef, useEffect } from 'react'
import { streamQA } from '../../api/client'
import { useReaderStore } from '../../store/useReaderStore'

interface Props {
  paperId: string
}

export default function QAPanel({ paperId }: Props) {
  const [question, setQuestion] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [currentAnswer, setCurrentAnswer] = useState('')
  const { qaHistory, sessionId, provider, model, addQATurn, setSessionId, setLastSources } = useReaderStore()
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [qaHistory, currentAnswer])

  async function handleAsk() {
    const q = question.trim()
    if (!q || streaming) return
    setQuestion('')
    setStreaming(true)
    setCurrentAnswer('')

    addQATurn({ role: 'user', content: q, timestamp: new Date().toISOString() })

    try {
      const { sources, sessionId: sid, answerGen } = await streamQA(paperId, q, provider, model, sessionId)
      setSessionId(sid)
      setLastSources(sources)

      let fullAnswer = ''
      for await (const token of answerGen) {
        fullAnswer += token
        setCurrentAnswer(fullAnswer)
      }
      addQATurn({ role: 'assistant', content: fullAnswer, timestamp: new Date().toISOString(), sources })
      setCurrentAnswer('')
    } catch (e) {
      addQATurn({ role: 'assistant', content: 'Failed to get answer. Check backend.', timestamp: new Date().toISOString() })
      setCurrentAnswer('')
    } finally {
      setStreaming(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
        {qaHistory.length === 0 && (
          <div style={{ color: '#475569', textAlign: 'center', marginTop: 40, fontSize: 14 }}>
            Ask anything about this paper.
          </div>
        )}
        {qaHistory.map((turn, i) => (
          <div key={i} style={{ marginBottom: 16 }}>
            <div style={{
              background: turn.role === 'user' ? '#2d2d44' : '#1e1e2e',
              borderRadius: 8,
              padding: '10px 14px',
              maxWidth: '90%',
              marginLeft: turn.role === 'user' ? 'auto' : 0,
            }}>
              <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6, textTransform: 'uppercase' }}>
                {turn.role === 'user' ? 'You' : 'AI'}
              </div>
              <div style={{ fontSize: 13, lineHeight: 1.7, color: '#e2e8f0', whiteSpace: 'pre-wrap' }}>{turn.content}</div>
              {turn.sources && turn.sources.length > 0 && (
                <div style={{ marginTop: 10, borderTop: '1px solid #2d2d44', paddingTop: 8 }}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>Sources</div>
                  {turn.sources.slice(0, 3).map((s, j) => (
                    <div key={j} style={{ fontSize: 11, color: '#64748b', marginBottom: 2 }}>
                      [{s.section}{s.page > 0 ? ` · p.${s.page}` : ''}] {s.text.slice(0, 80)}…
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {streaming && currentAnswer && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ background: '#1e1e2e', borderRadius: 8, padding: '10px 14px', maxWidth: '90%' }}>
              <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6, textTransform: 'uppercase' }}>AI</div>
              <div style={{ fontSize: 13, lineHeight: 1.7, color: '#e2e8f0', whiteSpace: 'pre-wrap' }}>{currentAnswer}<span style={{ opacity: 0.5 }}>▋</span></div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div style={{ padding: '12px 16px', borderTop: '1px solid #2d2d44', display: 'flex', gap: 8 }}>
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleAsk()}
          placeholder="Ask a question about this paper…"
          disabled={streaming}
          style={{
            flex: 1,
            background: '#1e1e2e',
            border: '1px solid #334155',
            borderRadius: 8,
            color: '#e2e8f0',
            padding: '8px 12px',
            fontSize: 13,
            outline: 'none',
          }}
        />
        <button
          onClick={handleAsk}
          disabled={streaming || !question.trim()}
          style={{
            background: '#6366f1',
            border: 'none',
            borderRadius: 8,
            color: '#fff',
            padding: '8px 16px',
            cursor: streaming ? 'default' : 'pointer',
            fontSize: 13,
            opacity: streaming || !question.trim() ? 0.5 : 1,
          }}
        >
          Ask
        </button>
      </div>
    </div>
  )
}
