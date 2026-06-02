import { Routes, Route, Navigate } from 'react-router-dom'
import PaperLibrary from './components/Library/PaperLibrary'
import ReaderPage from './components/Reader/ReaderPage'

const styles: Record<string, React.CSSProperties> = {
  app: { minHeight: '100vh', background: '#0f0f13', color: '#e2e8f0' },
}

export default function App() {
  return (
    <div style={styles.app}>
      <Routes>
        <Route path="/" element={<Navigate to="/library" replace />} />
        <Route path="/library" element={<PaperLibrary />} />
        <Route path="/reader/:paperId" element={<ReaderPage />} />
      </Routes>
    </div>
  )
}
