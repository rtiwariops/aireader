import { useEffect, useState } from 'react'
import { getConfig } from '../api/client'
import { useReaderStore } from '../store/useReaderStore'
import type { ConfigResponse, LLMProvider } from '../types'

export default function ModelSwitcher() {
  const [config, setConfig] = useState<ConfigResponse | null>(null)
  const { provider, model, setProvider } = useReaderStore()

  useEffect(() => {
    getConfig().then(setConfig).catch(console.error)
  }, [])

  const selected = model || provider

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ color: '#64748b', fontSize: 13 }}>Model:</span>
      <select
        value={selected}
        onChange={(e) => {
          const val = e.target.value
          if (val === 'claude') setProvider('claude', undefined)
          else if (val === 'gpt-4o' || val === 'gpt-4o-mini') setProvider('openai', val)
          else setProvider('ollama', val === 'ollama' ? undefined : val)
        }}
        style={{
          background: '#1e1e2e',
          border: '1px solid #334155',
          borderRadius: 6,
          color: '#e2e8f0',
          padding: '4px 8px',
          fontSize: 13,
          cursor: 'pointer',
        }}
      >
        <optgroup label="Local (Ollama)">
          {config?.ollama_available ? (
            config.ollama_models.length > 0
              ? config.ollama_models.map(m => <option key={m} value={m}>{m}</option>)
              : <option value="ollama">llama3 (default)</option>
          ) : (
            <option disabled value="">Ollama not running</option>
          )}
        </optgroup>
        <optgroup label="Cloud — Claude">
          <option value="claude" disabled={!config?.claude_configured}>
            claude-sonnet-4-6{!config?.claude_configured ? ' (key not set)' : ''}
          </option>
        </optgroup>
        <optgroup label="Cloud — OpenAI">
          <option value="gpt-4o" disabled={!config?.openai_configured}>
            gpt-4o{!config?.openai_configured ? ' (key not set)' : ''}
          </option>
          <option value="gpt-4o-mini" disabled={!config?.openai_configured}>
            gpt-4o-mini{!config?.openai_configured ? ' (key not set)' : ''}
          </option>
        </optgroup>
      </select>
    </div>
  )
}
